// Marketing layout: top bar, page content, footer.

import { h } from '../components/ui/dom.js';
import { Topbar, Footer } from './nav.js';

/**
 * @param {{ content: Node, active?: string }} props
 * @returns {HTMLElement}
 */
export function MarketingLayout({ content, active = '' }) {
  return h(
    'div',
    { class: 'layout layout--marketing' },
    Topbar({ active }),
    h('main', { id: 'main', class: 'container page-container' }, content),
    Footer()
  );
}
