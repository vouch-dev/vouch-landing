// Pagination. Usage: Pagination({ page: 1, pages: 5, onChange: (p) => ... })

import { h } from './dom.js';

/**
 * @typedef {Object} PaginationProps
 * @property {number} page   One-based current page.
 * @property {number} pages  Total pages.
 * @property {(page: number) => void} [onChange]
 * @property {string} [ariaLabel]
 */

/** Build a short page list with ellipses: [1, '…', 4, 5, 6, '…', 12] */
function pageList(page, pages) {
  const wanted = new Set([1, pages, page - 1, page, page + 1]);
  const nums = [...wanted].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = [];
  let prev = 0;
  for (const n of nums) {
    if (n - prev > 1) out.push('…');
    out.push(n);
    prev = n;
  }
  return out;
}

/**
 * @param {PaginationProps} props
 * @returns {HTMLElement}
 */
export function Pagination({ page = 1, pages = 1, onChange, ariaLabel = 'Pagination' } = {}) {
  const nav = h('nav', { class: 'pagination', 'aria-label': ariaLabel });
  const btn = (label, target, extra = {}) =>
    h(
      'button',
      {
        class: `pagination__btn${extra.current ? ' is-current' : ''}`,
        type: 'button',
        'aria-label': extra.ariaLabel || null,
        'aria-current': extra.current ? 'page' : null,
        disabled: extra.disabled || false,
        onClick: () => onChange && onChange(target),
      },
      label
    );

  nav.append(btn('←', page - 1, { disabled: page <= 1, ariaLabel: 'Previous page' }));
  for (const item of pageList(page, pages)) {
    if (item === '…') nav.append(h('span', { class: 'pagination__gap', 'aria-hidden': 'true' }, '…'));
    else nav.append(btn(String(item), item, { current: item === page }));
  }
  nav.append(btn('→', page + 1, { disabled: page >= pages, ariaLabel: 'Next page' }));
  return nav;
}

export default Pagination;
