// TrustStats. Usage: TrustStats({ seller })
// Four summary numbers for a seller: deliveries, independent share, dispute rate, open disputes.

import { h } from '../ui/dom.js';
import { StatCard } from '../ui/StatCard.js';

/**
 * @param {{ seller: import('../../lib/types.js').Seller }} props
 * @returns {HTMLDivElement}
 */
export function TrustStats({ seller }) {
  const open = seller.openDisputes;
  return h(
    'div',
    { class: 'stat-grid trust-stats' },
    StatCard({ label: 'Deliveries', value: seller.confirmedDeliveries.toLocaleString('en-IN'), hint: 'Confirmed' }),
    StatCard({ label: 'Independent', value: `${seller.independentShare}%`, hint: 'Buyer confirmations' }),
    StatCard({ label: 'Disputes', value: `${seller.disputeRate}%`, hint: 'Dispute rate', tone: seller.disputeRate >= 5 ? 'danger' : 'neutral' }),
    StatCard({
      label: 'Open disputes',
      value: String(open),
      hint: open ? 'Needs a reply' : 'All clear',
      tone: open ? 'danger' : 'ok',
    })
  );
}

export default TrustStats;
