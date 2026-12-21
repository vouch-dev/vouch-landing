// Checkbox. Usage: Checkbox({ id: 'terms', label: 'I agree to the rules' })

import { h } from './dom.js';

/**
 * @typedef {Object} CheckboxProps
 * @property {string} [id]
 * @property {string} [name]
 * @property {string} label
 * @property {string} [description]
 * @property {boolean} [checked]
 * @property {boolean} [disabled]
 * @property {boolean} [invalid]
 * @property {string} [describedBy]
 * @property {(event: Event) => void} [onChange]
 */

/**
 * @param {CheckboxProps} props
 * @returns {HTMLLabelElement}
 */
export function Checkbox({
  id,
  name,
  label,
  description,
  checked = false,
  disabled = false,
  invalid = false,
  describedBy,
  onChange,
} = {}) {
  return h(
    'label',
    { class: `checkbox${disabled ? ' is-disabled' : ''}${invalid ? ' is-invalid' : ''}`, for: id },
    h('input', {
      type: 'checkbox',
      id,
      name,
      checked,
      disabled,
      'aria-invalid': invalid ? 'true' : null,
      'aria-describedby': describedBy,
      onChange,
    }),
    h(
      'span',
      { class: 'checkbox__text' },
      h('span', { class: 'checkbox__label' }, label),
      description ? h('span', { class: 'checkbox__desc' }, description) : null
    )
  );
}

export default Checkbox;
