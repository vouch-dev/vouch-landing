// ComingSoon. Usage: ComingSoon({ title: 'Reports are not live yet', description: '...' })
// Shown over a real layout when a feature flag is false.

import { h } from './dom.js';
import { Badge } from './Badge.js';

/**
 * @typedef {Object} ComingSoonProps
 * @property {string} [badge]
 * @property {string} title
 * @property {string} [description]
 */

/**
 * @param {ComingSoonProps} props
 * @returns {HTMLDivElement}
 */
export function ComingSoon({
  badge = 'Coming soon',
  title,
  description = 'This feature is not live yet. Nothing you see here is saved.',
} = {}) {
  return h(
    'div',
    { class: 'coming-soon', role: 'note' },
    Badge({ label: badge, tone: 'accent' }),
    h('h3', { class: 'coming-soon__title' }, title),
    h('p', { class: 'coming-soon__desc' }, description)
  );
}

export default ComingSoon;
