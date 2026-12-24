// Seller dashboard pages: overview, onboarding checklist, orders with add-order drawer,
// disputes with reply drawer and 72-hour countdown, and public profile/badge preview.
// Mock data only. New orders, replies and checklist ticks stay in local memory.

import { h, uid } from '../components/ui/dom.js';
import { Card } from '../components/ui/Card.js';
import { StatCard } from '../components/ui/StatCard.js';
import { Table } from '../components/ui/Table.js';
import { Badge } from '../components/ui/Badge.js';
import { Button } from '../components/ui/Button.js';
import { Banner } from '../components/ui/Banner.js';
import { ProgressBar } from '../components/ui/ProgressBar.js';
import { SegmentedControl } from '../components/ui/SegmentedControl.js';
import { Input } from '../components/ui/Input.js';
import { Timeline } from '../components/ui/Timeline.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Avatar } from '../components/ui/Avatar.js';
import { TierBadge } from '../components/ui/TierBadge.js';
import { showToast } from '../components/ui/Toast.js';
import { TierProgress } from '../components/domain/TierProgress.js';
import { TrustStats } from '../components/domain/TrustStats.js';
import { Countdown } from '../components/domain/Countdown.js';
import { OrderDrawer } from '../components/domain/OrderDrawer.js';
import { ReplyDrawer } from '../components/domain/ReplyDrawer.js';
import { OrderStatusBadge, ReportStatusBadge } from '../components/domain/StatusBadge.js';
import {
  getSeller,
  getSellerByOwner,
  listOrders,
  listReports,
  listOnboardingSteps,
  updateSellerProfile,
  listPaymentIdentifiers,
  addPaymentIdentifier,
  removePaymentIdentifier,
  getVerification,
  scheduleVerification,
} from '../lib/api.js';
import { useSession, canAccess } from '../lib/auth.js';
import { formatRs, formatDate, formatDateTime, TIER_LABELS } from '../lib/format.js';
import { tierProgress, TIER_MEANINGS } from '../lib/tiers.js';
import {
  getExtraOrders,
  addLocalOrder,
  getLocalReplies,
  addLocalReply,
  getDecision,
  getOnboardingDone,
  setOnboardingDone,
  newOpsId,
} from '../lib/opsStore.js';
import { buildReportTimeline, effectiveStatus } from '../lib/reportTimeline.js';
import { getForcedState, errorState } from './stub.js';
import { pageHead, go, accessDenied, opsSkeleton, withRail, metaList } from './pagekit.js';

const SELLER_ID = 's-loomandlane';
const SELLER_HANDLE = 'loomandlane';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Steps with local ticks applied. */
function stepsWithLocal(steps) {
  return steps.map((step) => {
    const local = getOnboardingDone(step.id);
    return { ...step, done: local === undefined ? step.done : local };
  });
}

