// Account layout for buyer and seller areas.
// Sidebar on desktop (bottom tab bar under 768px), avatar top bar, page slot.

import { h } from '../components/ui/dom.js';
import { ShellTopbar, BottomTabs } from './nav.js';

const BUYER_ITEMS = [
  { href: '/account', label: 'Overview' },
  { href: '/account/confirmations', label: 'Confirmations' },
  { href: '/account/reports', label: 'Reports' },
  { href: '/account/settings', label: 'Settings' },
];

const SELLER_ITEMS = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/dashboard/onboarding', label: 'Onboarding' },
  { href: '/dashboard/orders', label: 'Orders' },
  { href: '/dashboard/disputes', label: 'Disputes' },
  { href: '/dashboard/profile', label: 'Profile' },
];

/**
 * @param {{ variant?: 'buyer'|'seller', content: Node, active?: string }} props
 * @returns {HTMLElement}
 */
export function AccountLayout({ variant = 'buyer', content, active = '' }) {
  const items = (variant === 'seller' ? SELLER_ITEMS : BUYER_ITEMS).map((item) => ({
    ...item,
    active: active === item.href || active.startsWith(`${item.href}/`),
  }));

  return h(
    'div',
    { class: 'layout layout--account' },
    ShellTopbar(),
    h(
      'div',
      { class: 'shell' },
      h(
        'nav',
        { class: 'shell__sidebar', 'aria-label': variant === 'seller' ? 'Seller sections' : 'Buyer sections' },
        ...items.map((item) => h('a', { href: item.href, class: `shell__link${item.active ? ' is-active' : ''}`, 'data-link': '', 'aria-current': item.active ? 'page' : null }, item.label))
      ),
      h('main', { id: 'main', class: 'shell__main' }, content)
    ),
    BottomTabs(items.map((item) => ({ href: item.href, label: item.label, active: item.active })))
  );
}
