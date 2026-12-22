// Button. Usage: Button({ label: 'Save', variant: 'primary', onClick })

import { h } from './dom.js';

/**
 * @typedef {Object} ButtonProps
 * @property {string} [label]
 * @property {'primary'|'secondary'|'ghost'|'danger'} [variant]
 * @property {'md'|'sm'} [size]
 * @property {'button'|'submit'|'reset'} [type]
 * @property {boolean} [disabled]
 * @property {boolean} [loading]  Shows a spinner and blocks clicks.
 * @property {boolean} [full]     Full width.
 * @property {string} [ariaLabel]
 * @property {Node} [icon]
 * @property {(event: MouseEvent) => void} [onClick]
 */

/**
 * @param {ButtonProps} props
 * @returns {HTMLButtonElement}
 */
export function Button({
  label = '',
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  full = false,
  ariaLabel,
  icon,
  onClick,
} = {}) {
  const btn = h(
    'button',
    {
      class: `btn btn--${variant}${size === 'sm' ? ' btn--sm' : ''}${full ? ' btn--full' : ''}${loading ? ' is-loading' : ''}`,
      type,
      disabled: disabled || loading,
      'aria-label': ariaLabel,
      'aria-busy': loading ? 'true' : null,
      onClick: (event) => {
        if (disabled || loading) return;
        if (onClick) onClick(event);
      },
    },
    loading ? h('span', { class: 'btn__spinner', 'aria-hidden': 'true' }) : null,
    icon ? h('span', { class: 'btn__icon', 'aria-hidden': 'true' }, icon) : null,
    label ? h('span', { class: 'btn__label' }, label) : null
  );
  return btn;
}

export default Button;
