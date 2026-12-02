'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CASE_ID,
  CASE_PRICE_IDR,
  notificationSignature,
  validateProviderStatus,
  verifyNotificationSignature
} = require('../payment-utils');

test('premium price and case identifier are fixed server-side', () => {
  assert.equal(CASE_ID, 'silent-genome');
  assert.equal(CASE_PRICE_IDR, 10000);
});

test('validates Midtrans notification signature and rejects tampering', () => {
  const signatureSecretKey = 'sandbox-test-signature-secret';
  const notification = {
    order_id: 'LUMOCASE2-1-abcd',
    status_code: '200',
    gross_amount: '10000.00'
  };
  notification.signature_key = notificationSignature(notification, signatureSecretKey);

  assert.equal(verifyNotificationSignature(notification, signatureSecretKey), true);
  assert.equal(verifyNotificationSignature({ ...notification, gross_amount: '1.00' }, signatureSecretKey), false);
  assert.equal(verifyNotificationSignature(notification, ''), false);
});

test('only verified settlement and accepted capture statuses count as paid', () => {
  assert.equal(validateProviderStatus({
    order_id: 'order-1', gross_amount: '10000.00', currency: 'IDR', transaction_status: 'settlement'
  }, 'order-1'), 'paid');
  assert.equal(validateProviderStatus({
    order_id: 'order-1', gross_amount: '10000.00', currency: 'IDR', transaction_status: 'capture', fraud_status: 'accept'
  }, 'order-1'), 'paid');
  assert.equal(validateProviderStatus({
    order_id: 'order-1', gross_amount: '10000.00', currency: 'IDR', transaction_status: 'capture', fraud_status: 'challenge'
  }, 'order-1'), 'pending');
});

test('pending, failed, and expired transactions never grant access', () => {
  for (const [transaction_status, expected] of [
    ['pending', 'pending'],
    ['deny', 'failed'],
    ['cancel', 'failed'],
    ['expire', 'expired']
  ]) {
    assert.equal(validateProviderStatus({
      order_id: 'order-1', gross_amount: '10000.00', currency: 'IDR', transaction_status
    }, 'order-1'), expected);
  }
});

test('rejects mismatched order, currency, and amount', () => {
  const valid = { order_id: 'order-1', gross_amount: '10000.00', currency: 'IDR', transaction_status: 'settlement' };
  assert.throws(() => validateProviderStatus(valid, 'other-order'), /order ID/);
  assert.throws(() => validateProviderStatus({ ...valid, gross_amount: '10001.00' }, 'order-1'), /amount or currency/);
  assert.throws(() => validateProviderStatus({ ...valid, currency: 'USD' }, 'order-1'), /amount or currency/);
});
