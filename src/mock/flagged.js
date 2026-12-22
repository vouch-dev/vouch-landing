// Sample flagged community posts for the moderation queue. All posts are fake.

const HOUR = 60 * 60 * 1000;
const ago = (hours) => new Date(Date.now() - hours * HOUR).toISOString();

export const FLAG_REASONS = [
  'Spam or duplicate',
  'Personal data in post',
  'Abuse or hate',
  'Warning without proof',
  'Off-topic promotion',
];

/** @type {any[]} */
export const FLAGGED_POSTS = [
  {
    id: 'f-5001',
    authorName: 'Sample Buyer Two',
    sellerHandle: 'pixelbazaar.in',
    lane: 'discussion',
    category: 'Electronics',
    reason: 'Spam or duplicate',
    flags: 4,
    flaggedAt: ago(6),
    excerpt: 'Sample post: "Same product, cheaper on my page. Message me for a sample link." Repeated in three categories.',
  },
  {
    id: 'f-5002',
    authorName: 'Sample Buyer One',
    sellerHandle: 'glowshelf.co',
    lane: 'discussion',
    category: 'Beauty',
    reason: 'Personal data in post',
    flags: 2,
    flaggedAt: ago(19),
    excerpt: 'Sample post includes a phone number and a UPI ID in the body text. Masked in the queue.',
  },
  {
    id: 'f-5003',
    authorName: 'Sample Seller Two',
    sellerHandle: 'glowshelf.co',
    lane: 'discussion',
    category: 'Beauty',
    reason: 'Abuse or hate',
    flags: 5,
    flaggedAt: ago(28),
    excerpt: 'Sample post: "Anyone who buys from this sample seller is a fool."',
  },
  {
    id: 'f-5004',
    authorName: 'Sample Buyer Two',
    sellerHandle: 'loomandlane',
    lane: 'discussion',
    category: 'Fashion',
    reason: 'Warning without proof',
    flags: 3,
    flaggedAt: ago(46),
    excerpt: 'Sample warning post about a delivery delay with no proof attached.',
  },
  {
    id: 'f-5005',
    authorName: 'Sample Seller One',
    sellerHandle: 'loomandlane',
    lane: 'discussion',
    category: 'Handmade',
    reason: 'Off-topic promotion',
    flags: 1,
    flaggedAt: ago(70),
    excerpt: 'Sample post: a discount code for an unrelated sample shop in the replies.',
  },
];
