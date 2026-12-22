// Sample delivery confirmations. Order refs and tracking refs are made up.

/** @type {import('../lib/types.js').Confirmation[]} */
export const CONFIRMATIONS = [
  {
    id: 'c-1001',
    sellerId: 's-loomandlane',
    orderRef: 'V-1001',
    amount: 2400,
    trackingRef: 'SAMPLE-TRK-1001',
    status: 'pending',
    createdAt: '2025-12-12T10:15:00.000Z',
  },
  {
    id: 'c-1002',
    sellerId: 's-pixelbazaar',
    orderRef: 'V-1002',
    amount: 1150,
    trackingRef: 'SAMPLE-TRK-1002',
    status: 'confirmed',
    createdAt: '2025-12-10T08:40:00.000Z',
  },
  {
    id: 'c-1003',
    sellerId: 's-glowshelf',
    orderRef: 'V-1003',
    amount: 4200,
    trackingRef: 'SAMPLE-TRK-1003',
    status: 'issue',
    createdAt: '2025-12-08T17:05:00.000Z',
  },
  {
    id: 'c-1004',
    sellerId: 's-loomandlane',
    orderRef: 'V-1004',
    amount: 890,
    trackingRef: 'SAMPLE-TRK-1004',
    status: 'confirmed',
    createdAt: '2025-12-05T12:30:00.000Z',
  },
  {
    id: 'c-1005',
    sellerId: 's-pixelbazaar',
    orderRef: 'V-1005',
    amount: 3100,
    trackingRef: 'SAMPLE-TRK-1005',
    status: 'pending',
    createdAt: '2025-12-14T09:00:00.000Z',
  },
];
