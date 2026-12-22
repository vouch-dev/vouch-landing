// Sample verified deliveries for the seller profile table.
// Order refs, dates and masked buyers are made up. No real buyer data.

/**
 * @typedef {Object} Delivery
 * @property {string} id
 * @property {string} sellerId
 * @property {string} orderRef
 * @property {string} buyerMasked
 * @property {number} amount
 * @property {string} confirmedAt   ISO date.
 */

/** @type {Delivery[]} */
export const DELIVERIES = [
  { id: 'd-5001', sellerId: 's-loomandlane', orderRef: 'V-1001', buyerMasked: 'S*** B***', amount: 2400, confirmedAt: '2025-12-12' },
  { id: 'd-5002', sellerId: 's-loomandlane', orderRef: 'V-1004', buyerMasked: 'A*** K***', amount: 890, confirmedAt: '2025-12-06' },
  { id: 'd-5003', sellerId: 's-loomandlane', orderRef: 'V-0998', buyerMasked: 'M*** R***', amount: 3150, confirmedAt: '2025-11-29' },
  { id: 'd-5004', sellerId: 's-loomandlane', orderRef: 'V-0991', buyerMasked: 'P*** S***', amount: 1750, confirmedAt: '2025-11-21' },
  { id: 'd-5005', sellerId: 's-pixelbazaar', orderRef: 'V-1002', buyerMasked: 'R*** T***', amount: 1150, confirmedAt: '2025-12-10' },
  { id: 'd-5006', sellerId: 's-pixelbazaar', orderRef: 'V-1005', buyerMasked: 'N*** D***', amount: 3100, confirmedAt: '2025-12-04' },
  { id: 'd-5007', sellerId: 's-pixelbazaar', orderRef: 'V-0977', buyerMasked: 'K*** M***', amount: 640, confirmedAt: '2025-11-25' },
  { id: 'd-5008', sellerId: 's-glowshelf', orderRef: 'V-1003', buyerMasked: 'S*** B***', amount: 4200, confirmedAt: '2025-12-08' },
  { id: 'd-5009', sellerId: 's-glowshelf', orderRef: 'V-0985', buyerMasked: 'T*** V***', amount: 1280, confirmedAt: '2025-11-30' },
];
