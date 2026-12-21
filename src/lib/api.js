// Mock API. Every function returns sample data after a short fake delay
// so loading states are real. Real features replace the internals here,
// not the pages that call these functions.

import { USERS } from '../mock/users.js';
import { SELLERS } from '../mock/sellers.js';
import { CONFIRMATIONS } from '../mock/confirmations.js';
import { REPORTS } from '../mock/reports.js';
import { POSTS } from '../mock/posts.js';
import { ORDERS } from '../mock/orders.js';

/** Fake network delay in milliseconds. */
const DELAY_MS = 320;

/** @param {number} ms */
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Deep copy so callers cannot change the mock source arrays. */
function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function respond(value) {
  await wait(DELAY_MS);
  return clone(value);
}

/* ---------- Sellers ---------- */

/**
 * Search sellers by handle or category. An empty query returns all sample sellers.
 * @param {string} [query]
 * @returns {Promise<import('./types.js').Seller[]>}
 */
export async function searchSellers(query = '') {
  const q = String(query).trim().toLowerCase().replace(/^@/, '');
  const found = q
    ? SELLERS.filter((s) => s.handle.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))
    : SELLERS;
  return respond(found);
}

/**
 * Get one seller by handle. Returns null when there is no match.
 * @param {string} handle
 * @returns {Promise<import('./types.js').Seller | null>}
 */
export async function getSeller(handle) {
  const q = String(handle).trim().toLowerCase().replace(/^@/, '');
  const seller = SELLERS.find((s) => s.handle.toLowerCase() === q) || null;
  return respond(seller);
}

/** @returns {Promise<import('./types.js').Seller[]>} */
export async function listSellers() {
  return respond(SELLERS);
}

/* ---------- Community ---------- */

/**
 * List posts. With a lane, returns only that lane.
 * @param {'discussion'|'verified'} [lane]
 * @returns {Promise<import('./types.js').Post[]>}
 */
export async function listPosts(lane) {
  const found = lane ? POSTS.filter((p) => p.lane === lane) : POSTS;
  return respond(found);
}

/**
 * Get one post. Returns null when there is no match.
 * @param {string} id
 * @returns {Promise<import('./types.js').Post | null>}
 */
export async function getPost(id) {
  return respond(POSTS.find((p) => p.id === id) || null);
}

/* ---------- Confirmations ---------- */

/** @returns {Promise<import('./types.js').Confirmation[]>} */
export async function listConfirmations() {
  return respond(CONFIRMATIONS);
}

/**
 * Get a confirmation by id (used by the minimal confirm page stub).
 * @param {string} id
 * @returns {Promise<import('./types.js').Confirmation | null>}
 */
export async function getConfirmation(id) {
  return respond(CONFIRMATIONS.find((c) => c.id === id) || null);
}

/* ---------- Reports ---------- */

/**
 * List reports. With a seller id, returns only that seller's reports.
 * @param {string} [sellerId]
 * @returns {Promise<import('./types.js').Report[]>}
 */
export async function listReports(sellerId) {
  const found = sellerId ? REPORTS.filter((r) => r.sellerId === sellerId) : REPORTS;
  return respond(found);
}

/**
 * Get a report and the seller it points to. Returns null when there is no match.
 * @param {string} id
 * @returns {Promise<{ report: import('./types.js').Report, seller: import('./types.js').Seller | null } | null>}
 */
export async function getReport(id) {
  const report = REPORTS.find((r) => r.id === id) || null;
  if (!report) return respond(null);
  const seller = SELLERS.find((s) => s.id === report.sellerId) || null;
  return respond({ report, seller });
}

/* ---------- Orders (seller dashboard) ---------- */

/**
 * List orders for a seller.
 * @param {string} [sellerId]
 * @returns {Promise<import('./types.js').Order[]>}
 */
export async function listOrders(sellerId) {
  const found = sellerId ? ORDERS.filter((o) => o.sellerId === sellerId) : ORDERS;
  return respond(found);
}

/* ---------- Users and counts ---------- */

/** @returns {Promise<import('./types.js').User[]>} */
export async function listUsers() {
  return respond(USERS);
}

/**
 * Small summary for the admin overview stub.
 * @returns {Promise<{ sellers: number, openReports: number, posts: number, confirmations: number }>}
 */
export async function getAdminCounts() {
  return respond({
    sellers: SELLERS.length,
    openReports: REPORTS.filter((r) => !['resolved', 'dismissed'].includes(r.status)).length,
    posts: POSTS.length,
    confirmations: CONFIRMATIONS.length,
  });
}
