// /community page: three columns on desktop (filters, feed, rules), one column on mobile
// with a sticky segmented control and a floating Ask button that opens a bottom-sheet composer.
// All posts are sample data. New posts and Helpful clicks stay in local state.

import { h } from '../components/ui/dom.js';
import { Skeleton } from '../components/ui/Skeleton.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Card } from '../components/ui/Card.js';
import { Badge } from '../components/ui/Badge.js';
import { SegmentedControl } from '../components/ui/SegmentedControl.js';
import { Select } from '../components/ui/Select.js';
import { Input } from '../components/ui/Input.js';
import { PostCard } from '../components/domain/PostCard.js';
import { Composer } from '../components/domain/Composer.js';
import { showToast } from '../components/ui/Toast.js';
import { listPosts, listSellers } from '../lib/api.js';
import { useSession } from '../lib/auth.js';
import { getLocalPosts, addLocalPost } from '../lib/communityStore.js';
import { POST_CATEGORIES } from '../mock/posts.js';
import { getForcedState, errorState } from './stub.js';

const PAGE_SIZE = 4;
const CATEGORIES = ['all', ...POST_CATEGORIES];

function skeletonCard() {
  return h(
    'div',
    { class: 'card post-skeleton', 'aria-hidden': 'true' },
    h('div', { class: 'post-skeleton__head' }, Skeleton({ height: 40, circle: true }), Skeleton({ width: 140, height: 16 })),
    Skeleton({ lines: 3 })
  );
}

