// Banner. Usage: Banner({ message: 'You have 1 dispute to answer', tone: 'warn', actionLabel: 'Reply' })
// Not dismissible by default. Sheet banner variant: { sheet: true }.

import { h } from './dom.js';
import { IconButton } from './IconButton.js';

/**
 * @typedef {Object} BannerProps
 * @property {string} message
 * @property {'info'|'ok'|'warn'|'danger'} [tone]
 * @property {string} [actionLabel]
 * @property {() => void} [onAction]
 * @property {boolean} [dismissible]
 * @property {() => void} [onDismiss]
 */

/**
 * @param {BannerProps} props
 * @returns {HTMLDivElement}
 */
export function Banner({ message, tone = 'info', actionLabel, onAction, dismissible = false, onDismiss } = {}) {
  let el;
  el = h(
    'div',
    { class: `banner banner--${tone}`, role: tone === 'danger' ? 'alert' : 'status' },
    h('span', { class: 'banner__msg' }, message),
    actionLabel
      ? h('button', { class: 'banner__action', type: 'button', onClick: onAction }, actionLabel)
      : null,
    dismissible
      ? IconButton({
          label: 'Dismiss',
          icon: '✕',
          variant: 'ghost',
          onClick: () => {
            el.remove();
            if (onDismiss) onDismiss();
          },
        })
      : null
  );
  return el;
}

export default Banner;
