// Avatar. Usage: Avatar({ name: 'Sample Buyer', size: 'md' })
// Initials with a deterministic pastel background per name. Dark ink keeps contrast.

import { h } from './dom.js';

const PALETTE = [
  { bg: '#E8ECFF', ink: '#1F2A66' },
  { bg: '#E4F5EA', ink: '#144A2A' },
  { bg: '#FFF0D6', ink: '#5A3B00' },
  { bg: '#FBE6E4', ink: '#6A1B14' },
  { bg: '#EFE7FB', ink: '#3F2568' },
  { bg: '#DFF3F3', ink: '#0E4747' },
];

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hash(text = '') {
  let n = 0;
  for (let i = 0; i < text.length; i += 1) n = (n * 31 + text.charCodeAt(i)) >>> 0;
  return n;
}

/**
 * @typedef {Object} AvatarProps
 * @property {string} name
 * @property {'sm'|'md'|'lg'} [size]
 */

/**
 * @param {AvatarProps} props
 * @returns {HTMLSpanElement}
 */
export function Avatar({ name = '', size = 'md' } = {}) {
  const color = PALETTE[hash(name) % PALETTE.length];
  return h(
    'span',
    {
      class: `avatar avatar--${size}`,
      role: 'img',
      'aria-label': name || 'Avatar',
      style: { background: color.bg, color: color.ink },
    },
    initials(name)
  );
}

export default Avatar;
