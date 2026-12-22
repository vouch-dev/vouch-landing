// Sample seller orders for the dashboard stub. Buyer names are masked on purpose.

/** @type {import('../lib/types.js').Order[]} */
export const ORDERS = [
  {
    id: 'o-4001',
    sellerId: 's-loomandlane',
    orderRef: 'V-1001',
    buyerMasked: 'S*** B***',
    amount: 2400,
    trackingRef: 'SAMPLE-TRK-1001',
    status: 'delivered',
  },
  {
    id: 'o-4002',
    sellerId: 's-loomandlane',
    orderRef: 'V-1002',
    buyerMasked: 'A*** K***',
    amount: 1150,
    trackingRef: 'SAMPLE-TRK-1002',
    status: 'in_transit',
  },
  {
    id: 'o-4003',
    sellerId: 's-loomandlane',
    orderRef: 'V-1003',
    buyerMasked: 'M*** R***',
    amount: 4200,
    trackingRef: 'SAMPLE-TRK-1003',
    status: 'dispute',
  },
  {
    id: 'o-4004',
    sellerId: 's-loomandlane',
    orderRef: 'V-1004',
    buyerMasked: 'P*** S***',
    amount: 890,
    trackingRef: 'SAMPLE-TRK-1004',
    status: 'delivered',
  },
  {
    id: 'o-4005',
    sellerId: 's-loomandlane',
    orderRef: 'V-1005',
    buyerMasked: 'R*** T***',
    amount: 3100,
    trackingRef: 'SAMPLE-TRK-1005',
    status: 'delivered',
  },
];
