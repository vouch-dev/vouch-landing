// Shared JSDoc types for the mock API, auth and pages.
// The project is plain JavaScript, so these types are JSDoc only.

/**
 * @typedef {'visitor'|'buyer'|'seller'|'admin'} Role
 * @typedef {'unverified'|'verified'|'bronze'|'silver'|'gold'} Tier
 * @typedef {'submitted'|'notice_sent'|'awaiting_reply'|'in_review'|'dismissed'|'resolved'|'confirmed'} ReportStatus
 */

/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} email
 * @property {Role} role
 * @property {string} displayName
 */

/**
 * @typedef {Object} Seller
 * @property {string} id
 * @property {string} handle
 * @property {string} category
 * @property {Tier} tier
 * @property {number} confirmedDeliveries
 * @property {number} independentShare       Percent, 0 to 100.
 * @property {number} disputeRate            Percent, 0 to 100.
 * @property {number} openDisputes
 * @property {string} activeSince            ISO date.
 * @property {'active'|'dispute_open'|'suspended'} status
 */

/**
 * @typedef {Object} Confirmation
 * @property {string} id
 * @property {string} sellerId
 * @property {string} orderRef
 * @property {number} amount                  Rupees.
 * @property {string} trackingRef
 * @property {'pending'|'confirmed'|'issue'} status
 * @property {string} createdAt               ISO date.
 */

/**
 * @typedef {Object} Report
 * @property {string} id
 * @property {string} sellerId
 * @property {string} reporterId
 * @property {ReportStatus} status
 * @property {string} createdAt               ISO date.
 * @property {string} [replyDueAt]            ISO date.
 */

/**
 * @typedef {Object} Reply
 * @property {string} id
 * @property {string} authorId
 * @property {string} body
 * @property {string} createdAt               ISO date.
 * @property {string} [parentId]              Reply this one answers (for collapsible branches).
 * @property {import('./types.js').User} [author]
 * @property {boolean} [isSeller]
 */

/**
 * @typedef {Object} Post
 * @property {string} id
 * @property {string} authorId
 * @property {string} [sellerId]
 * @property {'discussion'|'verified'} lane
 * @property {'Fashion'|'Sneakers'|'Electronics'|'Beauty'|'Home'|'Handmade'|'Gifts'} category
 * @property {'question'|'experience'|'warning'} type
 * @property {string} body
 * @property {string} createdAt               ISO date.
 * @property {number} helpful                 Helpful count.
 * @property {Reply[]} replies
 * @property {boolean} [proof]                 Proof attached (required for warnings).
 * @property {boolean} [underReview]           Linked to an open dispute.
 * @property {import('./types.js').User} [author]
 * @property {import('./types.js').Seller|null} [seller]
 */

/**
 * @typedef {Object} Delivery
 * @property {string} id
 * @property {string} sellerId
 * @property {string} orderRef
 * @property {string} buyerMasked
 * @property {number} amount
 * @property {string} confirmedAt               ISO date.
 */

/**
 * @typedef {Object} Order
 * @property {string} id
 * @property {string} sellerId
 * @property {string} orderRef
 * @property {string} buyerMasked
 * @property {number} amount                  Rupees.
 * @property {string} trackingRef
 * @property {'delivered'|'in_transit'|'dispute'} status
 */

/**
 * @typedef {'public'|'signed_in'|'buyer'|'seller'|'admin'} Access
 */

/**
 * @typedef {Object} PageState
 * @property {'ready'|'loading'|'empty'|'error'|'not-allowed'} state
 */

export {};
