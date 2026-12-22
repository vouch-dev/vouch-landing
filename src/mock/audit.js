// Sample decision log for the admin audit page. All entries are fake.

const HOUR = 60 * 60 * 1000;
const ago = (hours) => new Date(Date.now() - hours * HOUR).toISOString();

/** Plain labels for audit action keys. */
export const AUDIT_ACTION_LABELS = {
  report_filed: 'Report filed',
  notice_sent: 'Notice sent',
  seller_replied: 'Seller replied',
  report_in_review: 'Moved to review',
  report_dismissed: 'Report dismissed',
  report_resolved: 'Report resolved',
  report_confirmed: 'Dispute confirmed',
  seller_approved: 'Seller approved',
  seller_hold: 'Seller put on hold',
  seller_rejected: 'Seller request declined',
  post_kept: 'Post kept',
  post_hidden: 'Post hidden',
  post_removed: 'Post removed',
};

/** Audit action groups for the filter on the audit page. */
export const AUDIT_GROUPS = {
  reports: ['report_filed', 'notice_sent', 'seller_replied', 'report_in_review', 'report_dismissed', 'report_resolved', 'report_confirmed'],
  sellers: ['seller_approved', 'seller_hold', 'seller_rejected'],
  moderation: ['post_kept', 'post_hidden', 'post_removed'],
};

/** @type {any[]} */
export const AUDIT_LOG = [
  {
    id: 'a-9001',
    at: ago(2),
    actor: 'Sample Staff Two',
    action: 'report_dismissed',
    target: 'r-2007',
    reason: 'The listing states the cable is sold separately. Report dismissed with no record change.',
  },
  {
    id: 'a-9002',
    at: ago(8),
    actor: 'Sample Staff One',
    action: 'post_hidden',
    target: 'f-5003',
    reason: 'Abuse in the post body. Hidden until the author edits it.',
  },
  {
    id: 'a-9003',
    at: ago(26),
    actor: 'Sample Staff One',
    action: 'seller_approved',
    target: 's-pixelbazaar',
    reason: 'Identity and payout checks passed. Approved for Silver tier review.',
  },
  {
    id: 'a-9004',
    at: ago(30),
    actor: 'Sample Staff Two',
    action: 'post_kept',
    target: 'f-5005',
    reason: 'One reply was off-topic. Main post follows the rules, so it stays.',
  },
  {
    id: 'a-9005',
    at: ago(24 * 2),
    actor: 'Sample Staff Two',
    action: 'seller_hold',
    target: 's-glowshelf',
    reason: 'One identity document is unreadable. Seller asked for a new sample copy.',
  },
  {
    id: 'a-9006',
    at: ago(24 * 3),
    actor: 'Sample Staff One',
    action: 'report_resolved',
    target: 'r-2003',
    reason: 'Seller shared the swap receipt and the buyer confirmed delivery. No tier change.',
  },
  {
    id: 'a-9007',
    at: ago(24 * 5),
    actor: 'Sample Staff One',
    action: 'report_confirmed',
    target: 'r-1998',
    reason: 'Courier proof showed no handover. Confirmed dispute counts on the record.',
  },
  {
    id: 'a-9008',
    at: ago(24 * 6),
    actor: 'Sample Staff Two',
    action: 'post_removed',
    target: 'f-4990',
    reason: 'The post listed a full phone number. Removed and the author was warned.',
  },
];
