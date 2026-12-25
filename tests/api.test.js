import test from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/lib/api.js';

test('sellers mock api', async () => {
  const all = await api.searchSellers('');
  assert.ok(Array.isArray(all) && all.length > 0);
  const one = await api.getSeller('loomandlane');
  assert.equal(one.handle, 'loomandlane');
  const list = await api.listSellers();
  assert.ok(list.length >= 3);
});

test('community posts mock api', async () => {
  const posts = await api.listPosts();
  assert.ok(Array.isArray(posts) && posts.length > 0);
  const first = posts[0];
  const single = await api.getPost(first.id);
  // getPost looks in POSTS mock; may be undefined for some, but should not throw
  assert.ok(single === null || typeof single === 'object');
});

test('confirmations mock api', async () => {
  const confs = await api.listConfirmations();
  assert.ok(Array.isArray(confs));
  if (confs.length) {
    const c = await api.getConfirmation(confs[0].id);
    assert.ok(c === null || typeof c === 'object');
  }
  const created = await api.createConfirmation({ sellerId: 's-loomandlane', orderRef: 'ORD-1', amount: 100 });
  assert.equal(created.status, 'pending');
  const byToken = await api.getConfirmationByToken(created.token);
  assert.ok(byToken && typeof byToken === 'object');
  const submitted = await api.submitConfirmation(created.token, 'received');
  assert.equal(submitted.ok, true);
  assert.equal(submitted.status, 'confirmed');
  const checked = await api.markTrackingChecked(created.id);
  assert.equal(checked.trackingChecked, true);
});

test('reports mock api', async () => {
  const reports = await api.listReports();
  assert.ok(Array.isArray(reports));
  const deliveries = await api.listDeliveries('s-loomandlane');
  assert.ok(Array.isArray(deliveries));
  const profile = await api.getSellerProfile('loomandlane');
  assert.equal(profile.seller.handle, 'loomandlane');
  const report = await api.getReport(reports[0]?.id || 'missing');
  // may be null for unknown
  assert.ok(report === null || typeof report === 'object');
  await api.addPaymentIdentifier('s-loomandlane', 'upi', 'TX-1');
  const created = await api.createReport({ sellerId: 's-loomandlane', reporterId: 'u-buyer-1', transactionRef: 'TX-1', amount: 100, description: 'bad' });
  assert.equal(created.status, 'awaiting_reply');
  const reply = await api.addReportReply(created.id, 'reply', 'u-seller-1');
  assert.equal(reply.reportId, created.id);
  const decision = await api.setReportDecision(created.id, { outcome: 'resolved', note: 'ok', by: 'staff' });
  assert.equal(decision.status, 'resolved');
  const audit = await api.listAudit();
  assert.ok(Array.isArray(audit));
});

test('payment identifiers mock api', async () => {
  const added = await api.addPaymentIdentifier('s-loomandlane', 'upi', 'sample@upi');
  assert.ok(added.id);
  const list = await api.listPaymentIdentifiers('s-loomandlane');
  assert.ok(list.some((x) => x.id === added.id));
  const match = await api.matchPaymentIdentifier('s-loomandlane', 'sample@upi');
  assert.equal(match, true);
  await api.removePaymentIdentifier(added.id);
  const list2 = await api.listPaymentIdentifiers('s-loomandlane');
  assert.ok(!list2.some((x) => x.id === added.id));
  await assert.rejects(api.addPaymentIdentifier('s-loomandlane', 'upi', ''), /Value is required/);
});

test('verification mock api', async () => {
  const v0 = await api.getVerification('s-loomandlane');
  assert.equal(v0.status, 'not_started');
  const scheduled = await api.scheduleVerification('s-loomandlane');
  assert.equal(scheduled.status, 'video_call_scheduled');
  const updated = await api.setVerificationStatus('s-loomandlane', { status: 'verified', notes: 'ok', by: 'staff' });
  assert.equal(updated.status, 'verified');
});

test('orders and ops mock api', async () => {
  const orders = await api.listOrders('s-loomandlane');
  assert.ok(Array.isArray(orders));
  const flagged = await api.listFlaggedPosts();
  assert.ok(Array.isArray(flagged));
  const steps = await api.listOnboardingSteps();
  assert.ok(Array.isArray(steps));
  const users = await api.listUsers();
  assert.ok(users.length > 0);
  const counts = await api.getAdminCounts();
  assert.ok(typeof counts.sellers === 'number');
});

test('report checks and evidence mock api', async () => {
  assert.equal(await api.countReportsByReporterToday('u-buyer-1'), 0);
  assert.equal(await api.hasDuplicateReport('s-loomandlane', 'TX-1'), false);
  const ev = await api.uploadEvidence('r-1', { name: 'file.pdf', type: 'application/pdf', size: 10 });
  assert.ok(ev.id);
  assert.deepEqual(await api.listEvidence('r-1'), []);
  assert.equal(await api.getEvidenceSignedUrl('path'), null);
  assert.equal(await api.recomputeSellerTier('s-loomandlane'), null);
});

test('account mock api', async () => {
  const data = await api.exportUserData('u-buyer-1');
  assert.equal(data.userId, 'u-buyer-1');
  const del = await api.requestAccountDeletion('u-buyer-1');
  assert.equal(del.ok, true);
});

test('community interactions mock api', async () => {
  const post = await api.createPost({ authorId: 'u-buyer-2', body: 'hello', lane: 'discussion' });
  assert.ok(post.id);
  const reply = await api.addPostReply(post.id, { authorId: 'u-seller-1', body: 'reply' });
  assert.equal(reply.postId, post.id);
  const helpful = await api.toggleHelpful(post.id, 'u-buyer-2');
  assert.equal(helpful.active, true);
  const reported = await api.reportPost(post.id, 'u-buyer-2', 'spam');
  assert.equal(reported.postId, post.id);
  const queue = await api.listModerationQueue();
  assert.ok(Array.isArray(queue));
  const moderated = await api.moderatePost('q-1', { action: 'keep', notes: 'ok', by: 'staff' });
  assert.equal(moderated.action, 'keep');
});

test('createPost validations', async () => {
  await assert.rejects(api.createPost({ authorId: 'u-buyer-3', body: 'call 9876543210' }), /blocked content/);
  await assert.rejects(api.createPost({ authorId: 'u-buyer-3', body: 'hi', lane: 'verified' }), /transaction ID/);
});