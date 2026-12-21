// Sample community posts across both lanes. All authors are sample users.

/** @type {import('../lib/types.js').Post[]} */
export const POSTS = [
  {
    id: 'p-3001',
    authorId: 'u-buyer-1',
    sellerId: 's-loomandlane',
    lane: 'verified',
    body: 'Sample verified post: order arrived on time and matched the photos.',
    createdAt: '2025-12-12T09:30:00.000Z',
  },
  {
    id: 'p-3002',
    authorId: 'u-buyer-2',
    sellerId: 's-pixelbazaar',
    lane: 'discussion',
    body: 'Sample question: has anyone here ordered electronics from this seller?',
    createdAt: '2025-12-11T14:00:00.000Z',
  },
  {
    id: 'p-3003',
    authorId: 'u-buyer-1',
    sellerId: 's-glowshelf',
    lane: 'verified',
    body: 'Sample verified post: the item arrived, but the shade was different from the listing.',
    createdAt: '2025-12-10T18:20:00.000Z',
  },
  {
    id: 'p-3004',
    authorId: 'u-seller-1',
    sellerId: 's-loomandlane',
    lane: 'discussion',
    body: 'Sample seller reply: thank you for the feedback. We changed our packing for fragile items.',
    createdAt: '2025-12-10T19:05:00.000Z',
  },
  {
    id: 'p-3005',
    authorId: 'u-buyer-2',
    sellerId: 's-pixelbazaar',
    lane: 'verified',
    body: 'Sample verified post: second order from this seller, both delivered with tracking.',
    createdAt: '2025-12-08T10:10:00.000Z',
  },
  {
    id: 'p-3006',
    authorId: 'u-seller-2',
    lane: 'discussion',
    body: 'Sample discussion post: how do you keep proof of dispatch for small orders?',
    createdAt: '2025-12-07T16:45:00.000Z',
  },
];
