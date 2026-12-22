import test from 'node:test';
import assert from 'node:assert/strict';
import { nextReportStatus, isFinalStatus, replyDueAt } from '../src/lib/reportStatus.js';

test('nextReportStatus files a report', () => {
  assert.equal(nextReportStatus('submitted', 'file'), 'submitted');
});

test('nextReportStatus sends notice', () => {
  assert.equal(nextReportStatus('submitted', 'notice'), 'notice_sent');
});

test('nextReportStatus opens the reply window', () => {
  assert.equal(nextReportStatus('notice_sent', 'open_reply_window'), 'awaiting_reply');
});

test('nextReportStatus moves to review after seller reply', () => {
  assert.equal(nextReportStatus('awaiting_reply', 'seller_reply'), 'in_review');
});

test('nextReportStatus resolves a report', () => {
  assert.equal(nextReportStatus('in_review', 'resolve'), 'resolved');
});

test('nextReportStatus dismisses a report', () => {
  assert.equal(nextReportStatus('in_review', 'dismiss'), 'dismissed');
});

test('nextReportStatus confirms a report', () => {
  assert.equal(nextReportStatus('in_review', 'confirm'), 'confirmed');
});

test('isFinalStatus identifies final outcomes', () => {
  assert.equal(isFinalStatus('confirmed'), true);
  assert.equal(isFinalStatus('awaiting_reply'), false);
});

test('replyDueAt adds 72 hours', () => {
  const start = new Date('2026-01-01T00:00:00.000Z');
  const due = new Date(replyDueAt(start));
  assert.equal(due.getTime() - start.getTime(), 72 * 60 * 60 * 1000);
});
