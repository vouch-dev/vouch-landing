// Skeleton. Usage: Skeleton({ lines: 3 }) or Skeleton({ width: 120, height: 20 })

import { h } from './dom.js';

/**
 * @typedef {Object} SkeletonProps
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [lines]     Render this many text lines.
 * @property {boolean} [circle]
 */

/**
 * @param {SkeletonProps} props
 * @returns {HTMLDivElement}
 */
export function Skeleton({ width, height = 16, lines = 0, circle = false } = {}) {
  if (lines > 1) {
    const wrap = h('div', { class: 'skeleton-stack', 'aria-hidden': 'true' });
    for (let i = 0; i < lines; i += 1) {
      wrap.append(
        h('div', {
          class: 'skeleton',
          style: { height: `${height}px`, width: i === lines - 1 ? '65%' : width ? `${width}px` : '100%' },
        })
      );
    }
    return wrap;
  }
  const style = circle
    ? { width: `${height}px`, height: `${height}px`, borderRadius: '50%' }
    : { height: `${height}px`, width: width ? `${width}px` : '100%' };
  return h('div', { class: 'skeleton', 'aria-hidden': 'true', style });
}

export default Skeleton;
