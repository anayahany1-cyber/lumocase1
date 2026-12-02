# LUMOCASE payment backend

The backend serves the `www` web application and keeps QRIS credentials, transaction verification, and premium ownership server-side.

## Requirements

- Node.js 22.5 or newer (`node:sqlite`).
- A Midtrans Sandbox Server Key for payment testing.
- A Midtrans Sandbox Signature Secret Key for webhook signature verification.
- HTTPS and a production Midtrans Server Key before production use.

## Run locally

From the project root in PowerShell:

```powershell
$env:MIDTRANS_SERVER_KEY = "SB-Mid-server-..."
$env:MIDTRANS_SIGNATURE_SECRET_KEY = "your-sandbox-signature-secret"
$env:MIDTRANS_ENVIRONMENT = "sandbox"
$env:PORT = "5710"
npm.cmd run start:backend
```

Open `http://localhost:5710`. The app and `/api` endpoints share an origin. Without `MIDTRANS_SERVER_KEY`, Case 1 and the application remain available, but Case 2 stays locked and payment creation returns an explicit configuration error.

## Environment

- `MIDTRANS_SERVER_KEY`: secret server key; never put it in HTML, JavaScript, or Android assets.
- `MIDTRANS_SIGNATURE_SECRET_KEY`: secret key used only to verify Midtrans webhook signatures; never put it in HTML, JavaScript, or Android assets.
- `MIDTRANS_ENVIRONMENT`: `sandbox` by default; set to `production` only after a production review.
- `MIDTRANS_API_BASE_URL`: optional provider endpoint override for controlled testing.
- `PORT`: defaults to `5710`.
- `HOST`: defaults to `0.0.0.0`.
- `LUMOCASE_DB_PATH`: SQLite file path; defaults to `server/data/lumocase.sqlite`.
- `LUMOCASE_ALLOWED_ORIGINS`: comma-separated allowed web/Capacitor origins. Local defaults are provided; set exact HTTPS origins for deployment.

For Capacitor, set the public (non-secret) `window.LUMOCASE_PAYMENT_API_BASE_URL` in `www/payment-config.js` to the deployed HTTPS API origin before building the app. A browser/app installation gets an anonymous installation token. Ownership can be restored only on that installation unless a real account/login service is added; no cross-device recovery is promised.

The Node server itself listens over HTTP. For deployment, terminate TLS at a trusted HTTPS reverse proxy, forward only the required application and webhook routes, and configure the proxy to set/overwrite `X-Forwarded-Proto`. The Midtrans notification URL and Capacitor API origin must use HTTPS.

## Payment flow

The server creates a fixed-IDR-10,000 Midtrans QRIS charge. The browser only displays the returned QR and polls server endpoints. The server verifies the notification signature and then checks the transaction through Midtrans' status API before changing ownership. Each payment is bound to the installation that created it; pending, failed, denied, cancelled, expired, or refunded payments do not grant access.

Webhook URL: `https://<your-api-origin>/api/midtrans/notifications`

## Tests

```powershell
npm.cmd test
```

The automated tests cover the HTTP payment flow with a mocked provider, pending-versus-paid access, ownership isolation, notification signatures, exact price/currency/order validation, and status mapping. Full QRIS Sandbox testing still requires a Sandbox Server Key and the registered HTTPS/local webhook configuration in Midtrans.
