const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeNigerianPhone,
  parseAmount,
  formatNaira,
  getNetwork
} = require('../lib/airtime-bot/validation');

test('normalizes accepted Nigerian phone formats', () => {
  assert.equal(normalizeNigerianPhone('0803 123 4567'), '08031234567');
  assert.equal(normalizeNigerianPhone('+234-803-123-4567'), '08031234567');
  assert.equal(normalizeNigerianPhone('2348031234567'), '08031234567');
});

test('rejects invalid or non-mobile phone numbers', () => {
  assert.equal(normalizeNigerianPhone('0803123456'), null);
  assert.equal(normalizeNigerianPhone('02031234567'), null);
  assert.equal(normalizeNigerianPhone('080312345678'), null);
});

test('parses whole-naira amounts within the configured boundaries', () => {
  assert.equal(parseAmount('₦1,000'), 1000);
  assert.equal(parseAmount(' 750 '), 750);
  assert.equal(parseAmount('49', 50, 50000), null);
  assert.equal(parseAmount('50,001', 50, 50000), null);
  assert.equal(parseAmount('100.50', 50, 50000), null);
});

test('formats naira and exposes supported networks', () => {
  assert.equal(formatNaira(5000), '₦5,000');
  assert.equal(getNetwork('mtn').serviceId, 'mtn');
  assert.equal(getNetwork('unknown'), null);
});
