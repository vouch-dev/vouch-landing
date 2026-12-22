// Buyer account pages: overview, confirmations, reports and settings.
// Mock data only. Confirmations and settings changes stay on the page or in memory.

import { h, uid } from '../components/ui/dom.js';
import { Card } from '../components/ui/Card.js';
import { StatCard } from '../components/ui/StatCard.js';
import { Table } from '../components/ui/Table.js';
import { Badge } from '../components/ui/Badge.js';
import { Button } from '../components/ui/Button.js';
import { Banner } from '../components/ui/Banner.js';
import { Input } from '../components/ui/Input.js';
import { Textarea } from '../components/ui/Textarea.js';
import { Checkbox } from '../components/ui/Checkbox.js';
import { RadioCard } from '../components/ui/RadioCard.js';
import { SegmentedControl } from '../components/ui/SegmentedControl.js';
import { Drawer } from '../components/ui/Drawer.js';
import { Modal } from '../components/ui/Modal.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Avatar } from '../components/ui/Avatar.js';
import { Timeline } from '../components/ui/Timeline.js';
import { showToast } from '../components/ui/Toast.js';
import { listConfirmations, listReports, listSellers, exportUserData, requestAccountDeletion } from '../lib/api.js';
import { useSession, canAccess, signOut } from '../lib/auth.js';
import { formatRs, formatDate, formatDateTime, maskPhone } from '../lib/format.js';
import { getDecision, getLocalReplies } from '../lib/opsStore.js';
import { buildReportTimeline, effectiveStatus } from '../lib/reportTimeline.js';
import { getForcedState, errorState } from './stub.js';
import { pageHead, go, accessDenied, opsSkeleton, withRail, metaList } from './pagekit.js';
import { ConfirmStatusBadge, ReportStatusBadge } from '../components/domain/StatusBadge.js';
import { Countdown } from '../components/domain/Countdown.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sellerHandle = (sellers, id) => {
  const s = sellers.find((x) => x.id === id);
  return s ? `@${s.handle}` : 'Sample seller';
};
const sellerLink = (sellers, id) => {
  const s = sellers.find((x) => x.id === id);
  if (!s) return 'Sample seller';
  return h('a', { class: 'ops-link', href: `/seller/${encodeURIComponent(s.handle)}`, 'data-link': '' }, `@${s.handle}`);
};

/* ============ Overview ============ */

