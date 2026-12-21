// Sample sellers. Handles, numbers and dates are made up for the preview.
// Do not add real sellers or real personal data here.

/** @type {import('../lib/types.js').Seller[]} */
export const SELLERS = [
  {
    id: 's-loomandlane',
    handle: 'loomandlane',
    category: 'Fashion',
    tier: 'gold',
    confirmedDeliveries: 214,
    independentShare: 86,
    disputeRate: 1.4,
    openDisputes: 0,
    activeSince: '2024-03-11',
    status: 'active',
  },
  {
    id: 's-pixelbazaar',
    handle: 'pixelbazaar.in',
    category: 'Electronics',
    tier: 'silver',
    confirmedDeliveries: 68,
    independentShare: 72,
    disputeRate: 3.2,
    openDisputes: 0,
    activeSince: '2024-09-02',
    status: 'active',
  },
  {
    id: 's-glowshelf',
    handle: 'glowshelf.co',
    category: 'Beauty',
    tier: 'bronze',
    confirmedDeliveries: 24,
    independentShare: 61,
    disputeRate: 8.7,
    openDisputes: 1,
    activeSince: '2025-01-19',
    status: 'dispute_open',
  },
];
