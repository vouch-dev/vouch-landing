// /lookup page. One large focused input, sample chips, result cards with animated bars,
// and a clear "No record yet" state. Mock data only via src/lib/api.js.

import { h } from '../components/ui/dom.js';
import { Skeleton } from '../components/ui/Skeleton.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Modal } from '../components/ui/Modal.js';
import { SellerCard } from '../components/domain/SellerCard.js';
import { searchSellers } from '../lib/api.js';
import { getForcedState, errorState } from './stub.js';

const SAMPLE_HANDLES = ['loomandlane', 'pixelbazaar.in', 'glowshelf.co'];

export function renderLookupPage() {
  const forced = getForcedState();
  const page = h('div', { class: 'page lookup-page' });
  let searchTimer = null;
  let requestId = 0;

  const input = h('input', {
    class: 'input lookup-search__input',
    id: 'lookup-input',
    name: 'q',
    type: 'search',
    placeholder: '@handle',
    autocomplete: 'off',
    'aria-label': 'Seller handle',
    enterkeyhint: 'search',
  });

  const results = h('div', {
    class: 'lookup-results',
    'aria-live': 'polite',
    'aria-busy': 'false',
  });

  const form = h(
    'form',
    {
      class: 'lookup-search',
      role: 'search',
      onSubmit: (event) => {
        event.preventDefault();
        clearTimeout(searchTimer);
        runSearch(input.value);
      },
    },
    input,
    h('button', { class: 'btn btn--primary lookup-search__btn', type: 'submit' }, 'Search')
  );

  const chips = h(
    'div',
    { class: 'lookup-chips' },
    h('span', { class: 'lookup-chips__label' }, 'Try a sample:'),
    ...SAMPLE_HANDLES.map((handle) =>
      h(
        'button',
        {
          class: 'lookup-chip',
          type: 'button',
          onClick: (event) => {
            chips.querySelectorAll('.lookup-chip').forEach((chip) => chip.classList.remove('is-active'));
            event.currentTarget.classList.add('is-active');
            input.value = `@${handle}`;
            clearTimeout(searchTimer);
            runSearch(input.value);
            input.focus();
          },
        },
        `@${handle}`
      )
    )
  );

  function setUrl(query) {
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.pathname + url.search);
  }

  function setIdle() {
    results.setAttribute('aria-busy', 'false');
    results.replaceChildren(
      h(
        'div',
        { class: 'lookup-hint card' },
        h('p', { class: 'lookup-hint__title' }, 'Check the seller before you pay'),
        h(
          'p',
          { class: 'lookup-hint__text' },
          'Type an Instagram handle or pick a sample above to see verified deliveries, open disputes and the trust tier.'
        ),
        h('p', { class: 'lookup-hint__note' }, 'Every seller on this page is a sample. No real people or sellers.')
      )
    );
  }

  function renderLoading() {
    results.setAttribute('aria-busy', 'true');
    results.replaceChildren(
      h(
        'div',
        { class: 'card result-skeleton', 'aria-label': 'Loading sample seller' },
        Skeleton({ width: 140, height: 24 }),
        Skeleton({ width: 220, height: 34 }),
        Skeleton({ lines: 3 })
      )
    );
  }

  function renderEmpty(query) {
    results.setAttribute('aria-busy', 'false');
    const invite = h(
      'button',
      {
        class: 'btn btn--secondary btn--sm',
        type: 'button',
        onClick: () => {
          const modal = Modal({
            title: 'Invite this seller to Vouch (sample)',
            description: `Share this sample link with the seller: /seller/${encodeURIComponent(query)}`,
            actions: [h('button', { class: 'btn btn--primary', type: 'button', onClick: () => modal.close() }, 'Close')],
          });
          modal.open();
        },
      },
      'Know this seller? Invite them to Vouch'
    );
    const report = h(
      'a',
      { class: 'btn btn--ghost btn--sm', href: `/seller/${encodeURIComponent(query)}/report`, 'data-link': '' },
      'Report with proof of payment'
    );
    results.replaceChildren(
      h(
        'div',
        { class: 'lookup-empty' },
        EmptyState({
          icon: '?',
          title: 'No record yet',
          description: `No sample seller matches @${query}. Check the spelling. If you still see nothing, ask other buyers in the community before you pay.`,
          actionLabel: 'Clear search',
          onAction: () => {
            input.value = '';
            setUrl('');
            setIdle();
            input.focus();
          },
        }),
        h('div', { class: 'lookup-empty__actions' }, invite, report)
      )
    );
  }

  function renderResults(sellers, query) {
    results.setAttribute('aria-busy', 'false');
    const label = sellers.length === 1 ? '1 sample seller found' : `${sellers.length} sample sellers found`;
    results.replaceChildren(
      h('p', { class: 'lookup-count' }, `${label} for “@${query.replace(/^@/, '')}”.`),
      ...sellers.map((seller) => SellerCard({ seller }))
    );
  }

  async function runSearch(rawQuery) {
    const query = String(rawQuery || '').trim();
    const clean = query.replace(/^@/, '');
    clearTimeout(searchTimer);

    if (!clean) {
      setUrl('');
      setIdle();
      return;
    }

    const myId = ++requestId;
    setUrl(clean);
    renderLoading();

    if (forced === 'loading') return;

    try {
      if (forced === 'error') {
        await new Promise((resolve) => setTimeout(resolve, 320));
        throw new Error('Sample error');
      }
      const sellers = await searchSellers(clean);
      if (myId !== requestId) return;
      if (forced === 'empty' || !sellers.length) {
        renderEmpty(clean);
        return;
      }
      renderResults(sellers, clean);
    } catch {
      if (myId !== requestId) return;
      results.setAttribute('aria-busy', 'false');
      results.replaceChildren(errorState(() => runSearch(input.value)));
    }
  }

  input.addEventListener('input', () => {
    clearTimeout(searchTimer);
    const value = input.value;
    searchTimer = setTimeout(() => runSearch(value), 280);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && input.value) {
      input.value = '';
      clearTimeout(searchTimer);
      setUrl('');
      setIdle();
    }
  });

  // "/" focuses the lookup input from anywhere on the page.
  function onDocKey(event) {
    if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
    const active = document.activeElement;
    const tag = active ? active.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (active && active.isContentEditable)) return;
    event.preventDefault();
    input.focus();
  }
  document.addEventListener('keydown', onDocKey);
  page.addEventListener('vouch:destroy', () => {
    document.removeEventListener('keydown', onDocKey);
    clearTimeout(searchTimer);
  });

  page.append(
    h(
      'header',
      { class: 'page-head lookup-head' },
      h('div', { class: 'page-head__top' }, h('h1', { class: 'page-title' }, 'Check a seller'), h('span', { class: 'sample-chip' }, 'Sample')),
      h('p', { class: 'page-desc' }, 'Search a seller by handle and see their sample trust record before you pay.')
    ),
    h('div', { class: 'lookup-search-wrap' }, form, chips),
    results
  );

  // Initial state from the URL, or a forced preview state.
  const initialQuery = new URLSearchParams(window.location.search).get('q') || '';
  if (initialQuery) {
    input.value = `@${initialQuery.replace(/^@/, '')}`;
    runSearch(initialQuery);
  } else if (forced) {
    input.value = '@loomandlane';
    runSearch('loomandlane');
  } else {
    setIdle();
    if (window.matchMedia && window.matchMedia('(min-width: 768px)').matches) {
      input.focus();
    }
  }

  return page;
}

export default renderLookupPage;