export function renderAccountOverviewPage() {
  const title = 'Account overview';
  if (!canAccess('buyer')) return accessDenied(title, 'buyer');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const session = useSession();
  const head = () =>
    pageHead({ title, description: 'Your delivery confirmations, reports and profile in one place. Sample records.' });

  async function load() {
    page.replaceChildren(
      head(),
      opsSkeleton()
    );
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
            title: 'No account activity yet',
            description: 'Sample confirmations and reports appear here after your first delivery or report.',
            actionLabel: 'Open lookup',
            onAction: () => go('/lookup'),
          })
        );
        return;
      }
      const [confirmations, reports, sellers] = await Promise.all([listConfirmations(), listReports(), listSellers()]);
      page.replaceChildren(head(), renderOverview({ confirmations, reports, sellers, user: session.user }));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderOverview({ confirmations, reports, sellers, user }) {
  const pending = confirmations.filter((c) => c.status === 'pending');
  const confirmed = confirmations.filter((c) => c.status === 'confirmed');
  const statusOf = (r) => effectiveStatus(r, getDecision(r.id));
  const open = reports.filter((r) => !['resolved', 'dismissed', 'confirmed'].includes(statusOf(r)));
  const closed = reports.filter((r) => ['resolved', 'dismissed', 'confirmed'].includes(statusOf(r)));

  const banner = pending.length
    ? Banner({
        message: `${pending.length} ${pending.length === 1 ? 'delivery is' : 'deliveries are'} waiting for your confirmation.`,
        tone: 'info',
        actionLabel: 'Open confirmations',
        onAction: () => go('/account/confirmations'),
      })
    : null;

  const pendingTable = Table({
    dense: true,
    caption: 'Deliveries waiting for your confirmation',
    columns: [
      { key: 'orderRef', label: 'Order' },
      { key: 'sellerId', label: 'Seller', render: (row) => sellerLink(sellers, row.sellerId) },
      { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatRs(row.amount) },
      { key: 'status', label: 'Status', render: (row) => ConfirmStatusBadge({ status: row.status }) },
      {
        key: 'action',
        label: '',
        align: 'right',
        render: () => h('a', { class: 'btn btn--secondary btn--sm ops-row-btn', href: '/account/confirmations', 'data-link': '' }, 'Review'),
      },
    ],
    rows: pending.slice(0, 3),
    emptyText: 'Nothing is waiting for confirmation.',
  });

  const reportsTable = Table({
    dense: true,
    caption: 'Your latest reports',
    columns: [
      { key: 'id', label: 'Report' },
      { key: 'sellerId', label: 'Seller', render: (row) => sellerLink(sellers, row.sellerId) },
      { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatRs(row.amount) },
      { key: 'status', label: 'Status', render: (row) => ReportStatusBadge({ status: statusOf(row) }) },
      { key: 'createdAt', label: 'Filed', render: (row) => formatDate(row.createdAt) },
    ],
    rows: [...reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4),
    emptyText: 'You have no sample reports.',
  });

  const main = [
    banner,
    h(
      'div',
      { class: 'stat-grid' },
      StatCard({ label: 'Waiting for you', value: String(pending.length), hint: 'Confirmations pending', tone: pending.length ? 'neutral' : 'ok' }),
      StatCard({ label: 'Confirmed deliveries', value: String(confirmed.length), hint: 'Counted on the seller record', tone: 'ok' }),
      StatCard({ label: 'Open reports', value: String(open.length), hint: 'With the seller or staff', tone: open.length ? 'danger' : 'neutral' }),
      StatCard({ label: 'Closed reports', value: String(closed.length), hint: 'Resolved or dismissed' })
    ),
    Card({
      title: 'Waiting for your confirmation',
      description: 'Confirm a delivery only after the parcel arrives and matches the listing.',
      action: h('a', { class: 'ops-link ops-link--sm', href: '/account/confirmations', 'data-link': '' }, 'View all'),
      children: pendingTable,
    }),
    Card({
      title: 'Your recent reports',
      description: 'Every report starts with a 72-hour reply window for the seller.',
      action: h('a', { class: 'ops-link ops-link--sm', href: '/account/reports', 'data-link': '' }, 'View all'),
      children: reportsTable,
    }),
  ];

  const rail = [
    Card({
      title: 'Your buyer record',
      children: [
        h(
          'div',
          { class: 'record-head' },
          Avatar({ name: user ? user.displayName : 'Buyer', size: 'md' }),
          h('div', {}, h('strong', { class: 'record-head__name' }, user ? user.displayName : 'Sample Buyer'), h('span', { class: 'record-head__meta' }, user ? user.email : 'buyer.one@example.test'))
        ),
        metaList([
          { label: 'Role', value: 'Buyer' },
          { label: 'Phone', value: maskPhone('9800000042') },
          { label: 'Sample member since', value: 'Nov 2025' },
        ]),
      ],
    }),
    Card({
      title: 'How confirmations work',
      children: [
        h(
          'ul',
          { class: 'ops-list' },
          h('li', {}, 'Only confirmed deliveries count on a seller’s record.'),
          h('li', {}, 'If a parcel has a problem, do not confirm it. Open a report instead.'),
          h('li', {}, 'The seller gets 72 hours to reply before staff review a report.'),
          h('li', {}, 'Sample preview: nothing is saved.')
        ),
        h(
          'div',
          { class: 'rail-actions' },
          h('a', { class: 'btn btn--secondary btn--sm', href: '/account/settings', 'data-link': '' }, 'Account settings')
        ),
      ],
    }),
  ];

  return h('div', { class: 'ops-wrap' }, withRail(main, rail));
}

