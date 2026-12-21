// Sample reports in different statuses. All ids and dates are made up.

/** @type {import('../lib/types.js').Report[]} */
export const REPORTS = [
  {
    id: 'r-2001',
    sellerId: 's-glowshelf',
    reporterId: 'u-buyer-1',
    status: 'awaiting_reply',
    createdAt: '2025-12-11T11:20:00.000Z',
    replyDueAt: '2025-12-22T11:20:00.000Z',
  },
  {
    id: 'r-2002',
    sellerId: 's-pixelbazaar',
    reporterId: 'u-buyer-2',
    status: 'submitted',
    createdAt: '2025-12-13T15:45:00.000Z',
  },
  {
    id: 'r-2003',
    sellerId: 's-loomandlane',
    reporterId: 'u-buyer-1',
    status: 'resolved',
    createdAt: '2025-11-28T07:10:00.000Z',
  },
  {
    id: 'r-2004',
    sellerId: 's-glowshelf',
    reporterId: 'u-buyer-2',
    status: 'in_review',
    createdAt: '2025-12-09T13:05:00.000Z',
  },
];
