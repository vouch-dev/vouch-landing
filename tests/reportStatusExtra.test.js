import test from 'node:test';
import assert from 'node:assert/strict';
import { canTransition, REPORT_STATUSES, FINAL_STATUSES } from '../src/lib/reportStatus.js';

test('canTransition for file event', () => {
  assert.equal(typeof canTransition('submitted', 'file'), 'boolean');
});

test('FINAL_STATUSES includes confirmed', () => {
  assert.ok(FINAL_STATUSES.includes('confirmed'));
  assert.ok(REPORT_STATUSES.includes('awaiting_reply'));
});