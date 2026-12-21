// SearchBox. Usage: SearchBox({ id: 'lookup', placeholder: '@handle', onSubmit: (value) => ... })

import { h } from './dom.js';

/**
 * @typedef {Object} SearchBoxProps
 * @property {string} [id]
 * @property {string} [label]  Accessible name.
 * @property {string} [placeholder]
 * @property {string} [value]
 * @property {string} [buttonLabel]
 * @property {(value: string) => void} [onSubmit]
 */

/**
 * @param {SearchBoxProps} props
 * @returns {HTMLFormElement}
 */
export function SearchBox({
  id = 'search',
  label = 'Search',
  placeholder = 'Search',
  value = '',
  buttonLabel = 'Search',
  onSubmit,
} = {}) {
  const input = h('input', {
    class: 'input search-box__input',
    id,
    name: id,
    type: 'search',
    placeholder,
    value,
    'aria-label': label,
    autocomplete: 'off',
  });
  const form = h(
    'form',
    {
      class: 'search-box',
      role: 'search',
      onSubmit: (event) => {
        event.preventDefault();
        if (onSubmit) onSubmit(input.value);
      },
    },
    input,
    h('button', { class: 'btn btn--primary search-box__btn', type: 'submit' }, buttonLabel)
  );
  return form;
}

export default SearchBox;
