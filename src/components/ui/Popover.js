// Popover. Usage: Popover({ label: 'What this badge means', title: 'Gold tier', children: [...] })
// Trigger button with aria-expanded and aria-controls. Esc and outside clicks close it.

import { h, uid } from './dom.js';

/**
 * @typedef {Object} PopoverProps
 * @property {string} label        Trigger text.
 * @property {string} title        Panel heading.
 * @property {Node|Node[]} [children]
 * @property {'start'|'end'} [align]
 */

/**
 * @param {PopoverProps} props
 * @returns {HTMLDivElement}
 */
export function Popover({ label, title, children, align = 'start' } = {}) {
  const panelId = uid('popover');
  let open = false;

  const trigger = h(
    'button',
    {
      class: 'popover__trigger',
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': panelId,
      'aria-haspopup': 'dialog',
    },
    h('span', { class: 'popover__icon', 'aria-hidden': 'true' }, '?'),
    label
  );

  const panel = h(
    'div',
    {
      class: `popover__panel popover__panel--${align}`,
      id: panelId,
      role: 'dialog',
      'aria-label': title,
      hidden: true,
    },
    h(
      'div',
      { class: 'popover__head' },
      h('strong', { class: 'popover__title' }, title),
      h(
        'button',
        { class: 'icon-btn icon-btn--ghost popover__close', type: 'button', 'aria-label': 'Close', onClick: () => close(true) },
        '✕'
      )
    ),
    h('div', { class: 'popover__body' }, children)
  );

  const root = h('div', { class: 'popover' }, trigger, panel);

  function onDocClick(event) {
    if (open && !root.contains(event.target)) close(false);
  }
  function onKeydown(event) {
    if (open && event.key === 'Escape') {
      event.stopPropagation();
      close(true);
    }
  }

  function show() {
    open = true;
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeydown);
  }
  function close(returnFocus = false) {
    if (!open) return;
    open = false;
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', onDocClick);
    document.removeEventListener('keydown', onKeydown);
    if (returnFocus) trigger.focus();
  }

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    if (open) close(false);
    else show();
  });

  root.closePopover = () => close(false);
  return root;
}

export default Popover;
