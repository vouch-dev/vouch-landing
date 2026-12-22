// Builds the 5-stage dispute timeline from a sample report, a local decision
// and the number of seller replies.

import { formatDateTime } from './format.js';

/**
 * @param {any} report
 * @param {{ decision?: any, replies?: number }} [extra]
 * @returns {{ title: string, meta?: string, description?: string, state: 'done'|'current'|'todo'|'danger' }[]}
 */
export function buildReportTimeline(report, { decision = null, replies = 0 } = {}) {
  const status =
    decision
      ? decision.outcome === 'confirmed'
        ? 'confirmed'
        : decision.outcome === 'dismissed'
          ? 'dismissed'
          : 'resolved'
      : report.status;
  const closed = ['dismissed', 'resolved', 'confirmed'].includes(status);
  const replied = Boolean(report.sellerReply) || replies > 0;

  const decisionTitle =
    status === 'confirmed'
      ? 'Dispute confirmed'
      : status === 'dismissed'
        ? 'Report dismissed'
        : status === 'resolved'
          ? 'Report resolved'
          : 'Staff decision';
  const decisionMeta = decision ? formatDateTime(decision.at) : status === 'in_review' ? 'In review now' : 'Not started';
  const decisionDesc =
    decision && decision.note ? decision.note : closed && report.decision && report.decision.note ? report.decision.note : undefined;

  return [
    {
      title: 'Report filed',
      meta: formatDateTime(report.createdAt),
      state: 'done',
      description: 'Buyer filed the report with sample evidence.',
    },
    {
      title: 'Notice sent to seller',
      meta: status === 'submitted' ? 'Next step' : 'Sent',
      state: status === 'submitted' ? 'current' : 'done',
      description: 'The seller gets 72 hours to reply before the report goes to review.',
    },
    {
      title: 'Seller reply window',
      meta: report.replyDueAt ? `Due ${formatDateTime(report.replyDueAt)}` : '',
      state: replied ? 'done' : status === 'awaiting_reply' ? 'current' : status === 'submitted' ? 'todo' : 'done',
      description: replied ? 'Seller replied. The right of reply is on record.' : status === 'awaiting_reply' ? 'Waiting for the seller to reply.' : undefined,
    },
    {
      title: 'Staff review',
      meta: status === 'in_review' ? 'Now' : closed ? 'Done' : '',
      state: status === 'in_review' ? 'current' : closed ? 'done' : 'todo',
      description: 'A staff member checks the evidence and the seller reply.',
    },
    {
      title: decisionTitle,
      meta: status === 'in_review' ? 'Next step' : decisionMeta,
      state: closed ? (status === 'confirmed' ? 'danger' : 'done') : 'todo',
      description: decisionDesc,
    },
  ];
}

/** Report status after a local or saved decision is applied. */
export function effectiveStatus(report, decision = null) {
  const d = decision || report.decision;
  if (!d) return report.status;
  return d.outcome === 'confirmed' ? 'confirmed' : d.outcome === 'dismissed' ? 'dismissed' : 'resolved';
}

/** Outcome value from a report decision. */
export function decisionOutcome(report, decision) {
  if (decision) return decision.outcome;
  if (!report.decision) return null;
  if (report.decision.outcome === 'confirmed' || report.decision.outcome === 'dismissed') return report.decision.outcome;
  return 'resolved';
}
