// StatCard. Usage: StatCard({ label: 'Deliveries', value: '214', hint: 'Confirmed' })

import { h } from './dom.js';

/**
 * @typedef {Object} StatCardProps
 * @property {string} label
 * @property {string|number} value
 * @property {string} [hint]
 * @property {'neutral'|'ok'|'danger'} [tone]
 */

/**
 * @param {StatCardProps} props
 * @returns {HTMLDivElement}
 */
export function StatCard({ label, value, hint, tone = 'neutral' } = {}) {
  return h(
    'div',
    { class: `stat-card stat-card--${tone}` },
    h('span', { class: 'stat-card__label' }, label),
    h('strong', { class: 'stat-card__value' }, value),
    hint ? h('span', { class: 'stat-card__hint' }, hint) : null
  );
}

export default StatCard;
