// Minimal layout: logo only, one centered column, no navigation.
// Used by /confirm/[token] so a buyer can finish in one screen.

import { h } from '../components/ui/dom.js';
import { Logo } from './nav.js';

/**
 * @param {{ content: Node }} props
 * @returns {HTMLElement}
 */
export function MinimalLayout({ content }) {
  return h(
    'div',
    { class: 'layout layout--minimal' },
    h('header', { class: 'minimal-header' }, Logo()),
    h('main', { id: 'main', class: 'minimal-column' }, content),
    h('footer', { class: 'minimal-footer' }, h('a', { href: '/privacy' }, 'Privacy notice'))
  );
}
