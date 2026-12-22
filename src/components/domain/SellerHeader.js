// SellerHeader. Usage: SellerHeader({ seller, onShare })
// Handle, tier badge, status, "What this badge means" popover, Report and Share buttons.

import { h } from '../ui/dom.js';
import { TierBadge } from '../ui/TierBadge.js';
import { StatusDot } from '../ui/StatusDot.js';
import { Popover } from '../ui/Popover.js';
import { Button } from '../ui/Button.js';
import { TIER_LABELS } from '../../lib/format.js';
import { TIER_MEANINGS, sellerStatus } from '../../lib/tiers.js';

/**
 * @param {{ seller: import('../../lib/types.js').Seller, onShare: () => void }} props
 * @returns {HTMLElement}
 */
export function SellerHeader({ seller, onShare }) {
  const status = sellerStatus(seller);
  const meaning = TIER_MEANINGS[seller.tier];
  const profileHref = `/seller/${encodeURIComponent(seller.handle)}`;
  const reportHref = `${profileHref}/report`;

  const popover = Popover({
    label: 'What this badge means',
    title: `${TIER_LABELS[seller.tier]} tier`,
    align: 'start',
    children: [
      h('p', { class: 'popover__text' }, meaning.text),
      h('p', { class: 'popover__note' }, 'Tiers come from deliveries, time and disputes, never from a payment. Higher tiers need more confirmed deliveries, more buyers, more time and a lower dispute rate.'),
    ],
  });

  return h(
    'header',
    { class: 'seller-header' },
    h(
      'div',
      { class: 'seller-header__main' },
      h('h1', { class: 'seller-handle' }, `@${seller.handle}`),
      h(
        'div',
        { class: 'seller-header__badges' },
        TierBadge({ tier: seller.tier }),
        StatusDot({ status: status.tone, label: status.label }),
        popover
      ),
      h(
        'p',
        { class: 'seller-header__meta' },
        `${seller.category} · Active since ${seller.activeSince.slice(0, 4)} · Sample seller`
      )
    ),
    h(
      'div',
      { class: 'seller-header__actions' },
      h('a', { class: 'btn btn--secondary', href: reportHref, 'data-link': '' }, 'Report'),
      Button({ label: 'Share', variant: 'secondary', onClick: onShare })
    )
  );
}

export default SellerHeader;
