// TierProgress. Usage: TierProgress({ seller })
// Progress bar from the seller's confirmed deliveries to the next trust tier.

import { h } from '../ui/dom.js';
import { ProgressBar } from '../ui/ProgressBar.js';
import { tierProgress } from '../../lib/tiers.js';

/**
 * @param {{ seller: import('../../lib/types.js').Seller }} props
 * @returns {HTMLDivElement}
 */
export function TierProgress({ seller }) {
  const progress = tierProgress(seller);
  return h(
    'div',
    { class: 'tier-progress' },
    ProgressBar({
      value: progress.pct,
      label: progress.label,
      showValue: true,
      tone: progress.next === 'gold' ? 'gold' : 'accent',
    }),
    h(
      'p',
      { class: 'tier-progress__note' },
      progress.next
        ? `Progress is based on confirmed deliveries out of ${progress.needed}. Tiers also need time and a low dispute rate.`
        : 'This seller is at the top trust tier.'
    )
  );
}

export default TierProgress;
