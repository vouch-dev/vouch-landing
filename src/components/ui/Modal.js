// Modal. Usage:
//   const modal = Modal({ title: 'Coming soon', description: '...', actions: [...] })
//   modal.open(); modal.close()
// Uses native <dialog> for focus containment. Esc closes.

import { h, uid } from './dom.js';

/**
 * @typedef {Object} ModalProps
 * @property {string} title
 * @property {string} [description]
 * @property {Node|Node[]} [content]
 * @property {Node|Node[]} [actions]
 * @property {() => void} [onClose]
 */

/**
 * @param {ModalProps} props
 * @returns {{ el: HTMLDialogElement, open: () => void, close: () => void }}
 */
export function Modal({ title, description, content, actions, onClose } = {}) {
  const titleId = uid('modal-title');
  const dialog = h('dialog', { class: 'modal', 'aria-labelledby': titleId });

  dialog.append(
    h(
      'div',
      { class: 'modal__panel' },
      h(
        'div',
        { class: 'modal__head' },
        h('h2', { class: 'modal__title', id: titleId }, title),
        h(
          'button',
          { class: 'icon-btn icon-btn--ghost', type: 'button', 'aria-label': 'Close', onClick: () => dialog.close() },
          '✕'
        )
      ),
      description ? h('p', { class: 'modal__desc' }, description) : null,
      content ? h('div', { class: 'modal__body' }, content) : null,
      actions ? h('div', { class: 'modal__actions' }, actions) : null
    )
  );

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (onClose) onClose();
  });

  function open() {
    document.body.append(dialog);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function close() {
    if (dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  }

  return { el: dialog, open, close };
}

export default Modal;
