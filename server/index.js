'use strict';

const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const {
  randomBytes,
  randomUUID,
  createHash
} = require('node:crypto');
const {
  CASE_ID,
  CASE_PRICE_IDR,
  validateProviderStatus,
  verifyNotificationSignature
} = require('./payment-utils');

const ROOT = path.resolve(__dirname, '..');
const WEB_ROOT = path.join(ROOT, 'www');
const DB_PATH = path.resolve(process.env.LUMOCASE_DB_PATH || path.join(__dirname, 'data', 'lumocase.sqlite'));
const PORT = Number(process.env.PORT || 5710);
const HOST = process.env.HOST || '0.0.0.0';
const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || '';
const SIGNATURE_SECRET_KEY = process.env.MIDTRANS_SIGNATURE_SECRET_KEY || '';
const PRODUCTION = process.env.MIDTRANS_ENVIRONMENT === 'production';
const MIDTRANS_API_BASE_URL = process.env.MIDTRANS_API_BASE_URL
  || (PRODUCTION ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com');
const DEFAULT_ORIGINS = [
  'http://localhost:5710',
  'http://127.0.0.1:5710',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'capacitor://localhost',
  'https://localhost'
];
const ALLOWED_ORIGINS = new Set(
  (process.env.LUMOCASE_ALLOWED_ORIGINS || DEFAULT_ORIGINS.join(','))
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
);

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const database = new DatabaseSync(DB_PATH);
database.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS installations (
    installation_id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS payments (
    order_id TEXT PRIMARY KEY,
    installation_id TEXT NOT NULL REFERENCES installations(installation_id),
    case_id TEXT NOT NULL,
    amount_idr INTEGER NOT NULL,
    status TEXT NOT NULL,
    qr_url TEXT,
    provider_transaction_id TEXT,
    idempotency_key TEXT,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(installation_id, idempotency_key)
  );
  CREATE INDEX IF NOT EXISTS payments_installation_status
    ON payments(installation_id, status, created_at);
`);

const statements = {
  insertInstallation: database.prepare(
    'INSERT INTO installations (installation_id, token_hash, created_at) VALUES (?, ?, ?)'
  ),
  findInstallation: database.prepare(
    'SELECT installation_id FROM installations WHERE token_hash = ?'
  ),
  findEntitlement: database.prepare(
    'SELECT 1 AS owned FROM payments WHERE installation_id = ? AND case_id = ? AND status = ? LIMIT 1'
  ),
  findPendingPayment: database.prepare(
    `SELECT * FROM payments
     WHERE installation_id = ? AND case_id = ? AND status = 'pending'
     ORDER BY created_at DESC LIMIT 1`
  ),
  findIdempotentPayment: database.prepare(
    'SELECT * FROM payments WHERE installation_id = ? AND idempotency_key = ?'
  ),
  findPayment: database.prepare('SELECT * FROM payments WHERE order_id = ?'),
  findOwnedPayment: database.prepare(
    'SELECT * FROM payments WHERE order_id = ? AND installation_id = ?'
  ),
  insertPayment: database.prepare(`
    INSERT INTO payments
      (order_id, installation_id, case_id, amount_idr, status, idempotency_key, expires_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?)
  `),
  setPaymentQr: database.prepare(`
    UPDATE payments
    SET qr_url = ?, provider_transaction_id = ?, updated_at = ?
    WHERE order_id = ?
  `),
  updatePaymentStatus: database.prepare(
    'UPDATE payments SET status = ?, updated_at = ? WHERE order_id = ?'
  ),
  updateProviderPaymentStatus: database.prepare(`
    UPDATE payments SET status = ?, updated_at = ?
    WHERE order_id = ?
      AND (status = 'pending' OR (status = 'paid' AND ? = 'refunded'))
  `)
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(value));
}

function applyCors(request, response) {
  const origin = request.headers.origin;
  if (!origin) return;
  if (!ALLOWED_ORIGINS.has(origin)) throw new HttpError(403, 'Origin tidak diizinkan.');

  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Vary', 'Origin');
  response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
}

async function readJson(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > 32768) throw new HttpError(413, 'Permintaan terlalu besar.');
    chunks.push(chunk);
  }
  if (bytes === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'Format JSON tidak valid.');
  }
}

function tokenDigest(token) {
  return createHash('sha256').update(token).digest('hex');
}

function authenticate(request) {
  const authorization = request.headers.authorization || '';
  const match = /^Bearer ([A-Za-z0-9_-]{40,})$/.exec(authorization);
  if (!match) throw new HttpError(401, 'Sesi instalasi tidak valid.');
  const installation = statements.findInstallation.get(tokenDigest(match[1]));
  if (!installation) throw new HttpError(401, 'Sesi instalasi tidak dikenal.');
  return installation.installation_id;
}

function getEntitlement(installationId) {
  return Boolean(statements.findEntitlement.get(installationId, CASE_ID, 'paid'));
}

function paymentView(payment) {
  return {
    orderId: payment.order_id,
    caseId: payment.case_id,
    amount: payment.amount_idr,
    currency: 'IDR',
    status: payment.status,
    qrUrl: payment.qr_url,
    expiresAt: payment.expires_at
  };
}

function getProviderAuthorization() {
  if (!SERVER_KEY) throw new HttpError(503, 'Pembayaran belum dikonfigurasi di server.');
  return `Basic ${Buffer.from(`${SERVER_KEY}:`).toString('base64')}`;
}

async function requestMidtrans(endpoint, options = {}) {
  const response = await fetch(`${MIDTRANS_API_BASE_URL}${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      Authorization: getProviderAuthorization(),
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {})
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {})
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(`Midtrans returned HTTP ${response.status}.`);
    error.providerStatus = response.status;
    throw error;
  }
  return result;
}

