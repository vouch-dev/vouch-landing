// Admin layout: same shell as Account, dark sidebar, "Staff area" label, dense content.

import { h } from '../components/ui/dom.js';
import { ShellTopbar, BottomTabs } from './nav.js';

const STAFF_ITEMS = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/reports', label: 'Reports' },
  { href: '/admin/sellers', label: 'Sellers' },
  { href: '/admin/moderation', label: 'Moderation' },
  { href: '/admin/audit', label: 'Audit' },
];

/**
 * @param {{ content: Node, active?: string }} props
 * @returns {HTMLElement}
 */
export function AdminLayout({ content, active = '' }) {
  const items = STAFF_ITEMS.map((item) => ({
    ...item,
    active: active === item.href || (item.href !== '/admin' && active.startsWith(`${item.href}/`)),
  }));

  return h(
    'div',
    { class: 'layout layout--admin' },
    ShellTopbar({ staff: true }),
    h(
      'div',
      { class: 'shell shell--admin' },
      h(
        'nav',
        { class: 'shell__sidebar shell__sidebar--admin', 'aria-label': 'Staff sections' },
        ...items.map((item) =>
          h(
            'a',
            { href: item.href, class: `shell__link${item.active ? ' is-active' : ''}`, 'data-link': '', 'aria-current': item.active ? 'page' : null },
            item.label
          )
        )
      ),
      h('main', { id: 'main', class: 'shell__main shell__main--dense' }, content)
    ),
    BottomTabs(items.map((item) => ({ href: item.href, label: item.label, active: item.active })))
  );
}
