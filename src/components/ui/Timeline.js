// Timeline. Usage: Timeline({ items: [{ title: 'Report filed', meta: '12 Dec', state: 'done' }] })

import { h } from './dom.js';

/**
 * @typedef {Object} TimelineItem
 * @property {string} title
 * @property {string} [meta]
 * @property {string} [description]
 * @property {'done'|'current'|'todo'|'danger'} [state]
 *
 * @typedef {Object} TimelineProps
 * @property {TimelineItem[]} items
 */

/**
 * @param {TimelineProps} props
 * @returns {HTMLOListElement}
 */
export function Timeline({ items = [] } = {}) {
  return h(
    'ol',
    { class: 'timeline' },
    ...items.map((item) =>
      h(
        'li',
        { class: `timeline__item timeline__item--${item.state || 'todo'}` },
        h('span', { class: 'timeline__dot', 'aria-hidden': 'true' }),
        h(
          'div',
          { class: 'timeline__body' },
          h(
            'div',
            { class: 'timeline__head' },
            h('span', { class: 'timeline__title' }, item.title),
            item.meta ? h('span', { class: 'timeline__meta' }, item.meta) : null
          ),
          item.description ? h('p', { class: 'timeline__desc' }, item.description) : null
        )
      )
    )
  );
}

export default Timeline;