async function refreshPaymentStatus(payment) {
  const providerStatus = await requestMidtrans(`/v2/${encodeURIComponent(payment.order_id)}/status`);
  const status = validateProviderStatus(providerStatus, payment.order_id, CASE_PRICE_IDR);
  statements.updateProviderPaymentStatus.run(status, new Date().toISOString(), payment.order_id, status);
  return statements.findPayment.get(payment.order_id);
}

function verifyNotification(notification) {
  if (!SIGNATURE_SECRET_KEY) {
    throw new HttpError(503, 'Webhook belum dikonfigurasi di server.');
  }
  if (!verifyNotificationSignature(notification, SIGNATURE_SECRET_KEY)) {
    throw new HttpError(401, 'Tanda tangan notifikasi Midtrans tidak valid.');
  }
  const payment = statements.findPayment.get(notification.order_id);
  if (!payment || payment.case_id !== CASE_ID || payment.amount_idr !== CASE_PRICE_IDR) {
    throw new HttpError(404, 'Transaksi tidak ditemukan atau tidak sesuai.');
  }
  return payment;
}

async function createQrisPayment(installationId, body) {
  if (!SERVER_KEY) throw new HttpError(503, 'Pembayaran belum dikonfigurasi di server.');
  if (body.caseId !== CASE_ID) throw new HttpError(400, 'Case premium tidak valid.');
  if (getEntitlement(installationId)) throw new HttpError(409, 'Case sudah dimiliki.');

  const idempotencyKey = typeof body.idempotencyKey === 'string'
    ? body.idempotencyKey.slice(0, 100)
    : '';
  if (!idempotencyKey) throw new HttpError(400, 'Kunci idempotensi transaksi diperlukan.');

  const now = new Date();
  const sameKeyPayment = statements.findIdempotentPayment.get(installationId, idempotencyKey);
  if (sameKeyPayment) {
    if (sameKeyPayment.status === 'pending' && sameKeyPayment.qr_url) {
      return { payment: paymentView(sameKeyPayment), alreadyPending: true };
    }
    throw new HttpError(409, 'Kunci transaksi sudah digunakan. Muat ulang status transaksi sebelum mencoba lagi.');
  }

  const existing = statements.findPendingPayment.get(installationId, CASE_ID);
  if (existing && new Date(existing.expires_at) > now) {
    if (!existing.qr_url) {
      throw new HttpError(409, 'Transaksi QRIS sedang dibuat. Periksa kembali status dalam beberapa saat.');
    }
    return { payment: paymentView(existing), alreadyPending: true };
  }
  if (existing) {
    statements.updatePaymentStatus.run('expired', now.toISOString(), existing.order_id);
  }

  const orderId = `LUMOCASE2-${Date.now()}-${randomBytes(5).toString('hex')}`;
  const expiresAt = new Date(now.getTime() + 30 * 60 * 1000).toISOString();
  const createdAt = now.toISOString();
  statements.insertPayment.run(
    orderId,
    installationId,
    CASE_ID,
    CASE_PRICE_IDR,
    idempotencyKey,
    expiresAt,
    createdAt,
    createdAt
  );

  let providerResult;
  try {
    const jakartaOrderTime = new Date(now.getTime() + 7 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');
    providerResult = await requestMidtrans('/v2/charge', {
      method: 'POST',
      body: {
        payment_type: 'qris',
        qris: { acquirer: 'gopay' },
        transaction_details: {
          order_id: orderId,
          gross_amount: CASE_PRICE_IDR
        },
        item_details: [{
          id: CASE_ID,
          price: CASE_PRICE_IDR,
          quantity: 1,
          name: 'THE SILENT GENOME: THE FORGERY OF TRUTH'
        }],
        customer_details: {
          first_name: 'LUMOCASE Player'
        },
        custom_expiry: {
          order_time: `${jakartaOrderTime} +0700`,
          expiry_duration: 30,
          unit: 'minute'
        }
      }
    });
  } catch (error) {
    statements.updatePaymentStatus.run('failed', new Date().toISOString(), orderId);
    console.error('Midtrans QRIS charge request failed:', error.message);
    console.error('Midtrans error details:', error);
    if (error instanceof HttpError) throw error;
    throw new HttpError(502, 'QRIS belum dapat dibuat. Silakan coba kembali.');
  }

  const qrAction = Array.isArray(providerResult.actions)
    ? providerResult.actions.find(action => action.name === 'generate-qr-code')
    : null;
  if (!providerResult.order_id || providerResult.order_id !== orderId || !qrAction || !qrAction.url) {
    statements.updatePaymentStatus.run('failed', new Date().toISOString(), orderId);
    throw new HttpError(502, 'Respons QRIS Midtrans tidak lengkap.');
  }

  statements.setPaymentQr.run(
    qrAction.url,
    providerResult.transaction_id || null,
    new Date().toISOString(),
    orderId
  );
  return { payment: paymentView(statements.findPayment.get(orderId)), alreadyPending: false };
}

async function getCurrentPayment(installationId) {
  const payment = statements.findPendingPayment.get(installationId, CASE_ID);
  if (!payment) return null;
  try {
    return paymentView(await refreshPaymentStatus(payment));
  } catch (error) {
    console.error('Unable to refresh pending Midtrans payment:', error.message);
    return paymentView(payment);
  }
}

async function getPaymentStatus(installationId, orderId) {
  const payment = statements.findOwnedPayment.get(orderId, installationId);
  if (!payment) throw new HttpError(404, 'Transaksi tidak ditemukan.');
  if (payment.status === 'pending') {
    try {
      return paymentView(await refreshPaymentStatus(payment));
    } catch (error) {
      console.error('Unable to refresh Midtrans payment status:', error.message);
      return paymentView(payment);
    }
  }
  return paymentView(payment);
}

async function serveStatic(request, response, pathname) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    throw new HttpError(405, 'Metode tidak diizinkan.');
  }

  let relativePath;
  try {
    relativePath = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  } catch {
    throw new HttpError(400, 'Path tidak valid.');
  }
  const filePath = path.resolve(WEB_ROOT, `.${relativePath}`);
  if (filePath !== WEB_ROOT && !filePath.startsWith(`${WEB_ROOT}${path.sep}`)) {
    throw new HttpError(403, 'Path tidak diizinkan.');
  }

  let fileInfo;
  try {
    fileInfo = await fs.promises.stat(filePath);
  } catch {
    throw new HttpError(404, 'Berkas tidak ditemukan.');
  }
  if (!fileInfo.isFile()) throw new HttpError(404, 'Berkas tidak ditemukan.');

  const contentTypes = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.mp3': 'audio/mpeg',
    '.mpeg': 'audio/mpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp'
  };
  response.writeHead(200, {
    'Content-Type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
    'Content-Length': fileInfo.size,
    'X-Content-Type-Options': 'nosniff'
  });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  fs.createReadStream(filePath).pipe(response);
}