export function renderCommunityPage() {
  const forced = getForcedState();
  const session = useSession();
  let allPosts = [];
  let sellers = [];
  let composer = null;
  let loadingMore = false;
  let observer = null;

  const state = {
    lane: 'discussion',
    category: 'all',
    sellerQuery: '',
    sort: 'newest',
    visible: PAGE_SIZE,
  };

  const page = h('div', { class: 'page community-page' });
  const lanesHost = h('div', { class: 'community-lanes' });
  const composerHost = h('div', { class: 'community-composer' });
  const toolbarHost = h('div', { class: 'community-toolbar' });
  const feedHost = h('div', { class: 'community-feed', 'aria-live': 'polite' });
  const filterHost = h('aside', { class: 'community-filters', 'aria-label': 'Filters' });
  const mobileFilterHost = h('div', { class: 'community-mobile-filters' });
  const railHost = h('aside', { class: 'community-rail', 'aria-label': 'How community works' });
  const askBtn = h('button', { class: 'community-ask btn btn--primary', type: 'button', 'aria-label': 'Ask about a seller' }, '＋ Ask');

  const sortSelects = [];
  const categoryButtons = new Map();
  const sellerInputs = [];

  /* ---------- Filter helpers ---------- */
  function filtersActive() {
    return state.category !== 'all' || state.sellerQuery.trim().length > 0;
  }

  function syncFilterUI() {
    for (const [cat, buttons] of categoryButtons) {
      for (const btn of buttons) {
        const on = cat === state.category;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      }
    }
    for (const sel of sortSelects) sel.value = state.sort;
    for (const input of sellerInputs) {
      if (input.value !== state.sellerQuery) input.value = state.sellerQuery;
    }
  }

  function setCategory(cat) {
    state.category = cat;
    state.visible = PAGE_SIZE;
    syncFilterUI();
    renderFeed();
  }

  function setSellerQuery(value) {
    state.sellerQuery = value;
    state.visible = PAGE_SIZE;
    for (const input of sellerInputs) {
      if (input.value !== value) input.value = value;
    }
    renderFeed();
  }

  function setSort(value) {
    state.sort = value;
    state.visible = PAGE_SIZE;
    syncFilterUI();
    renderFeed();
  }

  function clearFilters() {
    state.category = 'all';
    state.sellerQuery = '';
    state.visible = PAGE_SIZE;
    syncFilterUI();
    renderFeed();
  }

  function makeCategoryButtons(variant) {
    return CATEGORIES.map((cat) => {
      const label = cat === 'all' ? 'All' : cat;
      const btn = h(
        'button',
        {
          class: variant === 'chips' ? 'category-chip' : 'category-btn',
          type: 'button',
          'aria-pressed': String(state.category === cat),
          onClick: () => setCategory(cat),
        },
        label
      );
      if (!categoryButtons.has(cat)) categoryButtons.set(cat, []);
      categoryButtons.get(cat).push(btn);
      return btn;
    });
  }

  function makeSellerInput() {
    const input = Input({
      id: `seller-filter-${sellerInputs.length}`,
      type: 'search',
      placeholder: 'Filter by seller @handle',
      label: 'Filter by seller handle',
      onInput: (event) => setSellerQuery(event.target.value),
    });
    input.classList.add('community-seller-input');
    input.value = state.sellerQuery;
    sellerInputs.push(input);
    return input;
  }

  /* ---------- Static layout ---------- */
  const laneSeg = SegmentedControl({
    name: 'lane',
    ariaLabel: 'Feed lane',
    options: [
      { value: 'discussion', label: 'Discussion' },
      { value: 'verified', label: 'Verified' },
    ],
    value: state.lane,
    onChange: (next) => {
      state.lane = next;
      state.visible = PAGE_SIZE;
      renderFeed();
    },
  });
  lanesHost.append(laneSeg);

  lanesHost.append(
    h(
      'p',
      { class: 'community-lanes__help' },
      'Verified posts are backed by a confirmed delivery. Unverified posts do not change a seller’s score.'
    )
  );

  // Desktop left filters
  filterHost.append(
    h('h2', { class: 'community-col-title' }, 'Filters'),
    h('div', { class: 'filter-group' }, h('span', { class: 'filter-label' }, 'Category'), h('div', { class: 'category-list' }, ...makeCategoryButtons('vertical'))),
    h('div', { class: 'filter-group' }, h('label', { class: 'filter-label', for: 'seller-filter-0' }, 'Seller'), makeSellerInput()),
    h('button', { class: 'btn btn--ghost btn--sm filter-clear', type: 'button', onClick: () => clearFilters() }, 'Clear filters')
  );

  // Mobile filters (inside the centre column)
  mobileFilterHost.append(
    h('div', { class: 'chip-row', role: 'group', 'aria-label': 'Filter by category' }, ...makeCategoryButtons('chips')),
    h(
      'div',
      { class: 'community-mobile-row' },
      makeSellerInput()
    ),
    h('button', { class: 'btn btn--ghost btn--sm mobile-clear', type: 'button', onClick: () => clearFilters() }, 'Clear filters')
  );

  // Right rail
  railHost.append(
    Card({
      title: 'How verification works',
      children: [
        h('p', { class: 'rail-line' }, Badge({ label: 'Verified purchase', tone: 'ok', dot: true, title: 'Backed by a confirmed delivery' }), ' Backed by a confirmed delivery. Only these posts count towards the record.'),
        h('p', { class: 'rail-line' }, Badge({ label: 'Unverified', tone: 'neutral', dot: true }), ' Doesn’t change the seller’s score.'),
        h('p', { class: 'rail-note' }, 'Every post here is sample content. Nothing is saved.'),
      ],
    }),
    Card({
      title: 'Rules',
      children: [
        h(
          'ul',
          { class: 'rules-list' },
          h('li', {}, 'Be fair and stick to what happened.'),
          h('li', {}, 'No phone numbers, UPI IDs or full Aadhaar numbers.'),
          h('li', {}, 'Warnings need proof before posting.'),
          h('li', {}, 'Sellers get a right of reply on every report.')
        ),
        h('div', { class: 'rail-actions' }, h('a', { class: 'btn btn--secondary btn--sm', href: '/rules', 'data-link': '' }, 'Read the full rules')),
      ],
    })
  );

  page.append(
    h(
      'header',
      { class: 'page-head community-head' },
      h('div', { class: 'page-head__top' }, h('h1', { class: 'page-title' }, 'Community'), h('span', { class: 'sample-chip' }, 'Sample')),
      h('p', { class: 'page-desc' }, 'Ask about a seller and share what happened. Sample posts only. Nothing is saved.')
    ),
    h(
      'div',
      { class: 'community-layout' },
      filterHost,
      h('div', { class: 'community-centre' }, lanesHost, composerHost, mobileFilterHost, toolbarHost, feedHost),
      railHost
    ),
    askBtn
  );

  askBtn.addEventListener('click', () => {
    if (composer) composer.open();
  });

  /* ---------- Data + feed ---------- */
  function matches(post) {
    if (post.lane !== state.lane) return false;
    if (state.category !== 'all' && post.category !== state.category) return false;
    const q = state.sellerQuery.trim().toLowerCase().replace(/^@/, '');
    if (q) {
      const handle = post.seller ? post.seller.handle.toLowerCase() : '';
      const text = `${post.body || ''} ${post.author?.displayName || ''}`.toLowerCase();
      if (!handle.includes(q) && !text.includes(q)) return false;
    }
    return true;
  }

  function filteredPosts() {
    const local = getLocalPosts();
    const localIds = new Set(local.map((p) => p.id));
    const merged = [...local, ...allPosts.filter((p) => !localIds.has(p.id))];
    const list = merged.filter(matches);
    if (state.sort === 'helpful') {
      list.sort((a, b) => b.helpful - a.helpful || b.createdAt.localeCompare(a.createdAt));
    } else {
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list;
  }

  function updateToolbar(count) {
    const sortSel = makeSortSelectForToolbar();
    toolbarHost.replaceChildren(
      h('span', { class: 'community-count' }, count === 1 ? '1 sample post' : `${count} sample posts`),
      sortSel
    );
  }

  function makeSortSelectForToolbar() {
    const sel = Select({
      id: 'community-sort-toolbar',
      label: 'Sort posts',
      options: [
        { value: 'newest', label: 'Newest' },
        { value: 'helpful', label: 'Most helpful' },
      ],
      value: state.sort,
      onChange: (event) => setSort(event.target.value),
    });
    sel.classList.add('community-sort');
    return sel;
  }

  function renderFeed() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    const list = filteredPosts();
    updateToolbar(list.length);

    if (!list.length) {
      const withFilters = filtersActive();
      feedHost.replaceChildren(
        EmptyState({
          icon: '💬',
          title: 'No posts to show yet',
          description: withFilters
            ? 'No sample posts match these filters. Try another category or seller, or clear the filters.'
            : state.lane === 'verified'
              ? 'No verified sample posts yet. Try the Discussion lane.'
              : 'No sample posts here yet. Be the first to ask a question.',
          actionLabel: withFilters ? 'Clear filters' : state.lane === 'verified' ? 'Show discussion' : undefined,
          onAction: withFilters
            ? () => clearFilters()
            : () => {
                laneSeg.querySelector('[data-value="discussion"]').click();
              },
        })
      );
      return;
    }

    const visible = list.slice(0, state.visible);
    const more = list.length > state.visible;
    const nodes = visible.map((post) => PostCard({ post }));

    if (more) {
      const loader = h('div', { class: 'feed-more' });
      const loadMoreBtn = h(
        'button',
        { class: 'btn btn--secondary btn--sm', type: 'button', onClick: () => loadMore() },
        'Load more posts'
      );
      const sentinel = h('div', { class: 'feed-sentinel', 'aria-hidden': 'true' });
      loader.append(loadMoreBtn, sentinel);
      nodes.push(loader);

      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) loadMore();
          },
          { rootMargin: '120px 0px' }
        );
        observer.observe(sentinel);
      }
    } else {
      nodes.push(h('p', { class: 'feed-end' }, 'You’re all caught up. Sample posts only.'));
    }

    feedHost.replaceChildren(...nodes);
  }

  async function loadMore() {
    const list = filteredPosts();
    if (loadingMore || list.length <= state.visible) return;
    loadingMore = true;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    const loader = feedHost.querySelector('.feed-more');
    if (loader) {
      loader.replaceChildren(skeletonCard(), skeletonCard(), h('p', { class: 'feed-loading-text' }, 'Loading more sample posts…'));
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
    state.visible += PAGE_SIZE;
    loadingMore = false;
    renderFeed();
  }

  function handlePost(post) {
    addLocalPost(post);
    state.lane = 'discussion';
    state.category = 'all';
    state.sellerQuery = '';
    state.sort = 'newest';
    state.visible = PAGE_SIZE;
    for (const btn of laneSeg.querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.value === 'discussion'));
    }
    syncFilterUI();
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    showToast('Sample post added. Nothing is saved.', { tone: 'ok' });
    renderFeed();
  }

  async function load() {
    feedHost.replaceChildren(skeletonCard(), skeletonCard(), skeletonCard());
    toolbarHost.replaceChildren();
    composerHost.replaceChildren();
    if (forced === 'loading') return;
    try {
      if (forced === 'error') {
        await new Promise((resolve) => setTimeout(resolve, 320));
        throw new Error('Sample error');
      }
      if (forced === 'empty') {
        allPosts = [];
        sellers = [];
      } else {
        const [posts, sellerList] = await Promise.all([listPosts(), listSellers()]);
        allPosts = posts;
        sellers = sellerList;
      }
      composer = Composer({ lane: state.lane, sellers, user: session.user, onPost: handlePost });
      composerHost.append(composer.el);
      syncFilterUI();
      renderFeed();
    } catch {
      feedHost.replaceChildren(errorState(() => load()));
    }
  }

  syncFilterUI();
  page.addEventListener('vouch:destroy', () => {
    if (observer) observer.disconnect();
  });
  load();
  return page;
}

export default renderCommunityPage;
