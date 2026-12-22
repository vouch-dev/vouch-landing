// Local-only store for Phase 5 actions. Orders, dispute replies, staff decisions,
// onboarding ticks, seller reviews and moderation actions stay in memory for the
// session. Nothing is saved to a server or to storage.

const state = {
  orders: [], // Local orders added from the seller dashboard.
  replies: {}, // reportId -> [{ id, body, at, by }]
  decisions: {}, // reportId -> { outcome, note, at, by }
  onboarding: {}, // stepId -> boolean
  reviews: {}, // sellerId -> { status, note, at, by }
  moderation: {}, // flaggedId -> { action, note, at, by }
  audit: [], // Local audit entries added by staff actions.
};

let seq = 0;
export function newOpsId(prefix = 'local') {
  seq += 1;
  return `${prefix}-${seq}`;
}

/* ---------- Orders ---------- */
export function getExtraOrders(sellerId) {
  return state.orders.filter((o) => o.sellerId === sellerId);
}
export function addLocalOrder(order) {
  state.orders.unshift(order);
}

/* ---------- Dispute replies ---------- */
export function getLocalReplies(reportId) {
  return state.replies[reportId] || [];
}
export function addLocalReply(reportId, reply) {
  if (!state.replies[reportId]) state.replies[reportId] = [];
  state.replies[reportId].push(reply);
  pushAudit({
    actor: reply.by || 'Sample Seller One',
    action: 'seller_replied',
    target: reportId,
    reason: 'Seller sent a reply from the dashboard. Local state only.',
  });
}

/* ---------- Staff report decisions ---------- */
export function getDecision(reportId) {
  return state.decisions[reportId] || null;
}
export function setDecision(reportId, decision) {
  state.decisions[reportId] = decision;
  const action =
    decision.outcome === 'confirmed'
      ? 'report_confirmed'
      : decision.outcome === 'dismissed'
        ? 'report_dismissed'
        : 'report_resolved';
  pushAudit({ actor: decision.by, action, target: reportId, reason: decision.note });
  return decision;
}

/* ---------- Onboarding ticks ---------- */
export function getOnboardingDone(stepId) {
  return state.onboarding[stepId];
}
export function setOnboardingDone(stepId, done) {
  state.onboarding[stepId] = done;
}

/* ---------- Seller reviews ---------- */
export function getReview(sellerId) {
  return state.reviews[sellerId] || null;
}
export function setReview(sellerId, review) {
  state.reviews[sellerId] = review;
  const action =
    review.status === 'approved' ? 'seller_approved' : review.status === 'hold' ? 'seller_hold' : 'seller_rejected';
  pushAudit({ actor: review.by, action, target: sellerId, reason: review.note });
  return review;
}

/* ---------- Moderation ---------- */
export function getModeration(flaggedId) {
  return state.moderation[flaggedId] || null;
}
export function setModeration(flaggedId, entry) {
  state.moderation[flaggedId] = entry;
  const action = entry.action === 'keep' ? 'post_kept' : entry.action === 'hide' ? 'post_hidden' : 'post_removed';
  pushAudit({ actor: entry.by, action, target: flaggedId, reason: entry.note });
  return entry;
}

/* ---------- Audit ---------- */
export function getLocalAudit() {
  return state.audit.slice();
}
function pushAudit(entry) {
  state.audit.unshift({
    id: newOpsId('a-local'),
    at: new Date().toISOString(),
    local: true,
    ...entry,
  });
}