async function handleRequest(request, response) {
  applyCors(request, response);
  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const requestUrl = new URL(request.url, 'http://localhost');
  const route = requestUrl.pathname;

  if (route === '/api/health' && request.method === 'GET') {
  sendJson(response, 200, {
    status: 'ok',
    paymentConfigured: Boolean(SERVER_KEY),
    webhookConfigured: Boolean(SIGNATURE_SECRET_KEY),
    environment: PRODUCTION ? 'production' : 'sandbox'
  });
  return;
}
  if (route === '/api/midtrans/notifications' && request.method === 'POST') {
    const notification = await readJson(request);
    const payment = verifyNotification(notification);
    await refreshPaymentStatus(payment);
    sendJson(response, 200, { received: true });
    return;
  }
if (route === '/api/installations' && request.method === 'POST') {
  const installationId = randomUUID();
  const sessionToken = randomBytes(32).toString('base64url');

  statements.insertInstallation.run(
    installationId,
    tokenDigest(sessionToken),
    new Date().toISOString()
  );

  sendJson(response, 201, {
    installationId,
    sessionToken
  });
  return;
}
  if (route.startsWith('/api/')) {
    const installationId = authenticate(request);
    if (route === '/api/entitlements' && request.method === 'GET') {
      sendJson(response, 200, { ownedCaseIds: getEntitlement(installationId) ? [CASE_ID] : [] });
      return;
    }
    if (route === '/api/payments/current' && request.method === 'GET') {
      sendJson(response, 200, { payment: await getCurrentPayment(installationId) });
      return;
    }
    if (route === '/api/payments' && request.method === 'POST') {
      const body = await readJson(request);
      const result = await createQrisPayment(installationId, body);
      sendJson(response, 201, result);
      return;
    }
    const paymentMatch = /^\/api\/payments\/([A-Za-z0-9-]+)$/.exec(route);
    if (paymentMatch && request.method === 'GET') {
      const payment = await getPaymentStatus(installationId, paymentMatch[1]);
      sendJson(response, 200, {
        payment,
        owned: getEntitlement(installationId)
      });
      return;
    }
    throw new HttpError(404, 'Endpoint tidak ditemukan.');
  }

  await serveStatic(request, response, route);
}

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch(error => {
    if (response.headersSent) {
      response.destroy(error);
      return;
    }
    const status = error instanceof HttpError ? error.status : 500;
    if (!(error instanceof HttpError)) console.error('Request failed:', error);
    sendJson(response, status, {
      error: error instanceof HttpError ? error.message : 'Terjadi kesalahan server.'
    });
  });
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`LUMOCASE server listening on http://${HOST}:${PORT}`);
    console.log(`Midtrans mode: ${PRODUCTION ? 'production' : 'sandbox'}; key configured: ${Boolean(SERVER_KEY)}`);
    if (!SERVER_KEY) console.warn('Set MIDTRANS_SERVER_KEY before accepting payments. Case 2 stays locked otherwise.');
  });
}

module.exports = { server, database };
