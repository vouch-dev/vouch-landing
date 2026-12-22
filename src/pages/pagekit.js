// Small shared helpers for the Phase 5 account, dashboard and admin pages.

import { h } from '../components/ui/dom.js';
import { Skeleton } from '../components/ui/Skeleton.js';
import { pageHeader, notAllowedPanel } from './stub.js';

/** Navigate inside the app preview. */
export function go(path) {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/**
 * Page header with title, Sample chip, description and optional action nodes.
 * @param {{ title: string, description?: string, actions?: Node|Node[] }} props
 */
export function pageHead({ title, description, actions }) {
  return h(
    'header',
    { class: 'page-head ops-head' },
    h(
      'div',
      { class: 'ops-head__row' },
      h(
        'div',
        { class: 'ops-head__text' },
        h('div', { class: 'page-head__top' }, h('h1', { class: 'page-title' }, title), h('span', { class: 'sample-chip' }, 'Sample')),
        description ? h('p', { class: 'page-desc' }, description) : null
      ),
      actions ? h('div', { class: 'ops-head__actions' }, actions) : null
    )
  );
}

/** Sign-in panel for the wrong dev role. */
export function accessDenied(title, access) {
  return h('div', { class: 'page ops-page' }, pageHeader({ title, description: '' }), notAllowedPanel({ access }));
}

/** Simple loading skeleton block: a stat row and a table-like card. */
export function opsSkeleton() {
  return h(
    'div',
    { class: 'ops-skeleton', 'aria-busy': 'true', 'aria-label': 'Loading sample data' },
    h('div', { class: 'stat-grid' }, ...Array.from({ length: 3 }, () => h('div', { class: 'card' }, Skeleton({ lines: 2 })))),
    h('div', { class: 'card' }, Skeleton({ width: 180, height: 20 }), Skeleton({ lines: 5 }))
  );
}

/** Two-column grid of cards with a side column, used on account and dashboard pages. */
export function withRail(main, rail) {
  return h(
    'div',
    { class: 'ops-grid' },
    h('div', { class: 'ops-main' }, main),
    h('aside', { class: 'ops-rail', 'aria-label': 'More details' }, rail)
  );
}

/** Key/value list. items: [{ label, value }] */
export function metaList(items) {
  return h(
    'dl',
    { class: 'meta-list' },
    ...items.map((item) =>
      h('div', { class: 'meta-row' }, h('dt', { class: 'meta-row__label' }, item.label), h('dd', { class: 'meta-row__value' }, item.value))
    )
  );
}
