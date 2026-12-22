// App layout: top bar, content max-width 1120px, optional right rail, mobile bottom tabs.

import { h } from '../components/ui/dom.js';
import { Topbar, Footer, BottomTabs, appTabs } from './nav.js';

/**
 * @param {{ content: Node, rail?: Node|null, active?: string }} props
 * @returns {HTMLElement}
 */
export function AppLayout({ content, rail = null, active = '' }) {
  const body = rail
    ? h(
        'div',
        { class: 'app-grid' },
        h('div', { class: 'app-grid__main' }, content),
        h('aside', { class: 'app-rail', 'aria-label': 'Side information' }, rail)
      )
    : content;

  return h(
    'div',
    { class: 'layout layout--app' },
    Topbar({ active }),
    h('main', { id: 'main', class: 'container page-container' }, body),
    Footer(),
    BottomTabs(appTabs(active))
  );
}