/* ============ Confirmations ============ */

export function renderConfirmationsPage() {
  const title = 'Confirmations';
  if (!canAccess('buyer')) return accessDenied(title, 'buyer');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const head = () =>
    pageHead({
      title,
      description: 'Orders waiting for your confirmation. Confirm only after the parcel arrives. Sample records.',
    });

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
            title: 'No confirmations yet',
            description: 'When a seller adds an order for you, it appears here to confirm. Sample records only.',
            actionLabel: 'Open lookup',
            onAction: () => go('/lookup'),
          })
        );
        return;
      }
      const [confirmations, sellers] = await Promise.all([listConfirmations(), listSellers()]);
      page.replaceChildren(head(), renderConfirmations(confirmations, sellers));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderConfirmations(confirmations, sellers) {
  const rows = confirmations.map((c) => ({ ...c }));
  const state = { filter: 'all', query: '', selected: null, choice: '', note: '', readOnly: false };

  const listHost = h('div', { class: 'card ops-table-card' });
  const countEl = h('span', { class: 'ops-count' });

  const search = Input({
    id: uid('confirm-search'),
    type: 'search',
    placeholder: 'Search order ref or tracking',
    label: 'Search confirmations',
    onInput: (event) => {
      state.query = event.target.value;
      renderList();
    },
  });
  search.classList.add('ops-toolbar__search');

  const segHost = h('div', { class: 'ops-toolbar__seg' });
  const seg = SegmentedControl({
    name: 'confirm-filter',
    ariaLabel: 'Filter confirmations',
    options: [
      { value: 'all', label: 'All' },
      { value: 'pending', label: 'Pending' },
      { value: 'confirmed', label: 'Confirmed' },
      { value: 'issue', label: 'Issue' },
    ],
    value: state.filter,
    onChange: (value) => {
      state.filter = value;
      renderList();
    },
  });
  segHost.append(seg);

  /* Side panel */
  const drawerBody = h('div', { class: 'confirm-drawer' });
  let submitBtn;
  let drawer;
  drawer = Drawer({
    title: 'Confirm delivery',
    description: 'Tell us what happened with this order. Sample only: nothing is saved.',
    content: drawerBody,
    footer: [
      Button({ label: 'Cancel', variant: 'secondary', onClick: () => drawer.close() }),
      (submitBtn = Button({ label: 'Submit confirmation', onClick: () => submitConfirmation() })),
    ],
  });
  submitBtn.disabled = true;

  function openRow(row) {
    state.selected = row;
    state.choice = '';
    state.note = '';
    state.readOnly = row.status !== 'pending';
    drawerBody.replaceChildren();

    drawerBody.append(
      metaList([
        { label: 'Order ref', value: row.orderRef },
        { label: 'Seller', value: sellerLink(sellers, row.sellerId) },
        { label: 'Amount', value: formatRs(row.amount) },
        { label: 'Tracking', value: h('code', { class: 'ops-code' }, row.trackingRef) },
        { label: 'Added', value: formatDate(row.createdAt) },
        { label: 'Status', value: ConfirmStatusBadge({ status: row.status }) },
      ])
    );

    if (state.readOnly) {
      drawerBody.append(
        h(
          'p',
          { class: 'drawer-note' },
          row.status === 'confirmed'
            ? 'You already confirmed this delivery. It counts as a verified delivery for this seller.'
            : 'You reported a problem with this order. The seller and staff can see it.'
        )
      );
      submitBtn.hidden = true;
      return;
    }

    submitBtn.hidden = false;
    submitBtn.disabled = true;
    submitBtn.querySelector('.btn__label').textContent = 'Submit confirmation';

    const options = [
      { value: 'as_described', title: 'Received as described', description: 'The parcel arrived and matches the listing.' },
      { value: 'not_received', title: 'Not received', description: 'The parcel never arrived.' },
      { value: 'problem', title: 'Received with a problem', description: 'The parcel arrived damaged or different.' },
    ];
    drawerBody.append(
      h(
        'fieldset',
        { class: 'ops-fieldset' },
        h('legend', { class: 'field__label' }, 'What happened?'),
        ...options.map((opt) =>
          RadioCard({
            id: uid('confirm-choice'),
            name: 'confirm-choice',
            value: opt.value,
            title: opt.title,
            description: opt.description,
            onChange: () => {
              state.choice = opt.value;
              submitBtn.disabled = false;
            },
          })
        )
      ),
      h(
        'div',
        { class: 'field' },
        h('label', { class: 'field__label', for: 'confirm-note' }, 'Note (optional)'),
        Textarea({
          id: 'confirm-note',
          rows: 3,
          placeholder: 'Add a short sample note.',
          label: 'Note',
          onInput: (event) => {
            state.note = event.target.value;
          },
        })
      )
    );
  }

  function submitConfirmation() {
    const row = state.selected;
    if (!row || !state.choice) return;
    row.status = state.choice === 'as_described' ? 'confirmed' : 'issue';
    showToast(`Sample confirmation saved for ${row.orderRef}. Nothing is saved.`, { tone: 'ok' });
    drawer.close();
    renderList();
  }

  function clearFilters() {
    state.filter = 'all';
    state.query = '';
    search.value = '';
    seg.querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.value === 'all')));
    renderList();
  }

  function renderList() {
    const q = state.query.trim().toLowerCase();
    const list = rows.filter((row) => {
      if (state.filter !== 'all' && row.status !== state.filter) return false;
      if (q && !row.orderRef.toLowerCase().includes(q) && !row.trackingRef.toLowerCase().includes(q)) return false;
      return true;
    });
    countEl.textContent = `${list.length} sample ${list.length === 1 ? 'confirmation' : 'confirmations'}`;
    if (!list.length) {
      const filtered = state.filter !== 'all' || q.length > 0;
      listHost.replaceChildren(
        EmptyState({
          title: 'No confirmations match',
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
        caption: 'Sample delivery confirmations',
        columns: [
          { key: 'orderRef', label: 'Order ref' },
          { key: 'sellerId', label: 'Seller', render: (row) => sellerLink(sellers, row.sellerId) },
          { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatRs(row.amount) },
          { key: 'trackingRef', label: 'Tracking', render: (row) => h('code', { class: 'ops-code' }, row.trackingRef) },
          { key: 'createdAt', label: 'Added', render: (row) => formatDate(row.createdAt) },
          { key: 'status', label: 'Status', render: (row) => ConfirmStatusBadge({ status: row.status }) },
          {
            key: 'action',
            label: '',
            align: 'right',
            render: (row) =>
              h(
                'button',
                { class: 'btn btn--secondary btn--sm ops-row-btn', type: 'button', onClick: () => openRow(row) },
                row.status === 'pending' ? 'Review' : 'View'
              ),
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
    h(
      'div',
      { class: 'ops-toolbar' },
      search,
      segHost,
      countEl
    ),
    listHost,
    drawer.el
  );
}

/* ============ My reports ============ */

export function renderReportsPage() {
  const title = 'My reports';
  if (!canAccess('buyer')) return accessDenied(title, 'buyer');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const head = () =>
    pageHead({
      title,
      description: 'Reports you filed and their status. Every report starts with a 72-hour reply window for the seller.',
      actions: Button({ label: 'Report a seller', variant: 'secondary', onClick: () => go('/lookup') }),
    });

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
            title: 'No reports yet',
            description: 'If an order has a problem, file a report from the seller profile. The seller gets 72 hours to reply.',
            actionLabel: 'Open lookup',
            onAction: () => go('/lookup'),
          })
        );
        return;
      }
      const [reports, sellers] = await Promise.all([listReports(), listSellers()]);
      page.replaceChildren(head(), renderReports(reports, sellers));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderReports(reports, sellers) {
  const sorted = [...reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!sorted.length) {
    return EmptyState({
      title: 'No reports yet',
      description: 'Reports you file appear here with their status.',
      actionLabel: 'Open lookup',
      onAction: () => go('/lookup'),
    });
  }
  const cards = sorted.map((report) => {
    const localDecision = getDecision(report.id);
    const decision = localDecision || report.decision || null;
    const status = effectiveStatus(report, decision);
    const replies = getLocalReplies(report.id);
    const sellerReply = report.sellerReply || (replies[0] ? { body: replies[0].body, at: replies[0].at } : null);
    const timeline = buildReportTimeline(report, { decision, replies: replies.length });
    const waiting = status === 'awaiting_reply' && !sellerReply && report.replyDueAt;

    return h(
      'article',
      { class: `report-card report-card--${status}`, 'data-report-id': report.id },
      h(
        'div',
        { class: 'report-card__head' },
        h(
          'div',
          { class: 'report-card__title-wrap' },
          h('h2', { class: 'report-card__title' }, `Report ${report.id}`),
          h('span', { class: 'report-card__seller' }, 'against ', sellerLink(sellers, report.sellerId))
        ),
        h('div', { class: 'report-card__chips' }, ReportStatusBadge({ status }))
      ),
      h(
        'p',
        { class: 'report-card__meta' },
        `Order ${report.orderRef} · ${report.category} · ${formatRs(report.amount)} · filed ${formatDateTime(report.createdAt)}`
      ),
      h('p', { class: 'report-card__summary' }, report.summary),
      waiting
        ? h(
            'div',
            { class: 'report-window' },
            h('span', { class: 'report-window__label' }, 'Seller reply window'),
            Countdown({ dueAt: report.replyDueAt })
          )
        : null,
      sellerReply
        ? h(
            'div',
            { class: 'seller-reply' },
            h(
              'div',
              { class: 'seller-reply__head' },
              h('span', { class: 'seller-reply__chip' }, 'Seller reply'),
              h('span', { class: 'seller-reply__time' }, formatDateTime(sellerReply.at))
            ),
            h('p', { class: 'seller-reply__body report-card__reply-body' }, sellerReply.body)
          )
        : null,
      decision && decision.note
        ? h(
            'div',
            { class: 'decision-note' },
            h('span', { class: 'decision-note__label' }, 'Decision'),
            h('p', { class: 'decision-note__text' }, decision.note),
            h('span', { class: 'decision-note__meta' }, `${decision.by} · ${formatDateTime(decision.at)}${localDecision ? ' · local state only' : ''}`)
          )
        : null,
      h(
        'details',
        { class: 'report-card__details' },
        h('summary', { class: 'report-card__summary-btn' }, 'Status timeline'),
        h('div', { class: 'report-card__timeline' }, Timeline({ items: timeline }))
      ),
      h(
        'div',
        { class: 'report-card__foot' },
        h('a', { class: 'btn btn--secondary btn--sm', href: `/seller/${encodeURIComponent((sellers.find((s) => s.id === report.sellerId) || { handle: 'loomandlane' }).handle)}`, 'data-link': '' }, 'View seller profile'),
        h('span', { class: 'ops-muted' }, `Buyer shown as ${report.buyerMasked}`)
      )
    );
  });

  return h('div', { class: 'report-list' }, ...cards);
}

/* ============ Settings ============ */

export function renderSettingsPage() {
  const title = 'Settings';
  if (!canAccess('buyer')) return accessDenied(title, 'buyer');
  const session = useSession();
  const user = session.user || { displayName: 'Sample Buyer', email: 'buyer.one@example.test' };
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const head = () => pageHead({ title, description: 'Profile, notifications, data and account deletion. Sample screen only.' });

  if (forced === 'loading') {
    page.append(head(), opsSkeleton());
    return page;
  }
  if (forced === 'error') {
    page.append(head(), errorState(() => go('/account/settings')));
    return page;
  }

  const nameInput = Input({ id: uid('settings-name'), value: user.displayName, label: 'Display name' });
  const emailInput = Input({ id: uid('settings-email'), type: 'email', value: user.email, readOnly: true, label: 'Email' });
  const phoneInput = Input({ id: uid('settings-phone'), value: maskPhone('9800000042'), readOnly: true, label: 'Phone' });

  const profileCard = Card({
    title: 'Profile',
    description: 'Buyers and sellers see your display name on posts and reports. Sample only.',
    children: [
      h(
        'div',
        { class: 'form-grid' },
        h('div', { class: 'field' }, h('label', { class: 'field__label', for: nameInput.id }, 'Display name'), nameInput),
        h('div', { class: 'field' }, h('label', { class: 'field__label', for: emailInput.id }, 'Email'), emailInput, h('p', { class: 'field__hint' }, 'Write to [PRIVACY EMAIL] to change it.')),
        h('div', { class: 'field' }, h('label', { class: 'field__label', for: phoneInput.id }, 'Phone'), phoneInput, h('p', { class: 'field__hint' }, 'Masked for privacy. Vouch never shows your full number.'))
      ),
      h(
        'div',
        { class: 'ops-actions' },
        Button({
          label: 'Save profile',
          onClick: () => showToast('Sample profile saved to local state. Nothing is stored.', { tone: 'ok' }),
        })
      ),
    ],
  });

  const notificationCard = Card({
    title: 'Notifications',
    description: 'Sample settings. No email is sent.',
    children: h(
      'div',
      { class: 'ops-stack' },
      Checkbox({ id: uid('notif-reply'), label: 'Email me when a seller replies to my report', checked: true }),
      Checkbox({ id: uid('notif-status'), label: 'Email me when a report changes status', checked: true }),
      Checkbox({ id: uid('notif-product'), label: 'Product updates (sample)', checked: false })
    ),
  });

  const modal = Modal({
    title: 'Delete account (sample)',
    description: 'This preview does not delete anything. In the real app, deleting an account removes your profile and keeps only records needed for open disputes.',
    actions: [
      Button({ label: 'Cancel', variant: 'secondary', onClick: () => modal.close() }),
      Button({
        label: 'Delete account',
        variant: 'danger',
        onClick: async () => {
          try {
            await requestAccountDeletion(user.id || 'u-buyer-one');
            modal.close();
            showToast('Deletion requested. Signing out.', { tone: 'ok' });
            await signOut();
            go('/');
          } catch (err) {
            showToast(err?.message || 'Could not request deletion.', { tone: 'danger' });
          }
        },
      }),
    ],
  });

  const dataCard = Card({
    title: 'Your data',
    description: 'Export a sample copy of your account data, or delete your account.',
    children: [
      h(
        'div',
        { class: 'ops-actions' },
        Button({
          label: 'Export my data',
          variant: 'secondary',
          onClick: async () => {
            try {
              const data = await exportUserData(user.id || 'u-buyer-one');
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'vouch-data.json';
              a.click();
              URL.revokeObjectURL(url);
              showToast('Data export downloaded.', { tone: 'ok' });
            } catch (err) {
              showToast(err?.message || 'Export failed.', { tone: 'danger' });
            }
          },
        }),
        Button({ label: 'Delete account', variant: 'danger', onClick: () => modal.open() })
      ),
    ],
  });

  const privacyCard = Card({
    title: 'Privacy',
    children: h(
      'p',
      { class: 'ops-text' },
      'Vouch masks phone numbers and UPI IDs. Full ID numbers are never stored. To ask for your data or a correction, contact the sample support address in the real app.'
    ),
  });

  const content = h('div', { class: 'ops-wrap' }, withRail([profileCard, notificationCard], [dataCard, privacyCard]));
  page.replaceChildren(head(), content, modal.el);
  return page;
}
