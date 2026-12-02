'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { notificationSignature } = require('../payment-utils');

const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'lumocase-api-test-'));
process.env.LUMOCASE_DB_PATH = path.join(testDirectory, 'test.sqlite');
process.env.MIDTRANS_SERVER_KEY = 'sandbox-test-server-key';
process.env.MIDTRANS_SIGNATURE_SECRET_KEY = 'sandbox-test-signature-secret';
process.env.MIDTRANS_API_BASE_URL = 'https://midtrans.test';

const { server, database } = require('../index');
const nativeFetch = global.fetch;
const providerTransactions = new Map();
let providerChargeCount = 0;

global.fetch = async (input, options = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  if (!url.startsWith('https://midtrans.test/')) return nativeFetch(input, options);

  assert.equal(options.headers.Authorization, `Basic ${Buffer.from(`${process.env.MIDTRANS_SERVER_KEY}:`).toString('base64')}`);
  if (options.method === 'POST' && url.endsWith('/v2/charge')) {
    const request = JSON.parse(options.body);
    providerChargeCount += 1;
    assert.equal(request.transaction_details.gross_amount, 10000);
    assert.equal(request.qris.acquirer, 'gopay');
    providerTransactions.set(request.transaction_details.order_id, 'pending');
    return providerResponse({
      order_id: request.transaction_details.order_id,
      transaction_id: `tx-${providerChargeCount}`,
      actions: [{ name: 'generate-qr-code', url: 'https://midtrans.test/qr-code' }]
    });
  }

  const statusMatch = /^https:\/\/midtrans\.test\/v2\/([^/]+)\/status$/.exec(url);
  if (statusMatch) {
    const orderId = decodeURIComponent(statusMatch[1]);
    const transactionStatus = providerTransactions.get(orderId);
    if (!transactionStatus) return providerResponse({ message: 'not found' }, 404);
    return providerResponse({
      order_id: orderId,
      gross_amount: '10000.00',
      currency: 'IDR',
      transaction_status: transactionStatus,
      ...(transactionStatus === 'capture' ? { fraud_status: 'accept' } : {})
    });
  }
  throw new Error(`Unexpected mock Midtrans request: ${url}`);
};

function providerResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return body; }
  };
}

async function createInstallation(baseUrl) {
  const response = await nativeFetch(`${baseUrl}/api/installations`, { method: 'POST' });
  assert.equal(response.status, 201);
  return response.json();
}

async function api(baseUrl, session, endpoint, options = {}) {
  const response = await nativeFetch(`${baseUrl}${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      ...(session ? { Authorization: `Bearer ${session.sessionToken}` } : {}),
      ...(options.body ? { 'Content-Type': 'application/json' } : {})
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {})
  });
  return { status: response.status, body: await response.json() };
}

test('payment API grants permanent ownership only after Midtrans verifies settlement', async t => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    global.fetch = nativeFetch;
    await new Promise(resolve => server.close(resolve));
    database.close();
    fs.rmSync(testDirectory, { recursive: true, force: true });
  });

  const player = await createInstallation(baseUrl);
  const initialEntitlement = await api(baseUrl, player, '/api/entitlements');
  assert.deepEqual(initialEntitlement.body.ownedCaseIds, []);

  const request = {
    caseId: 'silent-genome',
    idempotencyKey: 'payment-test-key',
    amount: 1
  };
  const created = await api(baseUrl, player, '/api/payments', { method: 'POST', body: request });
  assert.equal(created.status, 201);
  assert.equal(created.body.payment.amount, 10000);
  assert.equal(created.body.payment.status, 'pending');
  assert.equal(created.body.payment.qrUrl, 'https://midtrans.test/qr-code');

  const duplicate = await api(baseUrl, player, '/api/payments', { method: 'POST', body: request });
  assert.equal(duplicate.body.payment.orderId, created.body.payment.orderId);
  assert.equal(providerChargeCount, 1);

  const pending = await api(baseUrl, player, `/api/payments/${created.body.payment.orderId}`);
  assert.equal(pending.body.payment.status, 'pending');
  assert.equal(pending.body.owned, false);

  const notification = {
    order_id: created.body.payment.orderId,
    status_code: '200',
    gross_amount: '10000.00'
  };
  const forged = await nativeFetch(`${baseUrl}/api/midtrans/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...notification, signature_key: '00'.repeat(64) })
  });
  assert.equal(forged.status, 401);

  providerTransactions.set(created.body.payment.orderId, 'settlement');
  const signedNotification = {
    ...notification,
    signature_key: notificationSignature(notification, process.env.MIDTRANS_SIGNATURE_SECRET_KEY)
  };
  const webhook = await nativeFetch(`${baseUrl}/api/midtrans/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(signedNotification)
  });
  assert.equal(webhook.status, 200);
  const verified = await api(baseUrl, player, '/api/entitlements');
  assert.deepEqual(verified.body.ownedCaseIds, ['silent-genome']);

  providerTransactions.set(created.body.payment.orderId, 'pending');
  const delayedPending = await api(baseUrl, player, `/api/payments/${created.body.payment.orderId}`);
  assert.equal(delayedPending.body.payment.status, 'paid');
  assert.equal(delayedPending.body.owned, true);

  providerTransactions.set(created.body.payment.orderId, 'refund');
  const refundWebhook = await nativeFetch(`${baseUrl}/api/midtrans/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(signedNotification)
  });
  assert.equal(refundWebhook.status, 200);
  const refunded = await api(baseUrl, player, `/api/payments/${created.body.payment.orderId}`);
  assert.equal(refunded.body.payment.status, 'refunded');
  assert.equal(refunded.body.owned, false);

  const anotherPlayer = await createInstallation(baseUrl);
  const deniedCreate = await api(baseUrl, anotherPlayer, '/api/payments', {
    method: 'POST',
    body: { caseId: 'silent-genome', idempotencyKey: 'denied-payment' }
  });
  const deniedOrder = deniedCreate.body.payment.orderId;
  providerTransactions.set(deniedOrder, 'deny');
  const denied = await api(baseUrl, anotherPlayer, `/api/payments/${deniedOrder}`);
  assert.equal(denied.body.payment.status, 'failed');
  assert.equal(denied.body.owned, false);

  const stolenStatus = await api(baseUrl, anotherPlayer, `/api/payments/${created.body.payment.orderId}`);
  assert.equal(stolenStatus.status, 404);
});