/** Reports with local replies and decisions applied. */
function disputesWithLocal(reports) {
  return reports
    .map((report) => {
      const localReplies = getLocalReplies(report.id);
      const localDecision = getDecision(report.id);
      const decision = localDecision || report.decision || null;
      const status = effectiveStatus(report, localDecision);
      return { ...report, localReplies, localDecision, decision, effectiveStatus: status };
    })
    .sort((a, b) => {
      const openA = ['resolved', 'dismissed', 'confirmed'].includes(a.effectiveStatus) ? 1 : 0;
      const openB = ['resolved', 'dismissed', 'confirmed'].includes(b.effectiveStatus) ? 1 : 0;
      if (openA !== openB) return openA - openB;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

/* ============ Overview ============ */

export function renderDashboardOverviewPage() {
  const title = 'Seller overview';
  if (!canAccess('seller')) return accessDenied(title, 'seller');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const session = useSession();
  const head = (actions) =>
    pageHead({
      title,
      description: 'Tier, deliveries, onboarding checklist and recent orders. Sample seller records.',
      actions,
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
            title: 'Nothing to show yet',
            description: 'Add your first sample order so buyers can confirm delivery and your record starts to grow.',
            actionLabel: 'Open lookup',
            onAction: () => go('/lookup'),
          })
        );
        return;
      }
      const [seller, orders, disputes, steps] = await Promise.all([
        getSeller(SELLER_HANDLE),
        listOrders(SELLER_ID),
        listReports(SELLER_ID),
        listOnboardingSteps(),
      ]);
      page.replaceChildren(renderOverview({ seller, orders, disputes, steps, user: session.user, head }));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderOverview({ seller, orders, disputes, steps, user, head }) {
  const root = h('div', { class: 'ops-wrap' });
  const drawer = OrderDrawer({
    sellerId: SELLER_ID,
    onAdd: (order) => {
      addLocalOrder(order);
      showToast('Sample order added to local state. Nothing is saved.', { tone: 'ok' });
      paint();
    },
  });

  function build() {
    const allOrders = [...getExtraOrders(SELLER_ID), ...orders];
    const allSteps = stepsWithLocal(steps);
    const doneCount = allSteps.filter((s) => s.done).length;
    const pendingSteps = allSteps.filter((s) => !s.done);
    const allDisputes = disputesWithLocal(disputes);
    const needsReply = allDisputes.filter(
      (d) => d.effectiveStatus === 'awaiting_reply' && !d.sellerReply && d.localReplies.length === 0
    );
    const openDisputes = allDisputes.filter((d) => !['resolved', 'dismissed', 'confirmed'].includes(d.effectiveStatus));
    const nextTier = tierProgress(seller);

    const banner = needsReply.length
      ? Banner({
          tone: 'warn',
          message:
            needsReply.length === 1
              ? h('span', {}, '1 dispute needs a reply. ', Countdown({ dueAt: needsReply[0].replyDueAt, className: 'countdown--inline' }), ' before it goes to staff review.')
              : h('span', {}, `${needsReply.length} disputes need a reply before the window closes.`),
          actionLabel: 'Open disputes',
          onAction: () => go('/dashboard/disputes'),
        })
      : null;

    const stats = h(
      'div',
      { class: 'stat-grid ops-stats' },
      StatCard({ label: 'Tier', value: TIER_LABELS[seller.tier], hint: nextTier.next ? nextTier.label : nextTier.label, tone: 'neutral' }),
      StatCard({ label: 'Confirmed deliveries', value: String(seller.confirmedDeliveries), hint: 'On the public record' }),
      StatCard({
        label: 'Open disputes',
        value: String(openDisputes.length),
        hint: openDisputes.length ? 'Reply before the window closes' : 'All clear',
        tone: openDisputes.length ? 'danger' : 'ok',
      }),
      StatCard({ label: 'Onboarding', value: `${doneCount}/${allSteps.length}`, hint: 'Steps done' })
    );

    const pendingOnboarding = pendingSteps.length
      ? h(
          'ul',
          { class: 'ops-checklist' },
          ...pendingSteps.slice(0, 3).map((step) =>
            h(
              'li',
              { class: 'ops-checklist__item' },
              h('span', { class: 'ops-checklist__circle', 'aria-hidden': 'true' }),
              h(
                'div',
                { class: 'ops-checklist__text' },
                h('span', { class: 'ops-checklist__title' }, step.title),
                step.required ? null : h('span', { class: 'ops-muted' }, ' Optional')
              )
            )
          )
        )
      : h('p', { class: 'ops-text' }, 'All sample steps are done. Nice work.');

    const main = [
      Card({
        title: 'Onboarding checklist',
        description: 'Steps to finish before your record goes live.',
        action: h('a', { class: 'ops-link ops-link--sm', href: '/dashboard/onboarding', 'data-link': '' }, 'Open checklist'),
        children: [
          ProgressBar({ value: doneCount, max: allSteps.length, label: `${doneCount} of ${allSteps.length} steps done`, showValue: true }),
          pendingOnboarding,
        ],
      }),
      Card({
        title: 'Recent orders',
        description: 'Buyers confirm delivery from their account. Sample orders only.',
        action: h('a', { class: 'ops-link ops-link--sm', href: '/dashboard/orders', 'data-link': '' }, 'View all orders'),
        children: Table({
          dense: true,
          caption: 'Recent sample orders',
          columns: [
            { key: 'orderRef', label: 'Order ref', render: (row) => h('span', { class: 'ops-strong' }, row.orderRef, row.local ? h('span', { class: 'local-chip' }, 'New') : null) },
            { key: 'buyerMasked', label: 'Buyer' },
            { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatRs(row.amount) },
            { key: 'trackingRef', label: 'Tracking', render: (row) => h('code', { class: 'ops-code' }, row.trackingRef) },
            { key: 'status', label: 'Status', render: (row) => OrderStatusBadge({ status: row.status }) },
          ],
          rows: allOrders.slice(0, 5),
          emptyText: 'No sample orders yet. Add your first order.',
        }),
      }),
    ];

    if (openDisputes.length) {
      main.push(
        Card({
          title: openDisputes.length === 1 ? 'Dispute needing a reply' : 'Disputes needing a reply',
          description: 'The seller gets 72 hours to reply before staff review the report.',
          children: h(
            'div',
            { class: 'ops-stack' },
            ...allDisputes
              .filter((d) => !['resolved', 'dismissed', 'confirmed'].includes(d.effectiveStatus))
              .map((d) =>
                h(
                  'div',
                  { class: 'dispute-mini' },
                  h(
                    'div',
                    { class: 'dispute-mini__text' },
                    h('span', { class: 'ops-strong' }, `${d.id} · ${d.orderRef}`),
                    h('span', { class: 'ops-muted' }, ` ${d.summary}`)
                  ),
                  h(
                    'div',
                    { class: 'dispute-mini__side' },
                    ReportStatusBadge({ status: d.effectiveStatus }),
                    d.effectiveStatus === 'awaiting_reply' && !d.sellerReply && d.localReplies.length === 0 && d.replyDueAt
                      ? Countdown({ dueAt: d.replyDueAt })
                      : null,
                    h(
                      'button',
                      { class: 'btn btn--secondary btn--sm', type: 'button', onClick: () => go('/dashboard/disputes') },
                      d.sellerReply || d.localReplies.length ? 'Open' : 'Reply'
                    )
                  )
                )
              )
          ),
        })
      );
    }

    const rail = [
      Card({
        title: 'Public profile',
        children: [
          h(
            'div',
            { class: 'record-head' },
            Avatar({ name: seller.handle, size: 'md' }),
            h(
              'div',
              {},
              h('strong', { class: 'record-head__name' }, `@${seller.handle}`),
              h('span', { class: 'record-head__meta' }, `${seller.category} · Sample seller`)
            )
          ),
          h('div', { class: 'record-badge' }, TierBadge({ tier: seller.tier }), h('span', { class: 'ops-muted' }, seller.status === 'active' ? 'Active' : 'Dispute open')),
          metaList([
            { label: 'Deliveries', value: String(seller.confirmedDeliveries) },
            { label: 'Independent share', value: `${seller.independentShare}%` },
            { label: 'Dispute rate', value: `${seller.disputeRate}%` },
          ]),
          h(
            'div',
            { class: 'rail-actions' },
            h('a', { class: 'btn btn--secondary btn--sm', href: `/seller/${seller.handle}`, 'data-link': '' }, 'View public profile'),
            h('a', { class: 'btn btn--ghost btn--sm', href: '/dashboard/profile', 'data-link': '' }, 'Badge preview')
          ),
        ],
      }),
      Card({
        title: 'Quick links',
        children: h(
          'div',
          { class: 'ops-link-list' },
          h('a', { class: 'ops-link-row', href: '/dashboard/orders', 'data-link': '' }, 'Orders and add-order form'),
          h('a', { class: 'ops-link-row', href: '/dashboard/disputes', 'data-link': '' }, 'Disputes and replies'),
          h('a', { class: 'ops-link-row', href: '/dashboard/onboarding', 'data-link': '' }, 'Verification checklist')
        ),
      }),
      h('p', { class: 'ops-muted ops-note' }, `Signed in as ${user ? user.displayName : 'Sample Seller One'}. Sample data only. Nothing is saved.`),
    ];

    return [banner, stats, withRail(main, rail)];
  }

  function paint() {
    const nodes = build();
    root.replaceChildren(...nodes.filter(Boolean));
  }

  paint();
  return h('div', { class: 'ops-wrap' }, head(Button({ label: 'Add order', onClick: () => drawer.open() })), root, drawer.el);
}

/* ============ Onboarding ============ */

export function renderOnboardingPage() {
  const title = 'Verification checklist';
  if (!canAccess('seller')) return accessDenied(title, 'seller');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const head = () =>
    pageHead({ title, description: 'Steps to verify a seller account. Sample screen only: ticks stay in local state.' });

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
            title: 'Checklist is empty',
            description: 'All sample steps are done, or the checklist did not load.',
            actionLabel: 'Back to overview',
            onAction: () => go('/dashboard'),
          })
        );
        return;
      }
      const [seller, steps] = await Promise.all([getSeller(SELLER_HANDLE), listOnboardingSteps()]);
      page.replaceChildren(head(), renderOnboarding(seller, steps));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderOnboarding(seller, steps) {
  const root = h('div', { class: 'ops-wrap' });

  function paint() {
    const list = stepsWithLocal(steps);
    const doneCount = list.filter((s) => s.done).length;
    const pct = Math.round((doneCount / list.length) * 100);

    const progressCard = Card({
      title: 'Progress',
      description: 'Required steps must be done before buyers see a verified badge.',
      children: [
        ProgressBar({ value: doneCount, max: list.length, label: `${doneCount} of ${list.length} steps done`, showValue: true, tone: pct === 100 ? 'ok' : 'accent' }),
        h(
          'p',
          { class: 'ops-muted ops-note' },
          pct === 100
            ? 'All steps done. Sample checklist only.'
            : `${list.length - doneCount} ${list.length - doneCount === 1 ? 'step' : 'steps'} left. Ticks stay in local state and are not saved.`
        ),
      ],
    });

    const stepList = h(
      'ol',
      { class: 'onboarding-list' },
      ...list.map((step, idx) => {
        const statusId = uid('step-status');
        return h(
          'li',
          { class: `onboarding-step${step.done ? ' is-done' : ''}` },
          h('span', { class: 'onboarding-step__num', 'aria-hidden': 'true' }, step.done ? '✓' : String(idx + 1)),
          h(
            'div',
            { class: 'onboarding-step__body' },
            h(
              'div',
              { class: 'onboarding-step__title-row' },
              h('h3', { class: 'onboarding-step__title' }, step.title),
              h('span', { class: 'onboarding-step__chips' }, Badge({ label: step.required ? 'Required' : 'Optional', tone: step.required ? 'neutral' : 'accent' }), Badge({ label: step.done ? 'Done' : 'To do', tone: step.done ? 'ok' : 'neutral', dot: true }))
            ),
            h('p', { class: 'onboarding-step__desc' }, step.description),
            h('p', { class: 'ops-muted onboarding-step__hint', id: statusId }, step.done ? 'Marked done in local state.' : 'Not started yet.')
          ),
          Button({
            label: step.done ? 'Mark as not done' : 'Mark as done',
            variant: step.done ? 'secondary' : 'primary',
            size: 'sm',
            onClick: () => {
              setOnboardingDone(step.id, !step.done);
              showToast(step.done ? 'Step reopened in local state.' : 'Step marked done in local state. Nothing is saved.', { tone: 'ok' });
              paint();
            },
          })
        );
      })
    );

    const profileNote = Card({
      title: 'About verification',
      children: [
        h(
          'p',
          { class: 'ops-text' },
          `Sample seller: @${seller.handle}. Identity checks keep only the last 4 digits of an ID. Vouch never stores a full ID number.`
        ),
        h('p', { class: 'ops-muted' }, 'This preview uses sample steps. Uploads and document checks are not live yet.'),
      ],
    });

    const verificationCard = Card({
      title: 'Manual verification',
      description: 'Video call and payment-name match. No documents are stored.',
      children: [
        h('div', { id: 'verification-status-host' }),
        h('div', { class: 'ops-actions' },
          Button({ label: 'Schedule video call', variant: 'secondary', onClick: async () => {
            await scheduleVerification(seller.id);
            showToast('Video call scheduled.', { tone: 'ok' });
            loadVerificationStatus(seller);
          } })
        ),
      ],
    });

    async function loadVerificationStatus(s) {
      const host = document.getElementById('verification-status-host');
      if (!host) return;
      try {
        const v = await getVerification(s.id);
        host.replaceChildren(h('p', { class: 'ops-text' }, `Status: ${String(v.status).replace(/_/g, ' ')}`), v.notes ? h('p', { class: 'ops-muted' }, v.notes) : null);
      } catch (err) {
        host.replaceChildren(h('p', { class: 'ops-muted' }, err?.message || 'Could not load.'));
      }
    }
    loadVerificationStatus(seller);

    root.replaceChildren(progressCard, stepList, verificationCard, profileNote);
  }

  paint();
  return root;
}

