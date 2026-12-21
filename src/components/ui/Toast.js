// Toast. Usage: const t = Toast({ message: 'Saved', tone: 'ok' }); document.body.append(t.el)
// Or use showToast(message, options) to auto-dismiss.

import { h } from './dom.js';

/**
 * @typedef {Object} ToastProps
 * @property {string} message
 * @property {'neutral'|'ok'|'danger'} [tone]
 * @property {number} [duration]  Auto-dismiss in ms. 0 keeps it open.
 */

/**
 * @param {ToastProps} props
 * @returns {{ el: HTMLElement, close: () => void }}
 */
export function Toast({ message, tone = 'neutral', duration = 0 } = {}) {
  let timer = null;
  const el = h(
    'div',
    { class: `toast toast--${tone}`, role: 'status', 'aria-live': 'polite' },
    h('span', { class: 'toast__msg' }, message),
    h(
      'button',
      { class: 'toast__close', type: 'button', 'aria-label': 'Dismiss', onClick: () => close() },
      '✕'
    )
  );
  function close() {
    if (timer) clearTimeout(timer);
    el.remove();
  }
  if (duration > 0) timer = setTimeout(close, duration);
  return { el, close };
}

/** Append a toast to the fixed toast stack and auto-dismiss it. */
export function showToast(message, { tone = 'neutral', duration = 3200 } = {}) {
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = h('div', { class: 'toast-stack' });
    document.body.append(stack);
  }
  const toast = Toast({ message, tone, duration });
  stack.append(toast.el);
  return toast;
}

export default Toast;
