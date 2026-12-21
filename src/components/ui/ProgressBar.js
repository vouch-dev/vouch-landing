// ProgressBar. Usage: ProgressBar({ value: 45, label: 'Progress to Silver' })

import { h } from './dom.js';

/**
 * @typedef {Object} ProgressBarProps
 * @property {number} value
 * @property {number} [max]
 * @property {string} [label]
 * @property {boolean} [showValue]
 * @property {'accent'|'ok'|'gold'} [tone]
 */

/**
 * @param {ProgressBarProps} props
 * @returns {HTMLDivElement}
 */
export function ProgressBar({ value = 0, max = 100, label, showValue = false, tone = 'accent' } = {}) {
  const clamped = Math.max(0, Math.min(max, value));
  const pct = max > 0 ? Math.round((clamped / max) * 100) : 0;
  return h(
    'div',
    { class: `progress progress--${tone}` },
    label || showValue
      ? h(
          'div',
          { class: 'progress__top' },
          label ? h('span', { class: 'progress__label' }, label) : h('span', {}),
          showValue ? h('span', { class: 'progress__value' }, `${pct}%`) : null
        )
      : null,
    h(
      'div',
      {
        class: 'progress__track',
        role: 'progressbar',
        'aria-valuenow': String(clamped),
        'aria-valuemin': '0',
        'aria-valuemax': String(max),
        'aria-label': label || 'Progress',
      },
      h('div', { class: 'progress__bar', style: { width: `${pct}%` } })
    )
  );
}

export default ProgressBar;
