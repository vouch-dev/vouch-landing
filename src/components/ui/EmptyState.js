// EmptyState. Usage: EmptyState({ title: 'No record yet', description: '...', actionLabel: 'Try a sample' })

import { h } from './dom.js';

/**
 * @typedef {Object} EmptyStateProps
 * @property {Node|string} [icon]
 * @property {string} title
 * @property {string} [description]
 * @property {string} [actionLabel]
 * @property {(event: MouseEvent) => void} [onAction]
 */

/**
 * @param {EmptyStateProps} props
 * @returns {HTMLDivElement}
 */
export function EmptyState({ icon = '◎', title, description, actionLabel, onAction } = {}) {
  return h(
    'div',
    { class: 'empty-state' },
    h('div', { class: 'empty-state__icon', 'aria-hidden': 'true' }, icon),
    h('h3', { class: 'empty-state__title' }, title),
    description ? h('p', { class: 'empty-state__desc' }, description) : null,
    actionLabel
      ? h('button', { class: 'btn btn--secondary btn--sm', type: 'button', onClick: onAction }, actionLabel)
      : null
  );
}

export default EmptyState;
