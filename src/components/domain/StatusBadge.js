// Status badges for reports, orders, confirmations, seller reviews and moderation.
// Usage: ReportStatusBadge({ status: 'awaiting_reply' })

import { h } from '../ui/dom.js';
import { Badge } from '../ui/Badge.js';
import { REPORT_STATUS_LABELS } from '../../lib/format.js';

const REPORT_TONES = {
  submitted: 'neutral',
  notice_sent: 'accent',
  awaiting_reply: 'warn',
  in_review: 'accent',
  dismissed: 'neutral',
  resolved: 'ok',
  confirmed: 'danger',
};

/** @param {{ status: string }} props */
export function ReportStatusBadge({ status }) {
  return Badge({ label: REPORT_STATUS_LABELS[status] || status, tone: REPORT_TONES[status] || 'neutral', dot: true });
}

const ORDER_LABELS = { delivered: 'Delivered', in_transit: 'In transit', dispute: 'Dispute', cancelled: 'Cancelled' };
const ORDER_TONES = { delivered: 'ok', in_transit: 'accent', dispute: 'danger', cancelled: 'neutral' };

/** @param {{ status: string }} props */
export function OrderStatusBadge({ status }) {
  return Badge({ label: ORDER_LABELS[status] || status, tone: ORDER_TONES[status] || 'neutral', dot: true });
}

const CONFIRM_LABELS = { pending: 'Waiting', confirmed: 'Confirmed', issue: 'Problem reported' };
const CONFIRM_TONES = { pending: 'warn', confirmed: 'ok', issue: 'danger' };

/** @param {{ status: string }} props */
export function ConfirmStatusBadge({ status }) {
  return Badge({ label: CONFIRM_LABELS[status] || status, tone: CONFIRM_TONES[status] || 'neutral', dot: true });
}

const REVIEW_LABELS = { open: 'In review', approved: 'Approved', hold: 'On hold', rejected: 'Declined' };
const REVIEW_TONES = { open: 'accent', approved: 'ok', hold: 'warn', rejected: 'danger' };

/** @param {{ status: string }} props */
export function ReviewStatusBadge({ status = 'open' }) {
  return Badge({ label: REVIEW_LABELS[status] || status, tone: REVIEW_TONES[status] || 'neutral', dot: true });
}

const MOD_LABELS = { keep: 'Kept', hide: 'Hidden', remove: 'Removed' };
const MOD_TONES = { keep: 'neutral', hide: 'warn', remove: 'danger' };

/** @param {{ action: string }} props */
export function ModerationBadge({ action }) {
  return Badge({ label: MOD_LABELS[action] || action, tone: MOD_TONES[action] || 'neutral', dot: true });
}

/** Small key/value row used in detail panels. */
export function MetaRow({ label, value }) {
  return h('div', { class: 'meta-row' }, h('dt', { class: 'meta-row__label' }, label), h('dd', { class: 'meta-row__value' }, value));
}

export default ReportStatusBadge;
