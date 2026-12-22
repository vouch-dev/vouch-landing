// Generic stub page with the states every page needs:
// loading (Skeleton), empty (EmptyState with a next step), error (message, what to do, Retry),
// not allowed (Sign in panel) and feature not live (ComingSoon over the real layout).
// The preview StateSwitcher sets ?state=loading|empty|error|not-allowed to view each state.

import { h } from '../components/ui/dom.js';
import { Button } from '../components/ui/Button.js';
import { Skeleton } from '../components/ui/Skeleton.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { ComingSoon } from '../components/ui/ComingSoon.js';
import { Badge } from '../components/ui/Badge.js';
import { canAccess } from '../lib/auth.js';
import { isFlagOn, FLAG_LABELS } from '../lib/flags.js';

/** Read ?state= set by the preview StateSwitcher. */
export function getForcedState() {
  return new URLSearchParams(window.location.search).get('state') || '';
}

/** Error panel with message, what to do, and a Retry button. */
export function errorState(onRetry) {
  return errorPanel(onRetry);
}

const ACCESS_LABELS = {
  signed_in: 'a signed-in account',
  buyer: 'a buyer account',
  seller: 'a seller account',
  admin: 'a staff account',
};

export function pageHeader(route) {
  return h(
    'header',
    { class: 'page-head' },
    h('div', { class: 'page-head__top' }, h('h1', { class: 'page-title' }, route.title), h('span', { class: 'sample-chip' }, 'Sample')),
    route.description ? h('p', { class: 'page-desc' }, route.description) : null
  );
}

function loadingPanel() {
  return h(
    'div',
    { class: 'stub-loading', 'aria-busy': 'true', 'aria-label': 'Loading sample data' },
    h('div', { class: 'card' }, Skeleton({ lines: 3 })),
    h('div', { class: 'card' }, Skeleton({ height: 96 }))
  );
}

function errorPanel(onRetry) {
  return h(
    'div',
    { class: 'state-panel state-panel--error', role: 'alert' },
    h('h2', { class: 'state-panel__title' }, 'Something went wrong'),
    h('p', { class: 'state-panel__desc' }, 'The sample data did not load. Nothing was lost.'),
    h('p', { class: 'state-panel__hint' }, 'What to do: check your connection and try again.'),
    Button({ label: 'Retry', onClick: onRetry })
  );
}

export function notAllowedPanel(route) {
  const accessText = ACCESS_LABELS[route.access] || 'a different account';
  return h(
    'div',
    { class: 'state-panel state-panel--signin' },
    h('h2', { class: 'state-panel__title' }, 'Sign in to continue'),
    h('p', { class: 'state-panel__desc' }, `This page needs ${accessText}.`),
    h('p', { class: 'state-panel__hint' }, 'Use the Dev role switcher at the bottom left to preview a role.'),
    h('a', { class: 'btn btn--primary', href: '/signin', 'data-link': '' }, 'Sign in')
  );
}

function emptyPanel(route) {
  return EmptyState({
    title: 'Nothing here yet',
    description: route.emptyText || 'No sample records match yet. Try another page or a sample item.',
    actionLabel: 'Open lookup',
    onAction: () => {
      window.history.pushState(null, '', '/lookup');
      window.dispatchEvent(new PopStateEvent('popstate'));
    },
  });
}

function countData(data) {
  if (data == null) return 0;
  if (Array.isArray(data)) return data.length;
  if (typeof data === 'object') return Object.keys(data).length;
  return 1;
}

function isEmptyData(data) {
  if (data === null) return true;
  if (Array.isArray(data) && data.length === 0) return true;
  return false;
}

/**
 * Render a route stub with all standard states.
 * @param {import('../app/routes.js').Route} route
 * @param {Record<string, string>} [params]
 * @returns {HTMLElement}
 */
export function renderStubPage(route, params = {}) {
  const view = h('div', { class: 'page' });
  const forced = getForcedState();

  async function run() {
    if (forced === 'not-allowed' || !canAccess(route.access)) {
      view.replaceChildren(pageHeader(route), notAllowedPanel(route));
      return;
    }
    if (forced === 'loading') {
      view.replaceChildren(pageHeader(route), loadingPanel());
      return;
    }
    view.replaceChildren(pageHeader(route), loadingPanel());
    try {
      if (forced === 'error') {
        await new Promise((resolve) => setTimeout(resolve, 320));
        throw new Error('Sample error');
      }
      const data = route.load ? await route.load(params) : { ok: true };
      if (forced === 'empty' || isEmptyData(data)) {
        view.replaceChildren(pageHeader(route), emptyPanel(route));
        return;
      }

      const parts = [];
      if (route.extra) {
        const extra = route.extra(data, params);
        if (extra) parts.push(extra);
      }

      const flagOn = route.flag ? isFlagOn(route.flag) : false;
      if (flagOn) {
        parts.push(
          h(
            'div',
            { class: 'stub-body card' },
            h('p', { style: { margin: 0, color: 'var(--muted)' } }, `Stub body. Sample records loaded: ${countData(data)}. The real page arrives in a later phase.`)
          )
        );
      } else {
        const label = route.flag ? FLAG_LABELS[route.flag] : null;
        parts.push(
          h(
            'div',
            { class: 'stub-meta' },
            h('span', {}, `Sample records loaded: ${countData(data)}`),
            Badge({ label: 'Sample data', tone: 'neutral' })
          ),
          ComingSoon({
            title: label ? `${label} is not live yet` : 'This page is not live yet',
            description: 'This is the real layout with sample data. Actions stay off until the feature flag is on and the page is built.',
          })
        );
      }
      view.replaceChildren(pageHeader(route), ...parts);
    } catch {
      view.replaceChildren(pageHeader(route), errorPanel(() => run()));
    }
  }

  run();
  return view;
}

/**
 * 404 page for unknown app paths. Rendered in the Marketing layout.
 * @param {{ onLookup: () => void }} props
 * @returns {HTMLElement}
 */
export function renderNotFoundPage({ onLookup }) {
  return h(
    'div',
    { class: 'page page--notfound' },
    h('header', { class: 'page-head' }, h('h1', { class: 'page-title' }, 'Page not found')),
    EmptyState({
      icon: '?',
      title: 'Nothing at this address',
      description: 'That address does not exist in this preview. Check the link, or start from seller lookup.',
      actionLabel: 'Go to lookup',
      onAction: onLookup,
    })
  );
}
