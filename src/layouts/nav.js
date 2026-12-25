// Shared navigation pieces for the app layouts: top bar, footer, bottom tabs, theme toggle.

import { h } from '../components/ui/dom.js';
import { IconButton } from '../components/ui/IconButton.js';
import { Avatar } from '../components/ui/Avatar.js';
import { useSession } from '../lib/auth.js';
import wordmarkDark from '../../assets/vouch-wordmark-dark.png';
import wordmarkLight from '../../assets/vouch-wordmark-light.png';

// Real pages (not part of the single-page app router).
const REAL_PAGES = new Set(['/', '/privacy', '/terms']);

/** Internal app links use data-link so the router can handle them. */
function linkProps(href, { active = false, className = '' } = {}) {
  const isReal = REAL_PAGES.has(href) || /^https?:/.test(href);
  return {
    href,
    class: `${className}${active ? ' is-active' : ''}`.trim(),
    'data-link': isReal ? null : '',
    'aria-current': active ? 'page' : null,
  };
}

/** Logo that links to the landing page. */
export function Logo({ compact = false } = {}) {
  return h(
    'a',
    { href: '/', class: `app-logo${compact ? ' app-logo--compact' : ''}`, 'aria-label': 'Vouch home' },
    h('img', { class: 'logo-on-light', src: wordmarkDark, alt: '', width: 120, height: 34 }),
    h('img', { class: 'logo-on-dark', src: wordmarkLight, alt: '', width: 120, height: 34 })
  );
}

/** Theme toggle for the preview app (light and dark tokens). */
export function ThemeToggle() {
  const root = document.documentElement;
  function label() {
    return root.getAttribute('data-theme') === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  }
  const btn = IconButton({ label: label(), icon: '◐', onClick: () => {
    root.setAttribute('data-theme', root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    btn.setAttribute('aria-label', label());
    btn.setAttribute('title', label());
  } });
  return btn;
}

/** Account target for the current dev role. */
function accountTarget(role, signedIn) {
  if (!signedIn) return { href: '/signin', label: 'Sign in' };
  if (role === 'seller') return { href: '/dashboard', label: 'Dashboard' };
  if (role === 'admin') return { href: '/admin', label: 'Staff area' };
  return { href: '/account', label: 'Account' };
}

/**
 * Top bar for the Marketing and App layouts.
 * @param {{ active?: string }} props
 */
export function Topbar({ active = '' } = {}) {
  const { role, signedIn, user } = useSession();
  const target = accountTarget(role, signedIn);
  const isActive = (href) => active === href || active.startsWith(`${href}/`);

  return h(
    'header',
    { class: 'app-topbar' },
    h(
      'div',
      { class: 'container app-topbar__inner' },
      Logo(),
      h(
        'nav',
        { class: 'app-nav', 'aria-label': 'Primary' },
        h('a', linkProps('/lookup', { active: isActive('/lookup') }), 'Lookup'),
        h('a', linkProps('/community', { active: isActive('/community') }), 'Community'),
        h('a', linkProps('/how-it-works', { active: isActive('/how-it-works') }), 'How it works')
      ),
      h(
        'div',
        { class: 'app-topbar__actions' },
        ThemeToggle(),
        signedIn && user
          ? h(
              'a',
              { ...linkProps(target.href, { className: 'app-account-link', active: isActive(target.href) }), 'aria-label': `${target.label} (${user.displayName})` },
              Avatar({ name: user.displayName, size: 'sm' }),
              h('span', { class: 'app-account-link__text' }, target.label)
            )
          : h('a', linkProps('/signin', { className: 'btn btn--primary btn--sm', active: isActive('/signin') }), 'Sign in')
      )
    )
  );
}

/** Footer for the Marketing and App layouts. */
export function Footer() {
  return h(
    'footer',
    { class: 'app-footer' },
    h(
      'div',
      { class: 'container app-footer__inner' },
      h('span', {}, '© Vouch. Sample preview. Nothing is saved.'),
      h(
        'nav',
        { class: 'app-footer__links', 'aria-label': 'Footer' },
        h('a', { href: '/privacy' }, 'Privacy'),
        h('a', { href: '/terms' }, 'Terms'),
        h('a', linkProps('/rules'), 'Rules')
      )
    )
  );
}

/**
 * Mobile bottom tab bar. Hidden on desktop by CSS.
 * @param {{ href: string, label: string, active?: boolean }[]} items
 */
export function BottomTabs(items = []) {
  return h(
    'nav',
    { class: 'bottom-tabs', 'aria-label': 'Bottom navigation' },
    ...items.map((item) =>
      h('a', linkProps(item.href, { active: item.active, className: 'bottom-tabs__item' }), h('span', { class: 'bottom-tabs__label' }, item.label))
    )
  );
}

/** Bottom tabs for the App layout, based on the dev role. */
export function appTabs(active = '') {
  const { role, signedIn } = useSession();
  const target = accountTarget(role, signedIn);
  return [
    { href: '/lookup', label: 'Lookup', active: active === '/lookup' || active.startsWith('/seller/') },
    { href: '/community', label: 'Community', active: active === '/community' || active.startsWith('/community/') },
    { href: target.href, label: target.label, active: active === target.href || active.startsWith(`${target.href}/`) },
  ];
}

/** Compact top bar for the Account and Admin layouts: logo and avatar menu link. */
export function ShellTopbar({ staff = false } = {}) {
  const { user } = useSession();
  const name = user ? user.displayName : 'Sample User';
  return h(
    'header',
    { class: 'app-topbar app-topbar--shell' },
    h(
      'div',
      { class: 'container app-topbar__inner' },
      h('div', { class: 'app-topbar__left' }, Logo(), staff ? h('span', { class: 'staff-label' }, 'Staff area') : null),
      h(
        'div',
        { class: 'app-topbar__actions' },
        ThemeToggle(),
        h('span', { class: 'app-user-chip' }, Avatar({ name, size: 'sm' }), h('span', { class: 'app-user-chip__name' }, name))
      )
    )
  );
}
