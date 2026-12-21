// Drawer. Usage:
//   const drawer = Drawer({ title: 'Add order', content: [...], footer: [...] })
//   drawer.open(); drawer.close()
// Esc closes. Focus moves to the panel on open and returns to the trigger on close.

import { h, uid } from './dom.js';

/**
 * @typedef {Object} DrawerProps
 * @property {string} title
 * @property {string} [description]
 * @property {Node|Node[]} [content]
 * @property {Node|Node[]} [footer]
 * @property {string} [side]  'right' (default) or 'left'.
 * @property {() => void} [onClose]
 */

/**
 * @param {DrawerProps} props
 * @returns {{ el: HTMLElement, open: () => void, close: () => void, isOpen: () => boolean }}
 */
export function Drawer({ title, description, content, footer, side = 'right', onClose } = {}) {
  const titleId = uid('drawer-title');
  let lastFocus = null;
  let opened = false;

  const panel = h(
    'div',
    {
      class: `drawer__panel drawer__panel--${side}`,
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': titleId,
      tabindex: '-1',
    },
    h(
      'div',
      { class: 'drawer__head' },
      h(
        'div',
        {},
        h('h2', { class: 'drawer__title', id: titleId }, title),
        description ? h('p', { class: 'drawer__desc' }, description) : null
      ),
      h(
        'button',
        { class: 'icon-btn icon-btn--ghost', type: 'button', 'aria-label': 'Close', onClick: () => close() },
        '✕'
      )
    ),
    content ? h('div', { class: 'drawer__body' }, content) : null,
    footer ? h('div', { class: 'drawer__footer' }, footer) : null
  );

  const el = h(
    'div',
    {
      class: 'drawer',
      hidden: true,
      onClick: (event) => {
        if (event.target === el) close();
      },
    },
    panel
  );

  function onKeydown(event) {
    if (event.key === 'Escape') close();
    if (event.key !== 'Tab') return;
    const focusables = panel.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function open() {
    if (opened) return;
    opened = true;
    lastFocus = document.activeElement;
    el.hidden = false;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeydown);
    panel.focus();
  }

  function close() {
    if (!opened) return;
    opened = false;
    el.hidden = true;
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKeydown);
    if (lastFocus && 'focus' in lastFocus) lastFocus.focus();
    if (onClose) onClose();
  }

  return { el, open, close, isOpen: () => opened };
}

export default Drawer;
