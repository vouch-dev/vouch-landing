// Card and Panel. Usage: Card({ title: 'Recent orders', children: [...] })
// Panel is the larger container with more padding (radius 22).

import { h } from './dom.js';

/**
 * @typedef {Object} CardProps
 * @property {string} [title]
 * @property {2|3|4} [headingLevel]  Heading tag for the title. Defaults to 2.
 * @property {string} [description]
 * @property {Node|Node[]} [children]
 * @property {Node|Node[]} [footer]
 * @property {Node} [action]     Header right side.
 * @property {'card'|'panel'} [kind]
 * @property {boolean} [hover]   Hover lift for clickable cards.
 * @property {string} [className]
 */

/**
 * @param {CardProps} props
 * @returns {HTMLElement}
 */
export function Card({ title, headingLevel = 2, description, children, footer, action, kind = 'card', hover = false, className = '' } = {}) {
  const tag = kind === 'panel' ? 'section' : 'div';
  const titleTag = `h${headingLevel}`;
  const head = title || description || action;
  return h(
    tag,
    { class: `${kind}${hover ? ' is-hoverable' : ''}${className ? ` ${className}` : ''}` },
    head
      ? h(
          'div',
          { class: `${kind}__head` },
          h(
            'div',
            {},
            title ? h(titleTag, { class: `${kind}__title` }, title) : null,
            description ? h('p', { class: `${kind}__desc` }, description) : null
          ),
          action || null
        )
      : null,
    children ? h('div', { class: `${kind}__body` }, children) : null,
    footer ? h('div', { class: `${kind}__footer` }, footer) : null
  );
}

/**
 * @param {CardProps} props
 * @returns {HTMLElement}
 */
export function Panel(props = {}) {
  return Card({ ...props, kind: 'panel' });
}

export default Card;
