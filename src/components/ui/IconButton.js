// IconButton. Usage: IconButton({ label: 'Close', icon: '×', onClick })
// label is required: it becomes the aria-label.

import { h } from './dom.js';

/**
 * @typedef {Object} IconButtonProps
 * @property {string} label   Accessible name (required).
 * @property {string|Node} [icon]
 * @property {'ghost'|'secondary'|'danger'} [variant]
 * @property {boolean} [disabled]
 * @property {boolean} [pressed]
 * @property {(event: MouseEvent) => void} [onClick]
 */

/**
 * @param {IconButtonProps} props
 * @returns {HTMLButtonElement}
 */
export function IconButton({ label, icon = '•', variant = 'ghost', disabled = false, pressed, onClick } = {}) {
  if (!label) throw new Error('IconButton needs a label (aria-label).');
  return h(
    'button',
    {
      class: `icon-btn icon-btn--${variant}`,
      type: 'button',
      'aria-label': label,
      title: label,
      disabled,
      'aria-pressed': pressed == null ? null : String(pressed),
      onClick,
    },
    icon
  );
}

export default IconButton;