/* ============ Orders ============ */

export function renderOrdersPage() {
  const title = 'Orders';
  if (!canAccess('seller')) return accessDenied(title, 'seller');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const head = (actions) =>
    pageHead({
      title,
      description: 'Orders table with an add-order drawer. Sample records: buyer names are masked.',
      actions,
    });

  async function load() {
    page.replaceChildren(head(), opsSkeleton());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await wait(320);
        throw new Error('Sample error');
      }
      const orders = forced === 'empty' ? [] : await listOrders(SELLER_ID);
      const view = renderOrders(orders, head);
      page.replaceChildren(view);
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderOrders(orders, head) {
  const state = { filter: 'all', query: '' };

  const listHost = h('div', { class: 'card ops-table-card' });
  const countEl = h('span', { class: 'ops-count' });

  const drawer = OrderDrawer({
    sellerId: SELLER_ID,
    onAdd: (order) => {
      addLocalOrder(order);
      state.filter = 'all';
      state.query = '';
      search.value = '';
      seg.querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.value === 'all')));
      showToast('Sample order added to local state. Nothing is saved.', { tone: 'ok' });
      renderList();
    },
  });

  const search = Input({
    id: uid('orders-search'),
    type: 'search',
    placeholder: 'Search order ref, buyer or tracking',
    label: 'Search orders',
    onInput: (event) => {
      state.query = event.target.value;
      renderList();
    },
  });
  search.classList.add('ops-toolbar__search');

  const seg = SegmentedControl({
    name: 'order-filter',
    ariaLabel: 'Filter orders',
    options: [
      { value: 'all', label: 'All' },
      { value: 'delivered', label: 'Delivered' },
      { value: 'in_transit', label: 'In transit' },
      { value: 'dispute', label: 'Dispute' },
    ],
    value: state.filter,
    onChange: (value) => {
      state.filter = value;
      renderList();
    },
  });

  function clearFilters() {
    state.filter = 'all';
    state.query = '';
    search.value = '';
    seg.querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.value === 'all')));
    renderList();
  }

  function renderList() {
    const rows = [...getExtraOrders(SELLER_ID), ...orders];
    const q = state.query.trim().toLowerCase();
    const list = rows.filter((row) => {
      if (state.filter !== 'all' && row.status !== state.filter) return false;
      if (q && ![row.orderRef, row.buyerMasked, row.trackingRef, row.courier || ''].some((v) => String(v).toLowerCase().includes(q))) return false;
      return true;
    });
    countEl.textContent = `${list.length} sample ${list.length === 1 ? 'order' : 'orders'}`;

    if (!rows.length) {
      listHost.replaceChildren(
        EmptyState({
          icon: '▤',
          title: 'No orders yet',
          description: 'Add your first order so your buyer can confirm delivery. Sample records only.',
          actionLabel: 'Add order',
          onAction: () => drawer.open(),
        })
      );
      return;
    }
    if (!list.length) {
      listHost.replaceChildren(
        EmptyState({
          title: 'No orders match',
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
        caption: 'Sample seller orders',
        columns: [
          {
            key: 'orderRef',
            label: 'Order ref',
            render: (row) =>
              h('span', { class: 'ops-strong' }, row.orderRef, row.local ? h('span', { class: 'local-chip' }, 'New') : null),
          },
          { key: 'buyerMasked', label: 'Buyer (masked)' },
          { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatRs(row.amount) },
          { key: 'trackingRef', label: 'Tracking', render: (row) => h('code', { class: 'ops-code' }, row.trackingRef) },
          { key: 'courier', label: 'Courier', render: (row) => row.courier || 'Sample Express' },
          { key: 'status', label: 'Status', render: (row) => OrderStatusBadge({ status: row.status }) },
        ],
        rows: list,
      })
    );
  }

  renderList();

  return h(
    'div',
    { class: 'ops-wrap' },
    head(Button({ label: 'Add order', onClick: () => drawer.open() })),
    h('div', { class: 'ops-toolbar' }, search, h('div', { class: 'ops-toolbar__seg' }, seg), countEl),
    listHost,
    drawer.el
  );
}

