import test from 'node:test';
import assert from 'node:assert/strict';
import { maskUpi, maskPhone, maskAadhaarLast4, formatRs, timeAgo, formatDate, formatDateTime, TIER_LABELS, REPORT_STATUS_LABELS } from '../src/lib/format.js';

test('maskUpi masks the name part', () => {
  assert.equal(maskUpi('rahul@upi'), 'rah***@upi');
  assert.equal(maskUpi('ab@bank'), 'ab***@bank');
});

test('maskUpi handles missing bank', () => {
  assert.equal(maskUpi('noatsign'), '*****');
});

test('maskPhone keeps last two digits', () => {
  assert.equal(maskPhone('9876543210'), '+91 ***** 10');
});

test('maskPhone short input', () => {
  assert.equal(maskPhone('123'), '*****');
});

test('maskAadhaarLast4 shows last four', () => {
  assert.equal(maskAadhaarLast4('123456789012'), 'XXXX XXXX 9012');
  assert.equal(maskAadhaarLast4('12'), 'XXXX XXXX XXXX');
});

test('formatRs formats rupees', () => {
  assert.equal(formatRs(4200), 'Rs 4,200');
  assert.equal(formatRs(0), 'Rs 0');
});

test('timeAgo returns relative time', () => {
  const now = new Date('2026-01-01T12:00:00.000Z');
  assert.equal(timeAgo('2026-01-01T11:59:30.000Z', now), 'now');
  assert.equal(timeAgo('2026-01-01T11:30:00.000Z', now), '30m');
  assert.equal(timeAgo('2026-01-01T10:00:00.000Z', now), '2h');
});

test('formatDate and formatDateTime', () => {
  const iso = '2026-01-01T10:15:00.000Z';
  assert.ok(formatDate(iso).includes('2026'));
  assert.ok(formatDateTime(iso).length > 0);
});

test('labels exist', () => {
  assert.equal(TIER_LABELS.gold, 'Gold');
  assert.equal(REPORT_STATUS_LABELS.confirmed, 'Confirmed');
});