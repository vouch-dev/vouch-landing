// StatusDot. Usage: StatusDot({ status: 'ok', label: 'Active' })

import { h } from './dom.js';

/**
 * @typedef {Object} StatusDotProps
 * @property {'ok'|'danger'|'warn'|'muted'|'accent'} [status]
 * @property {string} [label]
 * @property {boolean} [pulse]
 */

/**
 * @param {StatusDotProps} props
 * @returns {HTMLSpanElement}
 */
export function StatusDot({ status = 'muted', label = '', pulse = false } = {}) {
  return h(
    'span',
    { class: `status-dot status-dot--${status}${pulse ? ' is-pulse' : ''}` },
    h('span', { class: 'status-dot__dot', 'aria-hidden': 'true' }),
    label ? h('span', { class: 'status-dot__label' }, label) : null
  );
}

export default StatusDot;