/* ============ Disputes ============ */

export function renderDisputesPage() {
  const title = 'Disputes';
  if (!canAccess('seller')) return accessDenied(title, 'seller');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const session = useSession();
  const head = () =>
    pageHead({
      title,
      description: 'Disputes on your orders. You get 72 hours to reply before a report goes to staff review. Sample records.',
    });

  async function load() {
    page.replaceChildren(head(), opsSkeleton());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await wait(320);
        throw new Error('Sample error');
      }
      const reports = forced === 'empty' ? [] : await listReports(SELLER_ID);
      page.replaceChildren(head(), renderDisputes(reports, session.user));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderDisputes(reports, user) {
  const root = h('div', { class: 'ops-wrap' });
  const drawer = ReplyDrawer({
    onSubmit: (text, report) => {
      addLocalReply(report.id, {
        id: newOpsId('reply'),
        body: text,
        at: new Date().toISOString(),
        by: user ? user.displayName : 'Sample Seller One',
      });
      showToast('Sample reply saved to local state. Nothing is saved.', { tone: 'ok' });
      paint();
    },
  });

  function paint() {
    const list = disputesWithLocal(reports);
    if (!list.length) {
      root.replaceChildren(
        EmptyState({
          icon: '◇',
          title: 'No disputes',
          description: 'When a buyer reports an order, it appears here with a 72-hour reply window.',
          actionLabel: 'View orders',
          onAction: () => go('/dashboard/orders'),
        })
      );
      return;
    }

    const openCount = list.filter((d) => !['resolved', 'dismissed', 'confirmed'].includes(d.effectiveStatus)).length;
    const summary = h(
      'div',
      { class: 'disputes-summary' },
      Badge({ label: `${openCount} open`, tone: openCount ? 'warn' : 'ok', dot: true }),
      h('span', { class: 'ops-muted' }, `${list.length} sample ${list.length === 1 ? 'dispute' : 'disputes'} on your orders`)
    );

    const cards = list.map((d) => {
      const closes = ['resolved', 'dismissed', 'confirmed'].includes(d.effectiveStatus);
      const replies = [...(d.sellerReply ? [{ body: d.sellerReply.body, at: d.sellerReply.at, by: 'You' }] : []), ...d.localReplies];
      const hasReply = replies.length > 0;
      const waiting = d.effectiveStatus === 'awaiting_reply' && !hasReply && d.replyDueAt && !d.decision;
      const timeline = buildReportTimeline(d, { decision: d.decision, replies: d.localReplies.length });

      return h(
        'article',
        { class: `dispute-card dispute-card--${d.effectiveStatus}`, 'data-report-id': d.id },
        h(
          'div',
          { class: 'dispute-card__head' },
          h(
            'div',
            { class: 'dispute-card__title-wrap' },
            h('h2', { class: 'dispute-card__title' }, `Report ${d.id} · Order ${d.orderRef}`),
            h('p', { class: 'dispute-card__meta' }, `${d.category} · ${formatRs(d.amount)} · buyer ${d.buyerMasked} · filed ${formatDateTime(d.createdAt)}`)
          ),
          h('div', { class: 'dispute-card__chips' }, ReportStatusBadge({ status: d.effectiveStatus }))
        ),
        h('p', { class: 'dispute-card__summary' }, d.summary),
        waiting
          ? h(
              'div',
              { class: 'dispute-window' },
              h('span', { class: 'dispute-window__label' }, 'Time left to reply'),
              Countdown({ dueAt: d.replyDueAt })
            )
          : null,
        h('div', { class: 'dispute-card__timeline' }, Timeline({ items: timeline })),
        hasReply
          ? h(
              'div',
              { class: 'seller-reply' },
              h(
                'div',
                { class: 'seller-reply__head' },
                h('span', { class: 'seller-reply__chip' }, 'Your reply'),
                h('span', { class: 'seller-reply__time' }, formatDateTime(replies[0].at))
              ),
              ...replies.map((r) => h('p', { class: 'seller-reply__body dispute-reply-body' }, r.body))
            )
          : null,
        d.decision && d.decision.note
          ? h(
              'div',
              { class: 'decision-note' },
              h('span', { class: 'decision-note__label' }, 'Decision'),
              h('p', { class: 'decision-note__text' }, d.decision.note),
              h('span', { class: 'decision-note__meta' }, `${d.decision.by} · ${formatDateTime(d.decision.at)}${d.localDecision ? ' · local state only' : ''}`)
            )
          : null,
        h(
          'div',
          { class: 'dispute-card__foot' },
          closes && !d.decision
            ? h('span', { class: 'ops-muted' }, 'This report is closed. No reply is needed.')
            : h('span', { class: 'ops-muted' }, waiting ? 'Reply before the 72-hour window closes.' : hasReply ? 'Reply sent. You can add more details before staff decide.' : 'Staff are reviewing the evidence.'),
          !d.decision
            ? Button({
                label: hasReply ? 'Add another reply' : 'Reply to report',
                variant: 'secondary',
                onClick: () => drawer.openFor(d),
              })
            : null
        )
      );
    });

    root.replaceChildren(summary, h('div', { class: 'dispute-list' }, ...cards));
  }

  paint();
  return h('div', { class: 'ops-wrap' }, root, drawer.el);
}

/* ============ Public profile and badge preview ============ */

export function renderSellerProfilePage() {
  const title = 'Public profile';
  if (!canAccess('seller')) return accessDenied(title, 'seller');
  const page = h('div', { class: 'page ops-page' });
  const forced = getForcedState();
  const head = () =>
    pageHead({
      title,
      description: 'This is what buyers see when they look you up, with your badge and QR preview. Sample screen only.',
      actions: h('a', { class: 'btn btn--secondary', href: `/seller/${SELLER_HANDLE}`, 'data-link': '' }, 'Open public profile'),
    });

  async function load() {
    page.replaceChildren(head(), opsSkeleton());
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await wait(320);
        throw new Error('Sample error');
      }
      let seller = null;
      if (forced !== 'empty') {
        const session = useSession();
        const sbSeller = session.signedIn && session.user ? await getSellerByOwner(session.user.id) : null;
        seller = sbSeller || (await getSeller(SELLER_HANDLE));
      }
      if (!seller) {
        page.replaceChildren(
          head(),
          EmptyState({
            icon: '?',
            title: 'No seller profile linked',
            description: 'Your account has no seller record yet. Ask an admin to link one, then reload.',
            actionLabel: 'Back to overview',
            onAction: () => go('/dashboard'),
          })
        );
        return;
      }
      // Keep the page head link in sync with the resolved seller.
      const dynamicHead = () =>
        pageHead({
          title,
          description: 'This is what buyers see when they look you up, with your badge and QR preview. Sample screen only.',
          actions: h('a', { class: 'btn btn--secondary', href: `/seller/${seller.handle}`, 'data-link': '' }, 'Open public profile'),
        });
      page.replaceChildren(dynamicHead(), renderProfilePreview(seller));
    } catch {
      page.replaceChildren(head(), errorState(() => load()));
    }
  }

  load();
  return page;
}

