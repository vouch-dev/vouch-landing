// /seller/[handle] page. Trust summary header, stat cards, tier progress,
// recent verified deliveries, badge popover, share and QR placeholder, community preview.
// Mock data only via src/lib/api.js.

import { h } from '../components/ui/dom.js';
import { Skeleton } from '../components/ui/Skeleton.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Card } from '../components/ui/Card.js';
import { Table } from '../components/ui/Table.js';
import { Badge } from '../components/ui/Badge.js';
import { Toast } from '../components/ui/Toast.js';
import { SellerHeader } from '../components/domain/SellerHeader.js';
import { TrustStats } from '../components/domain/TrustStats.js';
import { TierProgress } from '../components/domain/TierProgress.js';
import { PostCard } from '../components/domain/PostCard.js';
import { getSellerProfile } from '../lib/api.js';
import { formatRs } from '../lib/format.js';
import { getForcedState, errorState } from './stub.js';

function sellerSkeleton() {
  return h(
    'div',
    { class: 'seller-skeleton', 'aria-busy': 'true', 'aria-label': 'Loading sample seller' },
    h('div', { class: 'card' }, Skeleton({ width: 200, height: 34 }), Skeleton({ lines: 2 })),
    h('div', { class: 'stat-grid' }, ...Array.from({ length: 4 }, () => h('div', { class: 'card' }, Skeleton({ lines: 2 })))),
    h('div', { class: 'card' }, Skeleton({ lines: 4 }))
  );
}

function shareProfile(handle) {
  const url = `${window.location.origin}/seller/${encodeURIComponent(handle)}`;
  const toast = (message, tone = 'ok') => {
    const t = Toast({ message, tone, duration: 2800 });
    document.body.append(t.el);
  };
  const done = () => toast('Share link copied (sample).');
  const fallback = () => toast(`Share link: ${url}`, 'neutral');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(done).catch(fallback);
  } else {
    fallback();
  }
}

function sellerNotFound(handle) {
  const backToLookup = () => {
    window.history.pushState(null, '', '/lookup');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
  return h(
    'div',
    { class: 'seller-missing' },
    h('header', { class: 'page-head' }, h('h1', { class: 'page-title' }, 'Seller profile')),
    EmptyState({
      icon: '?',
      title: 'No record yet',
      description: `No sample seller matches @${handle}. Check the spelling, or start from lookup and pick a sample seller.`,
      actionLabel: 'Back to lookup',
      onAction: backToLookup,
    })
  );
}

function renderProfile({ seller, deliveries, posts }) {
  const profileUrl = `${window.location.origin}/seller/${encodeURIComponent(seller.handle)}`;

  const deliveryColumns = [
    { key: 'orderRef', label: 'Order' },
    { key: 'confirmedAt', label: 'Date' },
    { key: 'buyerMasked', label: 'Buyer' },
    { key: 'amount', label: 'Amount', align: 'right', render: (row) => formatRs(row.amount) },
    { key: 'status', label: 'Status', render: () => Badge({ label: 'Verified', tone: 'ok', dot: true }) },
  ];

  const communityPreview = posts.length
    ? h('div', { class: 'post-list' }, ...posts.slice(0, 3).map((post) => PostCard({ post, compact: true })))
    : h('p', { class: 'rail-note' }, 'No sample posts about this seller yet.');

  const rail = [
    Card({
      title: 'Badge and QR',
      description: 'Share this profile so buyers can check it.',
      children: [
        h('div', { class: 'qr-placeholder', role: 'img', 'aria-label': `QR code placeholder for @${seller.handle}` },
          h('span', { class: 'qr-placeholder__label' }, 'QR'),
          h('span', { class: 'qr-placeholder__caption' }, `@${seller.handle}`)
        ),
        h('code', { class: 'share-link' }, profileUrl),
        h('p', { class: 'rail-note' }, 'The QR code is a placeholder in this preview.'),
      ],
    }),
    Card({
      title: 'Community preview',
      description: 'Sample posts about this seller.',
      children: [
        communityPreview,
        h(
          'div',
          { class: 'rail-actions' },
          h('a', { class: 'btn btn--secondary btn--sm', href: '/community', 'data-link': '' }, 'Ask about this seller')
        ),
                  h('p', { class: 'rail-note' }, 'Community posts are sample data in this preview.'),
      ],
    }),
  ];

  return h(
    'div',
    { class: 'seller-profile' },
    SellerHeader({ seller, onShare: () => shareProfile(seller.handle) }),
    h(
      'div',
      { class: 'app-grid seller-grid' },
      h(
        'div',
        { class: 'seller-main' },
        TrustStats({ seller }),
        Card({ title: 'Progress to next tier', children: TierProgress({ seller }) }),
        Card({
          title: 'Recent verified deliveries',
          description: 'Each row is backed by a buyer confirmation. Sample data only.',
          children: Table({
            columns: deliveryColumns,
            rows: deliveries.slice(0, 5),
            caption: `Recent verified deliveries for @${seller.handle}`,
            emptyText: 'No verified deliveries yet.',
          }),
        })
      ),
      h('aside', { class: 'app-rail', 'aria-label': 'More about this seller' }, ...rail)
    )
  );
}

export function renderSellerPage(params = {}) {
  const handle = params.handle || '';
  const forced = getForcedState();
  const view = h('div', { class: 'page seller-page' });

  async function run() {
    if (forced === 'loading') {
      view.replaceChildren(sellerSkeleton());
      return;
    }
    view.replaceChildren(sellerSkeleton());
    try {
      if (forced === 'error') {
        await new Promise((resolve) => setTimeout(resolve, 320));
        throw new Error('Sample error');
      }
      const data = await getSellerProfile(handle);
      if (forced === 'empty' || !data) {
        view.replaceChildren(sellerNotFound(handle));
        return;
      }
      view.replaceChildren(renderProfile(data));
    } catch {
      view.replaceChildren(errorState(() => run()));
    }
  }

  run();
  return view;
}

export default renderSellerPage;
