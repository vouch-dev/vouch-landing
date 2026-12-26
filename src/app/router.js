// Tiny history router for the app preview. No dependencies.
// Maps pathnames to route stubs and wraps them in one of the six layouts.

import { createPreviewBanner } from './Banner.js';
import { isPreviewBuild } from './demo.js';
import { getCurrentUser } from '../lib/auth.js';
import { matchRoute, NOT_FOUND } from './routes.js';
import { renderStubPage, renderNotFoundPage } from '../pages/stub.js';
import { onRoleChange } from '../lib/auth.js';
import { MarketingLayout } from '../layouts/marketing.js';
import { AppLayout } from '../layouts/app.js';
import { AccountLayout } from '../layouts/account.js';
import { AuthLayout } from '../layouts/auth.js';
import { AdminLayout } from '../layouts/admin.js';
import { MinimalLayout } from '../layouts/minimal.js';

/**
 * Wrap a page element in the layout named by the route.
 * @param {import('./routes.js').Route} route
 * @param {Node} page
 * @param {string} active
 */
function wrap(route, page, active) {
  switch (route.layout) {
    case 'app':
      return AppLayout({ content: page, active });
    case 'account':
      return AccountLayout({ variant: route.variant || 'buyer', content: page, active });
    case 'auth':
      return AuthLayout({ content: page });
    case 'minimal':
      return MinimalLayout({ content: page });
    case 'admin':
      return AdminLayout({ content: page, active });
    case 'marketing':
    default:
      return MarketingLayout({ content: page, active });
  }
}

/** Start the router in a root element. */
export function startRouter(root) {
  if (!root) return;

  function navigate(path) {
    window.history.pushState(null, '', path);
    render();
  }


  function render() {
    // Root goes to sign-in for signed-out users and to the dashboard for signed-in users.
    if (window.location.pathname === '/') {
      const hash = window.location.hash || '';
      const search = window.location.search || '';
      const isAuthCallback =
        hash.includes('access_token') || hash.includes('refresh_token') ||
        search.includes('code=') || search.includes('token_hash=');
      if (!isAuthCallback) {
        const user = getCurrentUser();
        const target = user ? (user.role === 'seller' ? '/dashboard' : '/account') : '/signin';
        window.history.replaceState(null, '', target);
      } else {
        // Finish the auth callback by clearing the hash after the session loads.
        const user = getCurrentUser();
        const target = user ? (user.role === 'seller' ? '/dashboard' : '/account') : '/signin';
        window.history.replaceState(null, '', target);
      }
    }
    const { route, params } = matchRoute(window.location.pathname);
    const active = window.location.pathname;
    const page =
      route === NOT_FOUND
        ? renderNotFoundPage({ onLookup: () => navigate('/lookup') })
        : route.render
          ? route.render(params)
          : renderStubPage(route, params);
    // Let pages remove listeners before they are replaced.
    if (root.firstElementChild) {
      for (const old of root.querySelectorAll('.page')) old.dispatchEvent(new Event('vouch:destroy'));
    }
    root.replaceChildren(wrap(route, page, active));
    document.title = `${route.title} | Vouch preview`;
    window.scrollTo(0, 0);
  }

  // Internal app links: intercept clicks on a[data-link].
  document.addEventListener('click', (event) => {
    const anchor = event.target instanceof Element ? event.target.closest('a[data-link]') : null;
    if (!anchor) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('#')) return;
    event.preventDefault();
    navigate(href);
  });

  window.addEventListener('popstate', render);
  onRoleChange(render);

  // Preview banner only. Dev role and state switchers are removed.
  if (isPreviewBuild()) {
    document.documentElement.dataset.preview = '1';
    const banner = createPreviewBanner();
    document.body.prepend(banner);
    const setBannerHeight = () =>
      document.documentElement.style.setProperty('--banner-h', `${banner.offsetHeight}px`);
    setBannerHeight();
    window.addEventListener('resize', setBannerHeight);
  }

  render();
}
