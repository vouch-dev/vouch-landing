// RadioCard. Usage: RadioCard({ name: 'role', value: 'buyer', title: 'Buyer', description: 'I want to check sellers' })

import { h } from './dom.js';

/**
 * @typedef {Object} RadioCardProps
 * @property {string} name
 * @property {string} value
 * @property {string} title
 * @property {string} [description]
 * @property {boolean} [checked]
 * @property {boolean} [disabled]
 * @property {string} [id]
 * @property {(event: Event) => void} [onChange]
 */

/**
 * @param {RadioCardProps} props
 * @returns {HTMLLabelElement}
 */
export function RadioCard({ name, value, title, description, checked = false, disabled = false, id, onChange } = {}) {
  return h(
    'label',
    { class: `radio-card${disabled ? ' is-disabled' : ''}`, for: id },
    h('input', { type: 'radio', id, name, value, checked, disabled, onChange }),
    h(
      'span',
      { class: 'radio-card__body' },
      h('span', { class: 'radio-card__mark', 'aria-hidden': 'true' }),
      h(
        'span',
        { class: 'radio-card__text' },
        h('span', { class: 'radio-card__title' }, title),
        description ? h('span', { class: 'radio-card__desc' }, description) : null
      )
    )
  );
}

export default RadioCard;