function renderProfilePreview(seller) {
  const profileUrl = `${window.location.origin}/seller/${encodeURIComponent(seller.handle)}`;
  const next = tierProgress(seller);

  const main = [
    Card({
      title: 'Profile preview',
      description: 'Buyers see this summary at the top of your public profile.',
      children: [
        h(
          'div',
          { class: 'profile-preview__head' },
          Avatar({ name: seller.handle, size: 'lg' }),
          h(
            'div',
            { class: 'profile-preview__who' },
            h('div', { class: 'profile-preview__name-row' }, h('strong', { class: 'profile-preview__handle' }, `@${seller.handle}`), TierBadge({ tier: seller.tier }), h('span', { class: 'sample-chip' }, 'Sample')),
            h('span', { class: 'ops-muted' }, `${seller.category} · active since ${formatDate(seller.activeSince)} · ${seller.status === 'active' ? 'Verified seller' : 'Dispute open'}`)
          )
        ),
        TrustStats({ seller }),
        h('div', { class: 'profile-preview__progress' }, TierProgress({ seller })),
        h(
          'div',
          { class: 'ops-actions' },
          h('a', { class: 'btn btn--secondary btn--sm', href: `/seller/${seller.handle}`, 'data-link': '' }, 'View live profile page'),
          h('button', { class: 'btn btn--ghost btn--sm', type: 'button', onClick: () => document.getElementById('profile-edit')?.scrollIntoView({ behavior: 'smooth' }) }, 'Edit profile')
        ),
      ],
    }),
    Card({
      title: 'Badge preview',
      description: 'Your current tier badge and what it means to buyers.',
      children: [
        h(
          'div',
          { class: 'badge-preview' },
          h('div', { class: 'badge-preview__tile' }, TierBadge({ tier: seller.tier }), h('span', { class: 'badge-preview__tile-label' }, TIER_LABELS[seller.tier] || seller.tier)),
          h(
            'div',
            { class: 'badge-preview__text' },
            h('strong', { class: 'ops-strong' }, TIER_MEANINGS[seller.tier].title),
            h('p', { class: 'ops-text' }, TIER_MEANINGS[seller.tier].text)
          )
        ),
        h(
          'p',
          { class: 'ops-muted' },
          next.next ? next.label + '.' : 'Top tier reached. Tiers come from deliveries, time and disputes, never from a payment.'
        ),
      ],
    }),
  ];

  const editCard = Card({
    title: 'Edit profile and payment identifiers',
    description: 'Changes save to your seller record. Payment identifiers are stored hashed and shown masked.',
    children: h('div', { id: 'profile-edit', class: 'ops-form' },
      h('div', { class: 'ops-form__row' },
        h('label', { class: 'field__label' }, 'Display name'),
        Input({ id: 'profile-display-name', value: seller.handle, placeholder: 'Display name' })
      ),
      h('div', { class: 'ops-form__row' },
        h('label', { class: 'field__label' }, 'Category'),
        Input({ id: 'profile-category', value: seller.category, placeholder: 'Category' })
      ),
      h('div', { class: 'ops-form__row' },
        h('label', { class: 'field__label' }, 'City'),
        Input({ id: 'profile-city', placeholder: 'City' })
      ),
      h('div', { class: 'ops-form__row' },
        h('label', { class: 'field__label' }, 'Short bio'),
        Input({ id: 'profile-bio', placeholder: 'Short bio' })
      ),
      h('div', { class: 'ops-form__row' },
        h('label', { class: 'field__label' }, 'Shop link'),
        Input({ id: 'profile-shop-link', placeholder: 'https://...' })
      ),
      h('div', { class: 'ops-actions' },
        Button({
          label: 'Save profile',
          variant: 'primary',
          onClick: async (event) => {
            const btn = event.currentTarget;
            const originalLabel = btn?.querySelector('.btn__label')?.textContent || 'Save profile';
            if (btn) { btn.disabled = true; const lbl = btn.querySelector('.btn__label'); if (lbl) lbl.textContent = 'Saving...'; }
            try {
              await updateSellerProfile(seller.id, {
                displayName: document.getElementById('profile-display-name')?.value || '',
                category: document.getElementById('profile-category')?.value || seller.category,
                city: document.getElementById('profile-city')?.value || '',
                bio: document.getElementById('profile-bio')?.value || '',
                shopLink: document.getElementById('profile-shop-link')?.value || '',
              });
              showToast('Profile saved.', { tone: 'ok' });
            } catch (err) {
              showToast(err?.message || 'Could not save profile.', { tone: 'danger' });
            } finally {
              if (btn) { btn.disabled = false; const lbl = btn.querySelector('.btn__label'); if (lbl) lbl.textContent = originalLabel; }
            }
          },
        })
      ),
      h('hr'),
      h('h3', { class: 'ops-strong' }, 'Payment identifiers'),
      h('p', { class: 'ops-muted' }, 'Stored hashed. Only masked values are shown.'),
      h('div', { class: 'ops-form__row' },
        h('label', { class: 'field__label' }, 'Kind'),
        h('select', { id: 'payment-kind', class: 'input' }, h('option', { value: 'upi' }, 'UPI ID'), h('option', { value: 'phone' }, 'Phone'))
      ),
      h('div', { class: 'ops-form__row' },
        h('label', { class: 'field__label' }, 'Value'),
        Input({ id: 'payment-value', placeholder: 'UPI ID or phone' })
      ),
      h('div', { class: 'ops-actions' },
        Button({
          label: 'Add payment identifier',
          variant: 'secondary',
          onClick: async (event) => {
            const btn = event.currentTarget;
            const originalLabel = btn?.querySelector('.btn__label')?.textContent || 'Add payment identifier';
            if (btn) { btn.disabled = true; const lbl = btn.querySelector('.btn__label'); if (lbl) lbl.textContent = 'Adding...'; }
            try {
              await addPaymentIdentifier(
                seller.id,
                document.getElementById('payment-kind')?.value || 'upi',
                document.getElementById('payment-value')?.value || ''
              );
              showToast('Payment identifier added.', { tone: 'ok' });
              const valueInput = document.getElementById('payment-value');
              if (valueInput) valueInput.value = '';
              await refreshPaymentIdentifiers(seller.id);
            } catch (err) {
              showToast(err?.message || 'Could not add identifier.', { tone: 'danger' });
            } finally {
              if (btn) { btn.disabled = false; const lbl = btn.querySelector('.btn__label'); if (lbl) lbl.textContent = originalLabel; }
            }
          },
        })
      ),
      h('div', { id: 'payment-identifier-list' })
    )
  });

  async function refreshPaymentIdentifiers(sellerId) {
    const host = document.getElementById('payment-identifier-list');
    if (!host) return;
    try {
      const items = await listPaymentIdentifiers(sellerId);
      host.replaceChildren(
        ...(items.length
          ? items.map((item) =>
              h('div', { class: 'ops-row' },
                h('span', {}, `${item.kind.toUpperCase()} · ${item.maskedValue}`),
                Button({ label: 'Remove', variant: 'ghost', size: 'sm', onClick: async () => {
                  await removePaymentIdentifier(item.id);
                  showToast('Removed.', { tone: 'neutral' });
                  await refreshPaymentIdentifiers(sellerId);
                } })
              )
            )
          : [h('p', { class: 'ops-muted' }, 'No payment identifiers yet.')])
      );
    } catch (err) {
      host.replaceChildren(h('p', { class: 'ops-muted' }, err?.message || 'Could not load.'));
    }
  }
  refreshPaymentIdentifiers(seller.id);

  main.push(editCard);

  const rail = [
    Card({
      title: 'Badge and QR',
      description: 'Share this profile so buyers can check it.',
      children: [
        h(
          'div',
          { class: 'qr-placeholder', role: 'img', 'aria-label': `QR code placeholder for @${seller.handle}` },
          h('span', { class: 'qr-placeholder__label' }, 'QR'),
          h('span', { class: 'qr-placeholder__caption' }, `@${seller.handle}`)
        ),
        h('code', { class: 'share-link' }, profileUrl),
        h('p', { class: 'rail-note' }, 'The QR code is a placeholder in this preview.'),
      ],
    }),
    Card({
      title: 'What could change your badge',
      children: h(
        'ul',
        { class: 'ops-list' },
        h('li', {}, 'Confirmed deliveries and different buyers build your tier.'),
        h('li', {}, 'A confirmed dispute counts on the record.'),
        h('li', {}, 'A dismissed report changes nothing.'),
        h('li', {}, 'Payments never buy a tier.')
      ),
    }),
  ];

  return withRail(main, rail);
}
