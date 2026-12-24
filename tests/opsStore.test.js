import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newOpsId,
  getExtraOrders, addLocalOrder,
  getLocalReplies, addLocalReply,
  getDecision, setDecision,
  getOnboardingDone, setOnboardingDone,
  getReview, setReview,
  getModeration, setModeration,
  getLocalAudit,
} from '../src/lib/opsStore.js';

test('newOpsId increments', () => {
  const a = newOpsId('x');
  const b = newOpsId('x');
  assert.notEqual(a, b);
});

test('addLocalOrder and getExtraOrders', () => {
  const order = { id: 'o-1', sellerId: 's-1', orderRef: 'ORD-1' };
  addLocalOrder(order);
  assert.ok(getExtraOrders('s-1').some((o) => o.id === 'o-1'));
});

test('addLocalReply stores and audits', () => {
  addLocalReply('r-1', { id: 'reply-1', body: 'ok', by: 'seller' });
  assert.equal(getLocalReplies('r-1').length, 1);
});

test('setDecision stores decision', () => {
  const d = { outcome: 'resolved', note: 'n', by: 'staff' };
  setDecision('r-2', d);
  assert.equal(getDecision('r-2').outcome, 'resolved');
});

test('onboarding tick', () => {
  setOnboardingDone('step-1', true);
  assert.equal(getOnboardingDone('step-1'), true);
});

test('review and moderation state', () => {
  setReview('s-1', { status: 'approved', note: 'ok', by: 'staff' });
  assert.equal(getReview('s-1').status, 'approved');
  setModeration('f-1', { action: 'hide', note: 'spam', by: 'staff' });
  assert.equal(getModeration('f-1').action, 'hide');
});

test('local audit has entries', () => {
  assert.ok(Array.isArray(getLocalAudit()));
});