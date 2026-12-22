// Auth layout: centered card 400px wide, logo above, no navigation.

import { h } from '../components/ui/dom.js';
import { Logo } from './nav.js';

/**
 * @param {{ content: Node }} props
 * @returns {HTMLElement}
 */
export function AuthLayout({ content }) {
  return h(
    'div',
    { class: 'layout layout--auth' },
    h(
      'main',
      { id: 'main', class: 'auth-wrap' },
      h('div', { class: 'auth-card' }, h('div', { class: 'auth-card__logo' }, Logo()), content)
    )
  );
}
