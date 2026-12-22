// Dispute status rules. A report moves through fixed stages and can only
// move forward, except for the final staff decision.

export const REPORT_STATUSES = [
  'submitted',
  'notice_sent',
  'awaiting_reply',
  'in_review',
  'resolved',
  'dismissed',
  'confirmed',
];

export const FINAL_STATUSES = ['resolved', 'dismissed', 'confirmed'];

export function isFinalStatus(status) {
  return FINAL_STATUSES.includes(status);
}

/**
 * Apply one event to a report status.
 * Events: file, notice, seller_reply, start_review, resolve, dismiss, confirm.
 * @param {string} current
 * @param {string} event
 * @returns {string}
 */
export function nextReportStatus(current, event) {
  switch (event) {
    case 'file':
      return 'submitted';
    case 'notice':
      return current === 'submitted' ? 'notice_sent' : current;
    case 'open_reply_window':
      return ['submitted', 'notice_sent'].includes(current) ? 'awaiting_reply' : current;
    case 'seller_reply':
      return current === 'awaiting_reply' ? 'in_review' : current;
    case 'start_review':
      return ['awaiting_reply', 'notice_sent', 'submitted'].includes(current) ? 'in_review' : current;
    case 'resolve':
      return 'resolved';
    case 'dismiss':
      return 'dismissed';
    case 'confirm':
      return 'confirmed';
    default:
      return current;
  }
}

export function canTransition(current, event) {
  return nextReportStatus(current, event) !== current || FINAL_STATUSES.includes(nextReportStatus(current, event));
}

export function replyDueAt(createdAt = new Date()) {
  const date = createdAt instanceof Date ? createdAt : new Date(createdAt);
  return new Date(date.getTime() + 72 * 60 * 60 * 1000).toISOString();
}