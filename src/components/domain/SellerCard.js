// SellerCard. Usage: SellerCard({ seller })
// Lookup result card with a trust summary and bars that animate to the seller's numbers.
// When the card is replaced by another seller, the new bars grow from 0 to their value.

import { h } from '../ui/dom.js';
import { TierBadge } from '../ui/TierBadge.js';
import { StatusDot } from '../ui/StatusDot.js';
import { Button } from '../ui/Button.js';
import { sellerStatus, tierProgress } from '../../lib/tiers.js';

/**
 * @param {{ seller: import('../../lib/types.js').Seller }} props
 * @returns {HTMLElement}
 */
export function SellerCard({ seller }) {
  const status = sellerStatus(seller);
  const progress = tierProgress(seller);
  const href = `/seller/${encodeURIComponent(seller.handle)}`;

  const bars = [
    { label: 'Confirmed independently by buyers', value: seller.independentShare, pct: seller.independentShare, tone: 'accent', tooltip: 'Confirmations that were not prompted by the seller.' },
    { label: 'Low dispute rate', value: `${seller.disputeRate}% disputed`, pct: Math.max(0, 100 - seller.disputeRate * 10), tone: seller.disputeRate >= 5 ? 'danger' : 'ok' },
    { label: `Towards ${progress.next || 'top tier'}`, value: `${progress.current} / ${progress.needed}`, pct: progress.pct, tone: 'gold' },
  ];

  const barEls = bars.map((bar) =>
    h(
      'div',
      { class: `trust-bar trust-bar--${bar.tone}` },
      h(
        'div',
        { class: 'trust-bar__top' },
        h('span', { class: 'trust-bar__label', title: bar.tooltip || '' }, bar.label),
        h('span', { class: 'trust-bar__value' }, bar.value)
      ),
      h(
        'div',
        { class: 'trust-bar__track', 'aria-hidden': 'true' },
        h('div', { class: 'trust-bar__fill', 'data-pct': String(bar.pct), style: { width: '0%' } })
      )
    )
  );

  const card = h(
    'article',
    { class: 'result-card', 'aria-label': `Sample record for @${seller.handle}` },
    h(
      'div',
      { class: 'result-card__head' },
      h('div', { class: 'result-card__status' }, StatusDot({ status: status.tone, label: status.label })),
      TierBadge({ tier: seller.tier })
    ),
    h('h2', { class: 'result-card__handle' }, `@${seller.handle}`),
    h('p', { class: 'result-card__meta' }, `${seller.category} · Sample seller`),
    h(
      'dl',
      { class: 'result-card__stats' },
      h('div', {}, h('dt', {}, 'Deliveries'), h('dd', {}, seller.confirmedDeliveries.toLocaleString('en-IN'))),
      h('div', {}, h('dt', {}, 'Independent'), h('dd', {}, `${seller.independentShare}%`)),
      h('div', {}, h('dt', {}, 'Disputes'), h('dd', {}, `${seller.disputeRate}%`)),
      h('div', {}, h('dt', {}, 'Open'), h('dd', {}, String(seller.openDisputes)))
    ),
    h('div', { class: 'result-card__bars' }, ...barEls),
    h(
      'div',
      { class: 'result-card__actions' },
      h('a', { class: 'btn btn--primary', href, 'data-link': '' }, 'View full profile'),
      h('a', { class: 'btn btn--secondary', href: `${href}/report`, 'data-link': '' }, 'Report this seller')
    )
  );

  // Grow the bars after the card is in the page. Motion runs on a state change only.
  // Cancel any stuck transition, then set the final width so it always lands exactly.
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => {
    for (const fill of card.querySelectorAll('.trust-bar__fill')) {
      fill.getAnimations().forEach((animation) => animation.cancel());
      fill.style.width = `${fill.dataset.pct}%`;
    }
  }, reduceMotion ? 0 : 50);
  // Make sure the bars land on their final values even if a transition is paused.
  setTimeout(() => {
    for (const fill of card.querySelectorAll('.trust-bar__fill')) {
      fill.getAnimations().forEach((animation) => animation.cancel());
    }
  }, 400);

  return card;
}

export default SellerCard;
