
'use strict';

const { createHash, timingSafeEqual } = require('node:crypto');

const CASE_ID = 'silent-genome';
const CASE_PRICE_IDR = 10000;

function notificationSignature(notification, signatureSecretKey) {
  const source = `${notification.order_id}${notification.status_code}${notification.gross_amount}${signatureSecretKey}`;
  return createHash('sha512').update(source).digest('hex');
}

function verifyNotificationSignature(notification, signatureSecretKey) {
  if (!notification || typeof signatureSecretKey !== 'string' || !signatureSecretKey) return false;
  if (typeof notification.signature_key !== 'string') return false;

  const expected = Buffer.from(notificationSignature(notification, signatureSecretKey), 'hex');
  const received = Buffer.from(notification.signature_key, 'hex');

  return received.length === expected.length && timingSafeEqual(received, expected);
}

function validateProviderStatus(status, expectedOrderId, expectedAmount = CASE_PRICE_IDR) {
  if (!status || status.order_id !== expectedOrderId) {
    throw new Error('Midtrans status order ID does not match the purchase.');
  }

  if (Number(status.gross_amount) !== expectedAmount || status.currency !== 'IDR') {
    throw new Error('Midtrans status amount or currency does not match the purchase.');
  }

  if (status.transaction_status === 'settlement') return 'paid';

  if (status.transaction_status === 'capture') {
    return status.fraud_status === 'accept' ? 'paid' : 'pending';
  }

  if (status.transaction_status === 'pending') return 'pending';
  if (status.transaction_status === 'expire') return 'expired';

  if (status.transaction_status === 'refund' || status.transaction_status === 'partial_refund') {
    return 'refunded';
  }

  if (['deny', 'cancel', 'failure'].includes(status.transaction_status)) {
    return 'failed';
  }

  return 'pending';
}

module.exports = {
  CASE_ID,
  CASE_PRICE_IDR,
  notificationSignature,
  validateProviderStatus,
  verifyNotificationSignature
};
