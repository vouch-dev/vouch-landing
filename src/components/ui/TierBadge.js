// TierBadge. Usage: TierBadge({ tier: 'gold' })
// Tier colors come from tokens (--tier-*-bg / --tier-*-ink).

import { h } from './dom.js';

const LABELS = {
  unverified: 'Unverified',
  verified: 'Verified',
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
};

/**
 * @typedef {Object} TierBadgeProps
 * @property {'unverified'|'verified'|'bronze'|'silver'|'gold'} tier
 */

/**
 * @param {TierBadgeProps} props
 * @returns {HTMLSpanElement}
 */
export function TierBadge({ tier = 'unverified' } = {}) {
  return h(
    'span',
    { class: `badge tier-badge tier-badge--${tier}`, 'data-tier': tier },
    h('span', { class: 'tier-badge__dot', 'aria-hidden': 'true' }),
    LABELS[tier] || tier
  );
}

export default TierBadge;
