// Badge. Usage: Badge({ label: 'Verified purchase', tone: 'ok' })

import { h } from './dom.js';

/**
 * @typedef {Object} BadgeProps
 * @property {string} label
 * @property {'neutral'|'accent'|'ok'|'danger'|'warn'|'gold'|'silver'|'bronze'|'verified'|'unverified'} [tone]
 * @property {boolean} [dot]  Show a small dot before the label.
 */

/**
 * @param {BadgeProps} props
 * @returns {HTMLSpanElement}
 */
export function Badge({ label, tone = 'neutral', dot = false } = {}) {
  return h(
    'span',
    { class: `badge badge--${tone}` },
    dot ? h('span', { class: 'badge__dot', 'aria-hidden': 'true' }) : null,
    label
  );
}

export default Badge;
