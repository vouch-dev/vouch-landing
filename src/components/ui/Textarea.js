// Textarea. Usage: Textarea({ id: 'note', rows: 4, placeholder: 'Tell us what happened' })

import { h } from './dom.js';

/**
 * @typedef {Object} TextareaProps
 * @property {string} [id]
 * @property {string} [name]
 * @property {number} [rows]
 * @property {string} [placeholder]
 * @property {string} [value]
 * @property {boolean} [disabled]
 * @property {boolean} [invalid]
 * @property {string} [describedBy]
 * @property {string} [label]  Visually hidden label when no FormField is used.
 * @property {(event: Event) => void} [onInput]
 */

/**
 * @param {TextareaProps} props
 * @returns {HTMLTextAreaElement}
 */
export function Textarea({
  id,
  name,
  rows = 4,
  placeholder,
  value = '',
  disabled = false,
  invalid = false,
  describedBy,
  label,
  onInput,
} = {}) {
  return h('textarea', {
    class: `input textarea${invalid ? ' is-invalid' : ''}`,
    id,
    name,
    rows,
    placeholder,
    value,
    disabled,
    'aria-invalid': invalid ? 'true' : null,
    'aria-describedby': describedBy,
    'aria-label': label,
    onInput,
  });
}

export default Textarea;
