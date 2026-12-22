// FormField. Usage: FormField({ id: 'email', label: 'Email', hint: 'We send a link.', children: Input({ id: 'email' }) })
// Wires label, hint and error ids to the control with aria-describedby and aria-invalid.

import { h } from './dom.js';

/**
 * @typedef {Object} FormFieldProps
 * @property {string} id
 * @property {string} label
 * @property {string} [hint]
 * @property {string} [error]      Shows the error message and marks the control invalid.
 * @property {boolean} [required]
 * @property {boolean} [optional]  Shows "(optional)" after the label.
 * @property {HTMLElement} [children]  The control element.
 * @property {Node} [action]       Optional right-side label content.
 */

/**
 * @param {FormFieldProps} props
 * @returns {HTMLDivElement}
 */
export function FormField({ id, label, hint, error, required = false, optional = false, children, action } = {}) {
  const hintId = hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || null;

  if (children) {
    if ('setAttribute' in children) {
      if (describedBy) children.setAttribute('aria-describedby', describedBy);
      if (error) {
        children.setAttribute('aria-invalid', 'true');
        children.classList.add('is-invalid');
      } else {
        children.removeAttribute('aria-invalid');
        children.classList.remove('is-invalid');
      }
      if (id && !children.id) children.id = id;
    }
  }

  return h(
    'div',
    { class: `field${error ? ' is-invalid' : ''}` },
    h(
      'div',
      { class: 'field__top' },
      h(
        'label',
        { class: 'field__label', for: id },
        label,
        required ? h('span', { class: 'field__required', 'aria-hidden': 'true' }, ' *') : null,
        optional ? h('span', { class: 'field__optional' }, ' (optional)') : null
      ),
      action ? h('span', { class: 'field__action' }, action) : null
    ),
    children,
    hint ? h('p', { class: 'field__hint', id: hintId }, hint) : null,
    error ? h('p', { class: 'field__error', id: errorId, role: 'alert' }, error) : null
  );
}

export default FormField;
