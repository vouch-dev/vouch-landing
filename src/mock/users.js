// Sample users. All names, emails and ids are made up. No real people.
// Two users per role (buyer, seller, admin).

/** @type {import('../lib/types.js').User[]} */
export const USERS = [
  { id: 'u-buyer-1', email: 'buyer.one@example.test', role: 'buyer', displayName: 'Sample Buyer One' },
  { id: 'u-buyer-2', email: 'buyer.two@example.test', role: 'buyer', displayName: 'Sample Buyer Two' },
  { id: 'u-seller-1', email: 'seller.one@example.test', role: 'seller', displayName: 'Sample Seller One' },
  { id: 'u-seller-2', email: 'seller.two@example.test', role: 'seller', displayName: 'Sample Seller Two' },
  { id: 'u-admin-1', email: 'staff.one@example.test', role: 'admin', displayName: 'Sample Staff One' },
  { id: 'u-admin-2', email: 'staff.two@example.test', role: 'admin', displayName: 'Sample Staff Two' },
];
