import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReportTimeline, effectiveStatus, decisionOutcome } from '../src/lib/reportTimeline.js';

const report = {
  id: 'r-1',
  status: 'awaiting_reply',
  createdAt: '2026-01-01T00:00:00.000Z',
  replyDueAt: '2026-01-04T00:00:00.000Z',
};

test('buildReportTimeline returns five stages', () => {
  const items = buildReportTimeline(report);
  assert.equal(items.length, 5);
  assert.equal(items[0].title, 'Report filed');
});

test('buildReportTimeline marks seller reply done when replies exist', () => {
  const items = buildReportTimeline(report, { replies: 1 });
  const replyStage = items[2];
  assert.equal(replyStage.state, 'done');
});

test('effectiveStatus uses decision outcome', () => {
  assert.equal(effectiveStatus(report, { outcome: 'confirmed' }), 'confirmed');
  assert.equal(effectiveStatus(report), 'awaiting_reply');
});

test('decisionOutcome resolves generic outcome', () => {
  assert.equal(decisionOutcome(report, { outcome: 'resolved' }), 'resolved');
});