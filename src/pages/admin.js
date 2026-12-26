// Admin (staff) pages: overview, report queue, report review with decision panel,
// seller reviews, moderation and the audit log. Mock data only.
// Decisions, reviews and moderation actions stay in local memory.

import { h, uid } from '../components/ui/dom.js';
import { Card } from '../components/ui/Card.js';
import { StatCard } from '../components/ui/StatCard.js';
import { Table } from '../components/ui/Table.js';
import { Badge } from '../components/ui/Badge.js';
import { Button } from '../components/ui/Button.js';
import { Input } from '../components/ui/Input.js';
import { Select } from '../components/ui/Select.js';
import { Textarea } from '../components/ui/Textarea.js';
import { RadioCard } from '../components/ui/RadioCard.js';
import { SegmentedControl } from '../components/ui/SegmentedControl.js';
import { Drawer } from '../components/ui/Drawer.js';
import { Modal } from '../components/ui/Modal.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Timeline } from '../components/ui/Timeline.js';
import { TierBadge } from '../components/ui/TierBadge.js';
import { showToast } from '../components/ui/Toast.js';
import { ReportStatusBadge, ReviewStatusBadge, ModerationBadge } from '../components/domain/StatusBadge.js';
import { Countdown } from '../components/domain/Countdown.js';
import {
  getAdminCounts,
  listReports,
  listAudit,
  listSellers,
  getReport,
  listFlaggedPosts,
  setReportDecision,
  getVerification,
  setVerificationStatus,
  listConfirmations,
  markTrackingChecked,
} from '../lib/api.js';
import { useSession, canAccess } from '../lib/auth.js';
import { formatRs, formatDate, formatDateTime, timeAgo, maskUpi } from '../lib/format.js';
const AUDIT_ACTION_LABELS = {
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
const AUDIT_GROUPS = {
  reports: ['report_filed', 'notice_sent', 'seller_replied', 'report_in_review', 'report_dismissed', 'report_resolved', 'report_confirmed'],
  sellers: ['seller_approved', 'seller_hold', 'seller_rejected'],
  moderation: ['post_kept', 'post_hidden', 'post_removed'],
};
import {
  getDecision,
  setDecision,
  getReview,
  setReview,
  getModeration,
  setModeration,
  getLocalReplies,
  getLocalAudit,
} from '../lib/opsStore.js';
import { buildReportTimeline, effectiveStatus } from '../lib/reportTimeline.js';
import { getForcedState, errorState } from './stub.js';
import { pageHead, go, accessDenied, opsSkeleton, withRail, metaList } from './pagekit.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const CLOSED = ['resolved', 'dismissed', 'confirmed'];
const sellerLink = (sellers, id) => {
  const s = sellers.find((x) => x.id === id);
  return s ? h('a', { class: 'ops-link', href: `/seller/${encodeURIComponent(s.handle)}`, 'data-link': '' }, `@${s.handle}`) : 'Sample seller';
};
const reportHref = (id) => `/admin/reports/${encodeURIComponent(id)}`;

function auditTone(action) {
  if (['report_confirmed', 'post_removed', 'seller_rejected'].includes(action)) return 'danger';
  if (['seller_hold', 'post_hidden'].includes(action)) return 'warn';
  if (['report_resolved', 'seller_approved'].includes(action)) return 'ok';
  if (['report_filed', 'seller_replied', 'notice_sent', 'report_in_review'].includes(action)) return 'neutral';
  return 'accent';
}

/* ============ Overview ============ */

export function renderAdminOverviewPage() {
  const title = 'Admin overview';
  if (!canAccess('admin')) return accessDenied(title, 'admin');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const head = () => pageHead({ title, description: 'Counts overview for staff. Sample records only.' });

  async function load() {
    page.replaceChildren(head(), opsSkeleton());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await wait(320);
        throw new Error('Sample error');
      }
      if (forced === 'empty') {
        page.replaceChildren(
          head(),
          EmptyState({
            icon: '◎',
            title: 'Queues are empty',
            description: 'There are no sample reports, reviews or flagged posts right now.',
            actionLabel: 'Open reports queue',
            onAction: () => go('/admin/reports'),
          })
        );
        return;
      }
      const [counts, reports, audit, sellers, confirmations] = await Promise.all([
        getAdminCounts(),
        listReports(),
        listAudit(),
        listSellers(),
        listConfirmations(),
      ]);
      page.replaceChildren(head(), renderAdminOverview({ counts, reports, audit, sellers, confirmations }));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderAdminOverview({ counts, reports, audit, sellers, confirmations }) {
  const open = reports
    .map((r) => ({ ...r, effectiveStatus: effectiveStatus(r, getDecision(r.id)) }))
    .filter((r) => !CLOSED.includes(r.effectiveStatus))
    .sort((a, b) => (a.replyDueAt || '9999').localeCompare(b.replyDueAt || '9999'));
  const allAudit = [...getLocalAudit(), ...audit].sort((a, b) => b.at.localeCompare(a.at));

  const stats = h(
    'div',
    { class: 'stat-grid' },
    StatCard({ label: 'Open reports', value: String(open.length), hint: 'Need a staff decision', tone: open.length ? 'danger' : 'ok' }),
    StatCard({ label: 'Awaiting seller reply', value: String(reports.filter((r) => r.status === 'awaiting_reply').length), hint: '72-hour window running' }),
    StatCard({ label: 'In review', value: String(reports.filter((r) => r.status === 'in_review').length), hint: 'Ready to decide' }),
    StatCard({ label: 'Flagged posts', value: String(counts.flagged), hint: 'In the moderation queue' }),
    StatCard({ label: 'Decisions logged', value: String(allAudit.length), hint: 'Sample audit entries' })
  );

  const main = [
    Card({
      title: 'Tracking checks',
      description: 'Mark a tracking number as checked by hand.',
      children: h(
        'div',
        { class: 'ops-form' },
        ...((confirmations || []).length
          ? (confirmations || []).map((c) =>
              h('div', { class: 'ops-row' },
                h('span', {}, `${c.orderRef} · ${c.trackingRef || 'no tracking'} · ${c.trackingChecked ? 'checked' : 'unchecked'}`),
                Button({
                  label: c.trackingChecked ? 'Checked' : 'Mark checked',
                  variant: 'secondary',
                  size: 'sm',
                  disabled: Boolean(c.trackingChecked),
                  onClick: async () => {
                    await markTrackingChecked(c.id, null);
                    showToast('Tracking marked as checked.', { tone: 'ok' });
                  },
                })
              )
            )
          : [h('p', { class: 'ops-muted' }, 'No confirmations yet.')])
      ),
    }),
    Card({
      title: 'Reports needing attention',
      description: 'Oldest reply deadlines first. Sample reports only.',
      action: h('a', { class: 'ops-link ops-link--sm', href: '/admin/reports', 'data-link': '' }, 'Open queue'),
      children: Table({
        dense: true,
        caption: 'Open sample reports',
        columns: [
          { key: 'id', label: 'Report', render: (row) => h('a', { class: 'ops-link ops-strong', href: reportHref(row.id), 'data-link': '' }, row.id) },
          { key: 'sellerId', label: 'Seller', render: (row) => sellerLink(sellers, row.sellerId) },
          { key: 'status', label: 'Status', render: (row) => ReportStatusBadge({ status: row.effectiveStatus }) },
          {
            key: 'due',
            label: 'Reply due',
            render: (row) =>
              row.effectiveStatus === 'awaiting_reply' && row.replyDueAt
                ? Countdown({ dueAt: row.replyDueAt })
                : row.effectiveStatus === 'submitted'
                  ? h('span', { class: 'ops-muted' }, 'Notice not sent')
                  : h('span', { class: 'ops-muted' }, '—'),
          },
        ],
        rows: open.slice(0, 5),
        emptyText: 'No open sample reports. All caught up.',
      }),
    }),
    Card({
      title: 'Recent decisions',
      description: 'The latest entries in the audit log.',
      action: h('a', { class: 'ops-link ops-link--sm', href: '/admin/audit', 'data-link': '' }, 'Open audit log'),
      children: Timeline({
        items: allAudit.slice(0, 5).map((entry) => ({
          title: `${AUDIT_ACTION_LABELS[entry.action] || entry.action} · ${entry.target}`,
          meta: `${entry.actor} · ${formatDateTime(entry.at)}`,
          description: entry.reason,
          state: auditTone(entry.action) === 'danger' ? 'danger' : 'done',
        })),
      }),
    }),
  ];

  const rail = [
    Card({
      title: 'Staff tools',
      children: h(
        'div',
        { class: 'ops-link-list' },
        h('a', { class: 'ops-link-row', href: '/admin/reports', 'data-link': '' }, 'Reports queue'),
        h('a', { class: 'ops-link-row', href: '/admin/sellers', 'data-link': '' }, 'Seller reviews'),
        h('a', { class: 'ops-link-row', href: '/admin/moderation', 'data-link': '' }, 'Moderation'),
        h('a', { class: 'ops-link-row', href: '/admin/audit', 'data-link': '' }, 'Audit log')
      ),
    }),
    Card({
      title: 'How decisions work',
      children: h(
        'ul',
        { class: 'ops-list' },
        h('li', {}, 'Dismiss a report when it does not hold up. Nothing changes on the seller record.'),
        h('li', {}, 'Resolve a report when the reply and evidence close the case.'),
        h('li', {}, 'Confirm a dispute when the buyer is right. It counts on the record.'),
        h('li', {}, 'Every decision needs a reason and goes to the audit log.')
      ),
    }),
    h('p', { class: 'ops-muted ops-note' }, 'Private pilot.'),
  ];

  return h('div', { class: 'ops-wrap' }, stats, withRail(main, rail));
}

/* ============ Reports queue ============ */

export function renderAdminReportsPage() {
  const title = 'Reports queue';
  if (!canAccess('admin')) return accessDenied(title, 'admin');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const head = () => pageHead({ title, description: 'Queue of buyer reports for staff review. Sample records.' });

  async function load() {
    page.replaceChildren(head(), opsSkeleton());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await wait(320);
        throw new Error('Sample error');
      }
      if (forced === 'empty') {
        page.replaceChildren(
          head(),
          EmptyState({
            icon: '◇',
            title: 'No reports in the queue',
            description: 'New sample reports appear here when buyers file them.',
            actionLabel: 'Back to overview',
            onAction: () => go('/admin'),
          })
        );
        return;
      }
      const [reports, sellers] = await Promise.all([listReports(), listSellers()]);
      page.replaceChildren(head(), renderReportsQueue(reports, sellers));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderReportsQueue(reports, sellers) {
  const rows = reports.map((r) => {
    const decision = getDecision(r.id) || r.decision || null;
    return { ...r, effectiveStatus: effectiveStatus(r, decision), local: Boolean(getDecision(r.id)) };
  });
  const state = { group: 'all', query: '' };

  const listHost = h('div', { class: 'card ops-table-card' });
  const countEl = h('span', { class: 'ops-count' });

  const search = Input({
    id: uid('reports-search'),
    type: 'search',
    placeholder: 'Search report, seller or summary',
    label: 'Search reports',
    onInput: (event) => {
      state.query = event.target.value;
      renderList();
    },
  });
  search.classList.add('ops-toolbar__search');

  const seg = SegmentedControl({
    name: 'report-group',
    ariaLabel: 'Filter reports',
    options: [
      { value: 'all', label: 'All' },
      { value: 'open', label: 'Open' },
      { value: 'awaiting_reply', label: 'Awaiting reply' },
      { value: 'in_review', label: 'In review' },
      { value: 'closed', label: 'Closed' },
    ],
    value: state.group,
    onChange: (value) => {
      state.group = value;
      renderList();
    },
  });

  function clearFilters() {
    state.group = 'all';
    state.query = '';
    search.value = '';
    seg.querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.value === 'all')));
    renderList();
  }

  function matchesGroup(row, group) {
    if (group === 'all') return true;
    if (group === 'open') return !CLOSED.includes(row.effectiveStatus);
    if (group === 'closed') return CLOSED.includes(row.effectiveStatus);
    return row.effectiveStatus === group;
  }

  function renderList() {
    const q = state.query.trim().toLowerCase();
    const list = rows
      .filter((row) => {
        if (!matchesGroup(row, state.group)) return false;
        if (!q) return true;
        const seller = sellers.find((s) => s.id === row.sellerId);
        return [row.id, seller ? seller.handle : '', row.orderRef, row.summary, row.buyerMasked].some((v) =>
          String(v).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    countEl.textContent = `${list.length} sample ${list.length === 1 ? 'report' : 'reports'}`;

    if (!list.length) {
      listHost.replaceChildren(
        EmptyState({
          title: 'No reports match',
          description: 'Try another status or clear the search.',
          actionLabel: 'Clear filters',
          onAction: () => clearFilters(),
        })
      );
      return;
    }

    listHost.replaceChildren(
      Table({
        dense: true,
        caption: 'Sample reports queue',
        columns: [
          {
            key: 'id',
            label: 'Report',
            render: (row) =>
              h('a', { class: 'ops-link ops-strong', href: reportHref(row.id), 'data-link': '' }, row.id, row.local ? h('span', { class: 'local-chip' }, 'Local') : null),
          },
          { key: 'sellerId', label: 'Seller', render: (row) => sellerLink(sellers, row.sellerId) },
          { key: 'buyerMasked', label: 'Buyer' },
          { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatRs(row.amount) },
          { key: 'status', label: 'Status', render: (row) => ReportStatusBadge({ status: row.effectiveStatus }) },
          { key: 'createdAt', label: 'Filed', render: (row) => formatDateTime(row.createdAt) },
          {
            key: 'due',
            label: 'Reply due',
            render: (row) =>
              row.effectiveStatus === 'awaiting_reply' && row.replyDueAt
                ? Countdown({ dueAt: row.replyDueAt })
                : h('span', { class: 'ops-muted' }, row.effectiveStatus === 'submitted' ? 'Notice not sent' : '—'),
          },
          {
            key: 'action',
            label: '',
            align: 'right',
            render: (row) =>
              h('a', { class: 'btn btn--secondary btn--sm ops-row-btn', href: reportHref(row.id), 'data-link': '' }, row.effectiveStatus === 'in_review' || row.effectiveStatus === 'awaiting_reply' ? 'Review' : 'Open'),
          },
        ],
        rows: list,
      })
    );
  }

  renderList();

  return h('div', { class: 'ops-wrap' }, h('div', { class: 'ops-toolbar' }, search, h('div', { class: 'ops-toolbar__seg' }, seg), countEl), listHost);
}

/* ============ Report review ============ */

export function renderAdminReportReviewPage(params = {}) {
  const title = 'Report review';
  if (!canAccess('admin')) return accessDenied(title, 'admin');
  const id = params.id || '';
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const session = useSession();

  async function load() {
    page.replaceChildren(opsSkeleton());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await wait(320);
        throw new Error('Sample error');
      }
      const data = forced === 'empty' ? null : await getReport(id);
      if (!data) {
        page.replaceChildren(
          h(
            'div',
            { class: 'ops-wrap' },
            h('a', { class: 'btn btn--ghost btn--sm', href: '/admin/reports', 'data-link': '' }, '← Reports queue'),
            EmptyState({
              icon: '?',
              title: 'Report not found',
              description: `No sample report matches “${id}”. Try a sample id such as r-2001.`,
              actionLabel: 'Back to reports queue',
              onAction: () => go('/admin/reports'),
            })
          )
        );
        return;
      }
      page.replaceChildren(renderReportReview({ ...data, user: session.user }));
    } catch {
      page.replaceChildren(errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderReportReview({ report, seller, reporter, user }) {
  const root = h('div', { class: 'ops-wrap admin-review' });
  const confirmHost = h('div', { class: 'confirm-summary' });

  function buildDecisionOutcome(outcome) {
    return outcome === 'confirmed' ? 'Confirm dispute' : outcome === 'dismissed' ? 'Dismiss report' : 'Resolve report';
  }

  function paint() {
    const localDecision = getDecision(report.id);
    const decision = localDecision || report.decision || null;
    const status = effectiveStatus(report, localDecision);
    const localReplies = getLocalReplies(report.id);
    const timeline = buildReportTimeline(report, { decision, replies: localReplies.length });

    /* Header */
    const back = h('a', { class: 'btn btn--ghost btn--sm admin-back', href: '/admin/reports', 'data-link': '' }, '← Reports queue');
    const header = h(
      'header',
      { class: 'page-head ops-head' },
      h(
        'div',
        { class: 'ops-head__row' },
        h(
          'div',
          { class: 'ops-head__text' },
          h(
            'div',
            { class: 'page-head__top' },
            h('h1', { class: 'page-title' }, `Report ${report.id}`),
            ReportStatusBadge({ status }),
            h('span', { class: 'sample-chip' }, 'Sample')
          ),
          h(
            'p',
            { class: 'page-desc' },
            `${report.category} · order ${report.orderRef} · ${formatRs(report.amount)} · filed ${formatDateTime(report.createdAt)}`
          )
        )
      )
    );

    /* Col 1: details, seller reply, timeline */
    const sellerReplyEl = report.sellerReply || localReplies.length
      ? h(
          'div',
          { class: 'seller-reply' },
          h(
            'div',
            { class: 'seller-reply__head' },
            h('span', { class: 'seller-reply__chip' }, 'Seller reply'),
            report.sellerReply ? h('span', { class: 'seller-reply__time' }, formatDateTime(report.sellerReply.at)) : null
          ),
          report.sellerReply ? h('p', { class: 'seller-reply__body review-reply-body' }, report.sellerReply.body) : null,
          ...localReplies.map((r) =>
            h(
              'div',
              { class: 'review-local-reply' },
              h('p', { class: 'seller-reply__body review-reply-body' }, r.body),
              h('span', { class: 'seller-reply__time' }, `${r.by || 'Seller'} · ${formatDateTime(r.at)} · local state only`)
            )
          )
        )
      : h(
          'p',
          { class: 'ops-text' },
          status === 'awaiting_reply'
            ? 'No reply from the seller yet. The 72-hour window is still open.'
            : status === 'submitted'
              ? 'The seller notice has not been sent yet.'
              : 'No seller reply on this report.'
        );

    const detailsCard = Card({
      title: 'Report details',
      children: [
        h('p', { class: 'review-summary' }, report.summary),
        metaList([
          { label: 'Seller', value: sellerLink([seller].filter(Boolean), report.sellerId) },
          { label: 'Seller status', value: seller ? `${seller.status === 'active' ? 'Active' : 'Dispute open'} · ${seller.openDisputes} open` : '—' },
          { label: 'Buyer (masked)', value: `${report.buyerMasked}${reporter ? ` · ${reporter.displayName}` : ''}` },
          { label: 'Order ref', value: report.orderRef },
          { label: 'Amount', value: formatRs(report.amount) },
          { label: 'Category', value: report.category },
          { label: 'Filed', value: formatDateTime(report.createdAt) },
          {
            label: 'Reply due',
            value: report.replyDueAt
              ? status === 'awaiting_reply' && !decision
                ? Countdown({ dueAt: report.replyDueAt })
                : formatDateTime(report.replyDueAt)
              : 'Notice not sent',
          },
          { label: 'Status', value: ReportStatusBadge({ status }) },
        ]),
      ],
    });

    const replyCard = Card({ title: 'Seller right of reply', children: [sellerReplyEl] });
    const timelineCard = Card({
      title: 'Dispute timeline',
      description: 'Five stages from report to decision.',
      children: Timeline({ items: timeline }),
    });

    /* Col 2: evidence + audit trail */
    const evidenceItems = (report.evidence || []).map((ev) => {
      if (ev.kind === 'file') {
        return h(
          'div',
          { class: 'evidence-row' },
          h('span', { class: 'evidence-row__icon', 'aria-hidden': 'true' }, '▤'),
          h('div', { class: 'evidence-row__text' }, h('span', { class: 'evidence-row__name' }, ev.name), h('span', { class: 'ops-muted' }, ev.meta)),
          Button({
            label: 'Preview',
            variant: 'ghost',
            size: 'sm',
            onClick: () => showToast('Sample evidence. File preview is not live yet.', { tone: 'neutral' }),
          })
        );
      }
      return h(
        'blockquote',
        { class: 'evidence-chat' },
        h('span', { class: 'evidence-chat__title' }, ev.title || 'Chat excerpt (sample)'),
        h('p', { class: 'evidence-chat__body' }, ev.body)
      );
    });

    const evidenceCard = Card({
      title: 'Evidence',
      description: 'Files and chat excerpts from the buyer. Samples only.',
      children: evidenceItems.length
        ? [h('div', { class: 'evidence-list' }, ...evidenceItems), h('p', { class: 'ops-muted ops-note' }, 'Sample evidence. Files are not real.')]
        : [h('p', { class: 'ops-text' }, 'No evidence attached to this sample report.')],
    });

    const auditEntries = [...(report.audit || []), ...getLocalAudit().filter((a) => a.target === report.id)]
      .slice()
      .sort((a, b) => b.at.localeCompare(a.at));
    const auditCard = Card({
      title: 'Audit trail',
      description: 'Every step and decision on this report.',
      children: Timeline({
        items: auditEntries.map((entry) => ({
          title: `${AUDIT_ACTION_LABELS[entry.action] || entry.action}`,
          meta: `${entry.actor} · ${formatDateTime(entry.at)}${entry.local ? ' · local state only' : ''}`,
          description: entry.reason,
          state: auditTone(entry.action) === 'danger' ? 'danger' : 'done',
        })),
      }),
    });

    /* Col 3: decision panel */
    let decisionCard;
    if (decision) {
      decisionCard = Card({
        title: 'Decision',
        className: 'decision-panel',
        children: h(
          'div',
          { class: 'decision-result' },
          h('span', { class: 'decision-result__label' }, 'Recorded outcome'),
          h('strong', { class: 'decision-result__outcome' }, buildDecisionOutcome(decision.outcome)),
          h('p', { class: 'decision-note__text' }, decision.note),
          h('span', { class: 'decision-note__meta' }, `${decision.by} · ${formatDateTime(decision.at)}`),
          h(
            'p',
            { class: 'ops-muted ops-note' },
            localDecision ? 'Decision recorded in local state. Nothing is saved.' : 'Sample decision saved in the mock data.'
          )
        ),
      });
    } else {
      const state = { choice: '', note: '', showErrors: false };
      const noteId = uid('decision-note');
      const errorEl = h('p', { class: 'field__error', role: 'alert', hidden: true });
      const note = Textarea({
        id: noteId,
        rows: 4,
        placeholder: 'Say why. This text goes to the audit log.',
        label: 'Reason',
        onInput: (event) => {
          state.note = event.target.value;
          sync();
        },
      });
      const continueBtn = Button({ label: 'Review decision', disabled: true });

      const modal = Modal({
        title: 'Confirm decision',
        description: 'This records the decision and adds it to the audit log.',
        content: confirmHost,
        actions: [
          Button({ label: 'Cancel', variant: 'secondary', onClick: () => modal.close() }),
          Button({
            label: 'Confirm decision',
            onClick: () => {
              const text = state.note.trim();
              if (!state.choice || !text) return;
              setDecision(report.id, {
                outcome: state.choice,
                note: text,
                at: new Date().toISOString(),
                by: user ? user.displayName : 'Sample Staff One',
              });
              setReportDecision(report.id, {
                outcome: state.choice,
                note: text,
                by: user ? user.displayName : 'Sample Staff One',
              }).catch(() => {});
              modal.close();
              showToast('Sample decision recorded in local state. Nothing is saved.', { tone: 'ok' });
              paint();
            },
          }),
        ],
      });

      function sync() {
        const ok = state.choice.length > 0 && state.note.trim().length > 0;
        continueBtn.disabled = !ok;
        if (state.showErrors) {
          errorEl.hidden = state.note.trim().length > 0;
          errorEl.textContent = errorEl.hidden ? '' : 'Add a short reason for the audit log.';
        }
      }

      continueBtn.addEventListener('click', () => {
        if (state.choice && state.note.trim()) {
          confirmHost.replaceChildren(
            h('p', { class: 'confirm-summary__line' }, h('strong', {}, buildDecisionOutcome(state.choice)), ' for ', h('strong', {}, `report ${report.id}`), ` (${seller ? `@${seller.handle}` : 'sample seller'}).`),
            h('blockquote', { class: 'confirm-summary__note' }, state.note.trim()),
            h('p', { class: 'ops-muted ops-note' }, 'The seller gets a right of reply on confirmed disputes.')
          );
          modal.open();
        } else {
          state.showErrors = true;
          sync();
          note.focus();
        }
      });

      decisionCard = Card({
        title: 'Decision',
        description: 'Pick one outcome and give a reason. The reason goes to the audit log.',
        className: 'decision-panel',
        children: [
          h(
            'fieldset',
            { class: 'ops-fieldset' },
            h('legend', { class: 'field__label' }, 'Outcome'),
            ...['dismissed', 'resolved', 'confirmed'].map((value) =>
              RadioCard({
                id: uid('decision-choice'),
                name: 'decision-outcome',
                value,
                title: value === 'dismissed' ? 'Dismiss report' : value === 'resolved' ? 'Resolve report' : 'Confirm dispute',
                description:
                  value === 'dismissed'
                    ? 'No action against the seller. The report closes and the record stays the same.'
                    : value === 'resolved'
                      ? 'The reply and evidence close the case. No tier change by default.'
                      : 'Uphold the buyer. A confirmed dispute counts on the seller record.',
                onChange: () => {
                  state.choice = value;
                  sync();
                },
              })
            )
          ),
          h(
            'div',
            { class: 'field' },
            h('label', { class: 'field__label', for: noteId }, 'Reason (shown in the audit log)'),
            note,
            errorEl
          ),
          h('div', { class: 'ops-actions' }, continueBtn),
          modal.el,
        ],
      });
    }

    root.replaceChildren(
      back,
      header,
      h(
        'div',
        { class: 'review-grid' },
        h('div', { class: 'review-col' }, detailsCard, replyCard, timelineCard),
        h('div', { class: 'review-col' }, evidenceCard, auditCard),
        h('div', { class: 'review-col review-col--decision' }, decisionCard)
      )
    );
  }

  paint();
  return root;
}

/* ============ Seller reviews ============ */

export function renderAdminSellersPage() {
  const title = 'Seller reviews';
  if (!canAccess('admin')) return accessDenied(title, 'admin');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const session = useSession();
  const head = () => pageHead({ title, description: 'Seller verification requests. Check identity, payout and delivery samples before approval. Sample records.' });

  async function load() {
    page.replaceChildren(head(), opsSkeleton());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await wait(320);
        throw new Error('Sample error');
      }
      if (forced === 'empty') {
        page.replaceChildren(
          head(),
          EmptyState({
            icon: '✓',
            title: 'No seller reviews waiting',
            description: 'New verification requests appear here for staff review.',
            actionLabel: 'Back to overview',
            onAction: () => go('/admin'),
          })
        );
        return;
      }
      const sellers = await listSellers();
      page.replaceChildren(head(), renderSellerReviews(sellers, session.user));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderSellerReviews(sellers, user) {
  const state = { filter: 'all', query: '', selected: null, choice: '', note: '' };
  const listHost = h('div', { class: 'card ops-table-card' });
  const countEl = h('span', { class: 'ops-count' });

  const search = Input({
    id: uid('seller-review-search'),
    type: 'search',
    placeholder: 'Search handle or category',
    label: 'Search sellers',
    onInput: (event) => {
      state.query = event.target.value;
      renderList();
    },
  });
  search.classList.add('ops-toolbar__search');

  const seg = SegmentedControl({
    name: 'review-filter',
    ariaLabel: 'Filter seller reviews',
    options: [
      { value: 'all', label: 'All' },
      { value: 'open', label: 'In review' },
      { value: 'approved', label: 'Approved' },
      { value: 'hold', label: 'On hold' },
      { value: 'rejected', label: 'Declined' },
    ],
    value: state.filter,
    onChange: (value) => {
      state.filter = value;
      renderList();
    },
  });

  /* Review drawer */
  const drawerBody = h('div', { class: 'seller-review' });
  const errorEl = h('p', { class: 'field__error', role: 'alert', hidden: true });
  const saveBtn = Button({ label: 'Save review', disabled: true });
  let drawer;
  drawer = Drawer({
    title: 'Seller review',
    description: 'Private pilot. No documents are stored.',
    content: drawerBody,
    footer: [Button({ label: 'Cancel', variant: 'secondary', onClick: () => drawer.close() }), saveBtn],
  });

  function statusOf(seller) {
    const review = getReview(seller.id);
    return review ? review.status : 'open';
  }

  function openSeller(seller) {
    state.selected = seller;
    const existing = getReview(seller.id);
    state.choice = existing ? existing.status : '';
    state.note = existing ? existing.note : '';
    errorEl.hidden = true;
    syncSave();

    const checks = [
      { label: 'Identity check', detail: 'Masked ID ending 4821. Last 4 digits only.', ok: seller.tier !== 'unverified' },
      { label: 'Payout check', detail: `UPI ${maskUpi('loomastore@upi')} matches the business name (sample).`, ok: seller.status !== 'dispute_open' },
      { label: 'Delivery samples checked', detail: `${seller.confirmedDeliveries} confirmed deliveries on record.`, ok: seller.confirmedDeliveries >= 10 },
      { label: 'No open hard-evidence disputes', detail: seller.openDisputes ? `${seller.openDisputes} open dispute needs a look first.` : 'No open disputes.', ok: seller.openDisputes === 0 },
    ];

    const options = [
      { value: 'approved', title: 'Approve request', description: 'Checks passed. The seller keeps their current tier and can collect deliveries.' },
      { value: 'hold', title: 'Put on hold', description: 'Ask for a clearer sample copy. The record stays limited.' },
      { value: 'rejected', title: 'Decline request', description: 'The request does not meet the basic checks.' },
    ];

    const noteId = uid('seller-review-note');
    const note = Textarea({
      id: noteId,
      rows: 3,
      placeholder: 'Short note for the audit log.',
      value: state.note,
      label: 'Review note',
      onInput: (event) => {
        state.note = event.target.value;
        syncSave();
      },
    });

    drawerBody.replaceChildren(
      h(
        'div',
        { class: 'review-seller-head' },
        h('div', { class: 'review-seller-head__title' }, h('strong', {}, `@${seller.handle}`), TierBadge({ tier: seller.tier })),
        h('span', { class: 'ops-muted' }, `${seller.category} · active since ${formatDate(seller.activeSince)}`)
      ),
      metaList([
        { label: 'Confirmed deliveries', value: String(seller.confirmedDeliveries) },
        { label: 'Independent share', value: `${seller.independentShare}%` },
        { label: 'Dispute rate', value: `${seller.disputeRate}%` },
        { label: 'Open disputes', value: String(seller.openDisputes) },
        { label: 'Current status', value: ReviewStatusBadge({ status: existing ? existing.status : 'open' }) },
      ]),
      h(
        'div',
        { class: 'review-checks' },
        h('span', { class: 'field__label' }, 'Checks (sample)'),
        ...checks.map((check) =>
          h(
            'div',
            { class: 'review-check' },
            h('div', { class: 'review-check__text' }, h('span', { class: 'review-check__label' }, check.label), h('span', { class: 'ops-muted' }, check.detail)),
            Badge({ label: check.ok ? 'Passed' : 'Needs a look', tone: check.ok ? 'ok' : 'warn', dot: true })
          )
        )
      ),
      h(
        'fieldset',
        { class: 'ops-fieldset' },
        h('legend', { class: 'field__label' }, 'Decision'),
        ...options.map((opt) =>
          RadioCard({
            id: uid('seller-review-choice'),
            name: 'seller-review-outcome',
            value: opt.value,
            title: opt.title,
            description: opt.description,
            checked: state.choice === opt.value,
            onChange: () => {
              state.choice = opt.value;
              syncSave();
            },
          })
        )
      ),
      h('div', { class: 'field' }, h('label', { class: 'field__label', for: noteId }, 'Review note (shown in the audit log)'), note, errorEl),
      h('div', { id: 'verification-host', class: 'ops-form' }),
      h('p', { class: 'drawer-note' }, 'Sample checks only. Do not upload real documents in this preview.')
    );
    drawer.open();
    loadVerification(seller);

  async function loadVerification(seller) {
    const host = document.getElementById('verification-host');
    if (!host) return;
    host.replaceChildren(h('p', { class: 'ops-muted' }, 'Loading verification...'));
    try {
      const v = await getVerification(seller.id);
      const statusLabel = String(v.status || 'not_started').replace(/_/g, ' ');
      host.replaceChildren(
        h('h3', { class: 'ops-strong' }, 'Seller verification (manual)'),
        h('p', { class: 'ops-muted' }, `Status: ${statusLabel}`),
        v.notes ? h('p', { class: 'ops-muted' }, `Notes: ${v.notes}`) : null,
        h('div', { class: 'ops-actions' },
          Button({ label: 'Schedule video call', variant: 'secondary', onClick: async () => {
            await setVerificationStatus(seller.id, { status: 'video_call_scheduled', notes: 'Video call scheduled.', by: user ? user.displayName : 'Sample Staff One' });
            showToast('Verification updated.', { tone: 'ok' });
            loadVerification(seller);
          } }),
          Button({ label: 'Mark verified', variant: 'primary', onClick: async () => {
            await setVerificationStatus(seller.id, { status: 'verified', notes: state.note.trim() || 'Verified by video call and payment-name match.', by: user ? user.displayName : 'Sample Staff One' });
            showToast('Seller verified.', { tone: 'ok' });
            loadVerification(seller);
          } }),
          Button({ label: 'Reject', variant: 'ghost', onClick: async () => {
            await setVerificationStatus(seller.id, { status: 'rejected', notes: state.note.trim() || 'Rejected.', by: user ? user.displayName : 'Sample Staff One' });
            showToast('Verification rejected.', { tone: 'neutral' });
            loadVerification(seller);
          } })
        )
      );
    } catch (err) {
      host.replaceChildren(h('p', { class: 'ops-muted' }, err?.message || 'Could not load verification.'));
    }
  }
  }

  function syncSave() {
    saveBtn.disabled = !(state.choice && state.note.trim());
    if (state.choice && state.note.trim()) errorEl.hidden = true;
  }

  saveBtn.addEventListener('click', () => {
    const seller = state.selected;
    if (!seller) return;
    if (!state.choice || !state.note.trim()) {
      errorEl.hidden = false;
      errorEl.textContent = 'Pick a decision and add a short note.';
      return;
    }
    setReview(seller.id, {
      status: state.choice,
      note: state.note.trim(),
      at: new Date().toISOString(),
      by: user ? user.displayName : 'Sample Staff One',
    });
    showToast(`Sample review saved for @${seller.handle}. Nothing is saved.`, { tone: 'ok' });
    drawer.close();
    renderList();
  });

  function clearFilters() {
    state.filter = 'all';
    state.query = '';
    search.value = '';
    seg.querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.value === 'all')));
    renderList();
  }

  function renderList() {
    const q = state.query.trim().toLowerCase();
    const list = sellers.filter((seller) => {
      const status = statusOf(seller);
      if (state.filter !== 'all' && status !== state.filter) return false;
      if (q && !seller.handle.toLowerCase().includes(q) && !seller.category.toLowerCase().includes(q)) return false;
      return true;
    });
    countEl.textContent = `${list.length} sample ${list.length === 1 ? 'seller' : 'sellers'}`;

    if (!list.length) {
      listHost.replaceChildren(
        EmptyState({
          title: 'No sellers match',
          description: 'Try another review status or clear the search.',
          actionLabel: 'Clear filters',
          onAction: () => clearFilters(),
        })
      );
      return;
    }

    listHost.replaceChildren(
      Table({
        dense: true,
        caption: 'Sample seller review queue',
        columns: [
          {
            key: 'handle',
            label: 'Seller',
            render: (row) => h('a', { class: 'ops-link ops-strong', href: `/seller/${encodeURIComponent(row.handle)}`, 'data-link': '' }, `@${row.handle}`),
          },
          { key: 'category', label: 'Category' },
          { key: 'tier', label: 'Tier', render: (row) => TierBadge({ tier: row.tier }) },
          { key: 'confirmedDeliveries', label: 'Deliveries', align: 'right' },
          { key: 'disputeRate', label: 'Disputes', align: 'right', render: (row) => `${row.disputeRate}%` },
          { key: 'openDisputes', label: 'Open', align: 'right' },
          { key: 'review', label: 'Review status', render: (row) => ReviewStatusBadge({ status: statusOf(row) }) },
          {
            key: 'action',
            label: '',
            align: 'right',
            render: (row) =>
              h('button', { class: 'btn btn--secondary btn--sm ops-row-btn', type: 'button', onClick: () => openSeller(row) }, statusOf(row) === 'open' ? 'Review' : 'Open'),
          },
        ],
        rows: list,
      })
    );
  }

  renderList();

  return h(
    'div',
    { class: 'ops-wrap' },
    h('div', { class: 'ops-toolbar' }, search, h('div', { class: 'ops-toolbar__seg' }, seg), countEl),
    listHost,
    drawer.el
  );
}

/* ============ Moderation ============ */

export function renderAdminModerationPage() {
  const title = 'Moderation';
  if (!canAccess('admin')) return accessDenied(title, 'admin');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const session = useSession();
  const head = () => pageHead({ title, description: 'Flagged community posts. Check the reason and the full post before a decision. Sample records.' });

  async function load() {
    page.replaceChildren(head(), opsSkeleton());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await wait(320);
        throw new Error('Sample error');
      }
      if (forced === 'empty') {
        page.replaceChildren(
          head(),
          EmptyState({
            icon: '✓',
            title: 'No flagged posts',
            description: 'Nothing is waiting in the moderation queue.',
            actionLabel: 'Back to overview',
            onAction: () => go('/admin'),
          })
        );
        return;
      }
      const items = await listFlaggedPosts();
      page.replaceChildren(head(), renderModeration(items, session.user));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderModeration(items, user) {
  const state = { filter: 'all', query: '', selected: null, choice: '', note: '' };
  const listHost = h('div', { class: 'card ops-table-card' });
  const countEl = h('span', { class: 'ops-count' });

  const search = Input({
    id: uid('mod-search'),
    type: 'search',
    placeholder: 'Search post, author or reason',
    label: 'Search flagged posts',
    onInput: (event) => {
      state.query = event.target.value;
      renderList();
    },
  });
  search.classList.add('ops-toolbar__search');

  const seg = SegmentedControl({
    name: 'mod-filter',
    ariaLabel: 'Filter flagged posts',
    options: [
      { value: 'all', label: 'All' },
      { value: 'open', label: 'Open' },
      { value: 'actioned', label: 'Actioned' },
    ],
    value: state.filter,
    onChange: (value) => {
      state.filter = value;
      renderList();
    },
  });

  const drawerBody = h('div', { class: 'mod-review' });
  const errorEl = h('p', { class: 'field__error', role: 'alert', hidden: true });
  const saveBtn = Button({ label: 'Apply decision', disabled: true });
  let drawer;
  drawer = Drawer({
    title: 'Review flagged post',
    description: 'Private pilot.',
    content: drawerBody,
    footer: [Button({ label: 'Cancel', variant: 'secondary', onClick: () => drawer.close() }), saveBtn],
  });

  function openItem(item) {
    state.selected = item;
    const existing = getModeration(item.id);
    state.choice = existing ? existing.action : '';
    state.note = existing ? existing.note : '';
    errorEl.hidden = true;
    syncSave();

    const noteId = uid('mod-note');
    const note = Textarea({
      id: noteId,
      rows: 3,
      placeholder: 'Why this outcome? Goes to the audit log.',
      value: state.note,
      label: 'Reason for the decision',
      onInput: (event) => {
        state.note = event.target.value;
        syncSave();
      },
    });

    const options = [
      { value: 'keep', title: 'Keep post', description: 'The post follows the rules. No change.' },
      { value: 'hide', title: 'Hide post', description: 'Hidden until the author edits it.' },
      { value: 'remove', title: 'Remove post', description: 'Deleted. The author gets a warning.' },
    ];

    drawerBody.replaceChildren(
      h('blockquote', { class: 'mod-quote' }, item.excerpt),
      metaList([
        { label: 'Author', value: item.authorName },
        { label: 'Seller tag', value: `@${item.sellerHandle}` },
        { label: 'Lane', value: item.lane === 'verified' ? 'Verified' : 'Discussion' },
        { label: 'Category', value: item.category },
        { label: 'Flag reason', value: Badge({ label: item.reason, tone: 'warn' }) },
        { label: 'Flags', value: `${item.flags} sample ${item.flags === 1 ? 'flag' : 'flags'}` },
        { label: 'Flagged', value: formatDateTime(item.flaggedAt) },
        ...(existing ? [{ label: 'Current state', value: ModerationBadge({ action: existing.action }) }] : []),
      ]),
      h(
        'fieldset',
        { class: 'ops-fieldset' },
        h('legend', { class: 'field__label' }, 'Decision'),
        ...options.map((opt) =>
          RadioCard({
            id: uid('mod-choice'),
            name: 'mod-outcome',
            value: opt.value,
            title: opt.title,
            description: opt.description,
            checked: state.choice === opt.value,
            onChange: () => {
              state.choice = opt.value;
              syncSave();
            },
          })
        )
      ),
      h('div', { class: 'field' }, h('label', { class: 'field__label', for: noteId }, 'Reason for the decision (shown in the audit log)'), note, errorEl),
      h('p', { class: 'drawer-note' }, 'Sample moderation only. No real user content is shown or changed.')
    );
    drawer.open();
  }

  function syncSave() {
    saveBtn.disabled = !(state.choice && state.note.trim());
    if (state.choice && state.note.trim()) errorEl.hidden = true;
  }

  saveBtn.addEventListener('click', () => {
    const item = state.selected;
    if (!item) return;
    if (!state.choice || !state.note.trim()) {
      errorEl.hidden = false;
      errorEl.textContent = 'Pick a decision and add a short reason.';
      return;
    }
    setModeration(item.id, {
      action: state.choice,
      note: state.note.trim(),
      at: new Date().toISOString(),
      by: user ? user.displayName : 'Sample Staff One',
    });
    showToast('Sample moderation decision saved. Nothing is saved.', { tone: 'ok' });
    drawer.close();
    renderList();
  });

  function clearFilters() {
    state.filter = 'all';
    state.query = '';
    search.value = '';
    seg.querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.value === 'all')));
    renderList();
  }

  function renderList() {
    const q = state.query.trim().toLowerCase();
    const list = items.filter((item) => {
      const mod = getModeration(item.id);
      if (state.filter === 'open' && mod) return false;
      if (state.filter === 'actioned' && !mod) return false;
      if (q && ![item.excerpt, item.authorName, item.reason, item.sellerHandle].some((v) => String(v).toLowerCase().includes(q))) return false;
      return true;
    });
    countEl.textContent = `${list.length} flagged ${list.length === 1 ? 'post' : 'posts'}`;

    if (!list.length) {
      listHost.replaceChildren(
        EmptyState({
          title: 'No flagged posts match',
          description: 'Try another status or clear the search.',
          actionLabel: 'Clear filters',
          onAction: () => clearFilters(),
        })
      );
      return;
    }

    listHost.replaceChildren(
      Table({
        dense: true,
        caption: 'Sample flagged posts',
        columns: [
          { key: 'excerpt', label: 'Post', render: (row) => h('span', { class: 'mod-excerpt' }, row.excerpt) },
          { key: 'authorName', label: 'Author' },
          { key: 'sellerHandle', label: 'Seller tag', render: (row) => `@${row.sellerHandle}` },
          { key: 'reason', label: 'Reason', render: (row) => Badge({ label: row.reason, tone: 'warn' }) },
          { key: 'flags', label: 'Flags', align: 'right' },
          { key: 'flaggedAt', label: 'Flagged', render: (row) => timeAgo(row.flaggedAt) + ' ago' },
          {
            key: 'state',
            label: 'State',
            render: (row) => {
              const mod = getModeration(row.id);
              return mod ? ModerationBadge({ action: mod.action }) : Badge({ label: 'Open', tone: 'neutral', dot: true });
            },
          },
          {
            key: 'action',
            label: '',
            align: 'right',
            render: (row) =>
              h('button', { class: 'btn btn--secondary btn--sm ops-row-btn', type: 'button', onClick: () => openItem(row) }, getModeration(row.id) ? 'Open' : 'Review'),
          },
        ],
        rows: list,
      })
    );
  }

  renderList();

  return h(
    'div',
    { class: 'ops-wrap' },
    h('div', { class: 'ops-toolbar' }, search, h('div', { class: 'ops-toolbar__seg' }, seg), countEl),
    listHost,
    drawer.el
  );
}

/* ============ Audit log ============ */

export function renderAdminAuditPage() {
  const title = 'Audit log';
  if (!canAccess('admin')) return accessDenied(title, 'admin');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const head = () => pageHead({ title, description: 'Every staff decision with its reason. Sample records: local decisions from this session appear on top.' });

  async function load() {
    page.replaceChildren(head(), opsSkeleton());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await wait(320);
        throw new Error('Sample error');
      }
      if (forced === 'empty') {
        page.replaceChildren(
          head(),
          EmptyState({
            icon: '◎',
            title: 'No decisions logged yet',
            description: 'Staff decisions and seller replies appear here with their reason.',
            actionLabel: 'Back to overview',
            onAction: () => go('/admin'),
          })
        );
        return;
      }
      const audit = await listAudit();
      page.replaceChildren(head(), renderAuditLog(audit));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderAuditLog(audit) {
  const entries = [...getLocalAudit(), ...audit].sort((a, b) => b.at.localeCompare(a.at));
  const state = { group: 'all', query: '' };

  const listHost = h('div', { class: 'card ops-table-card' });
  const countEl = h('span', { class: 'ops-count' });

  const search = Input({
    id: uid('audit-search'),
    type: 'search',
    placeholder: 'Search staff, target or reason',
    label: 'Search the audit log',
    onInput: (event) => {
      state.query = event.target.value;
      renderList();
    },
  });
  search.classList.add('ops-toolbar__search');

  const groupSelect = Select({
    id: uid('audit-group'),
    label: 'Filter by action group',
    options: [
      { value: 'all', label: 'All actions' },
      { value: 'reports', label: 'Report decisions' },
      { value: 'sellers', label: 'Seller reviews' },
      { value: 'moderation', label: 'Moderation' },
    ],
    value: 'all',
    onChange: (event) => {
      state.group = event.target.value;
      renderList();
    },
  });
  groupSelect.classList.add('ops-toolbar__select');

  function clearFilters() {
    state.group = 'all';
    state.query = '';
    search.value = '';
    groupSelect.value = 'all';
    renderList();
  }

  function renderList() {
    const q = state.query.trim().toLowerCase();
    const list = entries.filter((entry) => {
      if (state.group !== 'all' && !AUDIT_GROUPS[state.group].includes(entry.action)) return false;
      if (q) {
        const label = AUDIT_ACTION_LABELS[entry.action] || entry.action;
        if (![entry.actor, entry.target, entry.reason, label].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      }
      return true;
    });
    countEl.textContent = `${list.length} sample ${list.length === 1 ? 'entry' : 'entries'}`;

    if (!list.length) {
      listHost.replaceChildren(
        EmptyState({
          title: 'No log entries match',
          description: 'Try another action group or clear the search.',
          actionLabel: 'Clear filters',
          onAction: () => clearFilters(),
        })
      );
      return;
    }

    listHost.replaceChildren(
      Table({
        dense: true,
        caption: 'Sample staff decision log',
        columns: [
          { key: 'at', label: 'When', render: (row) => formatDateTime(row.at) },
          { key: 'actor', label: 'Staff' },
          {
            key: 'action',
            label: 'Action',
            render: (row) =>
              h(
                'span',
                { class: 'audit-action' },
                Badge({ label: AUDIT_ACTION_LABELS[row.action] || row.action, tone: auditTone(row.action) }),
                row.local ? h('span', { class: 'local-chip' }, 'Local') : null
              ),
          },
          {
            key: 'target',
            label: 'Target',
            render: (row) =>
              row.target.startsWith('r-') && AUDIT_GROUPS.reports.includes(row.action)
                ? h('a', { class: 'ops-link ops-code', href: reportHref(row.target), 'data-link': '' }, row.target)
                : h('span', { class: 'ops-code' }, row.target),
          },
          { key: 'reason', label: 'Reason', render: (row) => h('span', { class: 'audit-reason' }, row.reason) },
        ],
        rows: list,
      })
    );
  }

  renderList();

  return h('div', { class: 'ops-wrap' }, h('div', { class: 'ops-toolbar' }, search, groupSelect, countEl), listHost);
}
