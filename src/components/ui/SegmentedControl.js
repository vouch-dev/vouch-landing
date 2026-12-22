// SegmentedControl. Usage: SegmentedControl({ name: 'lane', options: [...], value: 'discussion', onChange })
// Sliding pill look. Arrow keys move between options.

import { h } from './dom.js';

/**
 * @typedef {Object} SegmentOption
 * @property {string} value
 * @property {string} label
 *
 * @typedef {Object} SegmentedControlProps
 * @property {string} [name]
 * @property {SegmentOption[]} options
 * @property {string} value
 * @property {string} [ariaLabel]
 * @property {boolean} [disabled]
 * @property {(value: string) => void} [onChange]
 */

/**
 * @param {SegmentedControlProps} props
 * @returns {HTMLDivElement}
 */
export function SegmentedControl({ name, options = [], value, ariaLabel, disabled = false, onChange } = {}) {
  const buttons = [];
  const root = h('div', { class: 'segmented', role: 'group', 'aria-label': ariaLabel || name || 'Options' });

  function select(next, focus = false) {
    if (disabled) return;
    for (const btn of buttons) {
      const on = btn.dataset.value === next;
      btn.setAttribute('aria-pressed', String(on));
      if (on && focus) btn.focus();
    }
    if (onChange) onChange(next);
  }

  options.forEach((opt, idx) => {
    const btn = h(
      'button',
      {
        class: 'segmented__btn',
        type: 'button',
        dataset: { value: opt.value },
        'aria-pressed': String(opt.value === value),
        disabled,
        onClick: () => select(opt.value),
        onKeydown: (event) => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          let nextIdx = idx;
          if (event.key === 'ArrowRight') nextIdx = (idx + 1) % options.length;
          if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + options.length) % options.length;
          if (event.key === 'Home') nextIdx = 0;
          if (event.key === 'End') nextIdx = options.length - 1;
          select(options[nextIdx].value, true);
        },
      },
      opt.label
    );
    buttons.push(btn);
    root.append(btn);
  });

  return root;
}

export default SegmentedControl;
