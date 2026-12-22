// Select. Usage: Select({ id: 'cat', options: [{ value: 'fashion', label: 'Fashion' }] })

import { h } from './dom.js';

/**
 * @typedef {Object} SelectOption
 * @property {string} value
 * @property {string} label
 *
 * @typedef {Object} SelectProps
 * @property {string} [id]
 * @property {string} [name]
 * @property {SelectOption[]} options
 * @property {string} [value]
 * @property {string} [placeholder]  Adds a disabled first option.
 * @property {boolean} [disabled]
 * @property {boolean} [invalid]
 * @property {string} [describedBy]
 * @property {string} [label]  Visually hidden label when no FormField is used.
 * @property {(event: Event) => void} [onChange]
 */

/**
 * @param {SelectProps} props
 * @returns {HTMLSelectElement}
 */
export function Select({
  id,
  name,
  options = [],
  value,
  placeholder,
  disabled = false,
  invalid = false,
  describedBy,
  label,
  onChange,
} = {}) {
  const select = h('select', {
    class: `input select${invalid ? ' is-invalid' : ''}`,
    id,
    name,
    disabled,
    'aria-invalid': invalid ? 'true' : null,
    'aria-describedby': describedBy,
    'aria-label': label,
    onChange,
  });
  if (placeholder) {
    select.append(h('option', { value: '', disabled: true, selected: !value }, placeholder));
  }
  for (const opt of options) {
    select.append(h('option', { value: opt.value, selected: opt.value === value }, opt.label));
  }
  return select;
}

export default Select;
