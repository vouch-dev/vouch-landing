// Input. Usage: Input({ id: 'email', type: 'email', placeholder: 'you@example.com' })

import { h } from './dom.js';

/**
 * @typedef {Object} InputProps
 * @property {string} [id]
 * @property {string} [name]
 * @property {string} [type]
 * @property {string} [placeholder]
 * @property {string} [value]
 * @property {boolean} [disabled]
 * @property {boolean} [readOnly]
 * @property {boolean} [invalid]
 * @property {string} [describedBy]
 * @property {string} [label]  Visually hidden label when no FormField is used.
 * @property {(event: Event) => void} [onInput]
 */

/**
 * @param {InputProps} props
 * @returns {HTMLInputElement}
 */
export function Input({
  id,
  name,
  type = 'text',
  placeholder,
  value = '',
  disabled = false,
  readOnly = false,
  invalid = false,
  describedBy,
  label,
  onInput,
} = {}) {
  const input = h('input', {
    class: `input${invalid ? ' is-invalid' : ''}`,
    id,
    name,
    type,
    placeholder,
    value,
    disabled,
    readOnly,
    'aria-invalid': invalid ? 'true' : null,
    'aria-describedby': describedBy,
    'aria-label': label,
    onInput,
  });
  return input;
}

export default Input;
