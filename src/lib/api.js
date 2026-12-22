// Mock API. Every function returns sample data after a short fake delay
// so loading states are real. Real features replace the internals here,
// not the pages that call these functions.

import { USERS } from '../mock/users.js';
import { SELLERS } from '../mock/sellers.js';
import { CONFIRMATIONS } from '../mock/confirmations.js';
import { REPORTS } from '../mock/reports.js';
import { POSTS } from '../mock/posts.js';
import { ORDERS } from '../mock/orders.js';
import { DELIVERIES } from '../mock/deliveries.js';
import { FLAGGED_POSTS } from '../mock/flagged.js';
import { AUDIT_LOG } from '../mock/audit.js';
import { ONBOARDING_STEPS } from '../mock/onboarding.js';
import { getSupabase } from './supabase.js';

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

/* Map a Supabase seller row to the app Seller type. */
function mapSeller(row) {
  if (!row) return null;
  return {
    id: row.id,
    handle: row.handle,
    category: row.category,
    tier: row.tier,
    confirmedDeliveries: row.confirmed_deliveries ?? 0,
    independentShare: Number(row.independent_share ?? 0),
    disputeRate: Number(row.dispute_rate ?? 0),
    openDisputes: row.open_disputes ?? 0,
    activeSince: row.active_since,
    status: row.status,
  };
}

/* ---------- Sellers ---------- */

/**
 * Search sellers by handle or category. An empty query returns all sample sellers.
 * @param {string} [query]
 * @returns {Promise<import('./types.js').Seller[]>}
 */
export async function searchSellers(query = '') {
  const sb = getSupabase();
  const q = String(query).trim().toLowerCase().replace(/^@/, '');
  if (sb) {
    let request = sb.from('sellers').select('*').order('handle', { ascending: true });
    if (q) request = request.or(`handle.ilike.%${q}%,category.ilike.%${q}%`);
    const { data, error } = await request;
    if (error) throw error;
    return (data || []).map(mapSeller);
  }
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
  const sb = getSupabase();
  const q = String(handle).trim().toLowerCase().replace(/^@/, '');
  if (sb) {
    const { data, error } = await sb.from('sellers').select('*').ilike('handle', q).maybeSingle();
    if (error) throw error;
    return mapSeller(data);
  }
  const seller = SELLERS.find((s) => s.handle.toLowerCase() === q) || null;
  return respond(seller);
}

/** @returns {Promise<import('./types.js').Seller[]>} */
export async function listSellers() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('sellers').select('*').order('handle', { ascending: true });
    if (error) throw error;
    return (data || []).map(mapSeller);
  }
  return respond(SELLERS);
}

/* ---------- Community ---------- */

/**
 * Add author, seller and reply authors to a raw mock post.
 * @param {any} post
 * @returns {import('./types.js').Post}
 */
function enrichPost(post) {
  const author = USERS.find((u) => u.id === post.authorId) || null;
  const seller = post.sellerId ? SELLERS.find((s) => s.id === post.sellerId) || null : null;
  const replies = (post.replies || []).map((reply) => {
    const replyAuthor = USERS.find((u) => u.id === reply.authorId) || null;
    return { ...reply, author: replyAuthor || undefined, isSeller: Boolean(replyAuthor && replyAuthor.role === 'seller') };
  });
  return { ...post, author: author || undefined, seller, replies };
}

/**
 * List posts. With a lane, returns only that lane. Authors, seller and replies are included.
 * @param {'discussion'|'verified'} [lane]
 * @returns {Promise<import('./types.js').Post[]>}
 */
export async function listPosts(lane) {
  const found = lane ? POSTS.filter((p) => p.lane === lane) : POSTS;
  return respond(found.map(enrichPost));
}

/**
 * Get one post with its replies. Returns null when there is no match.
 * @param {string} id
 * @returns {Promise<import('./types.js').Post | null>}
 */
export async function getPost(id) {
  const post = POSTS.find((p) => p.id === id) || null;
  return respond(post ? enrichPost(post) : null);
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
 * List verified deliveries for a seller, newest first.
 * @param {string} sellerId
 * @returns {Promise<import('./types.js').Delivery[]>}
 */
export async function listDeliveries(sellerId) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('confirmations')
      .select('id, order_ref, amount, created_at, buyer_id')
      .eq('seller_id', sellerId)
      .eq('status', 'confirmed')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      sellerId,
      orderRef: row.order_ref,
      buyerMasked: 'buyer',
      amount: Number(row.amount),
      confirmedAt: row.created_at,
    }));
  }
  const found = DELIVERIES.filter((d) => d.sellerId === sellerId).sort((a, b) =>
    b.confirmedAt.localeCompare(a.confirmedAt)
  );
  return respond(found);
}

/**
 * Seller profile bundle: seller, recent verified deliveries and sample community posts.
 * Returns null when there is no seller with that handle.
 * @param {string} handle
 * @returns {Promise<{ seller: import('./types.js').Seller, deliveries: import('./types.js').Delivery[], posts: (import('./types.js').Post & { author?: import('./types.js').User })[], confirmations: import('./types.js').Confirmation[] } | null>}
 */
export async function getSellerProfile(handle) {
  const sb = getSupabase();
  const q = String(handle).trim().toLowerCase().replace(/^@/, '');
  if (sb) {
    const { data: sellerRow, error: sellerError } = await sb
      .from('sellers')
      .select('*')
      .ilike('handle', q)
      .maybeSingle();
    if (sellerError) throw sellerError;
    if (!sellerRow) return null;
    const seller = mapSeller(sellerRow);
    const { data: confirmationRows } = await sb
      .from('confirmations')
      .select('*')
      .eq('seller_id', seller.id)
      .eq('status', 'confirmed')
      .order('created_at', { ascending: false });
    const deliveries = (confirmationRows || []).map((row) => ({
      id: row.id,
      sellerId: seller.id,
      orderRef: row.order_ref,
      buyerMasked: 'buyer',
      amount: Number(row.amount),
      confirmedAt: row.created_at,
    }));
    const { data: postRows } = await sb
      .from('posts')
      .select('*')
      .eq('seller_id', seller.id)
      .order('created_at', { ascending: false });
    const posts = (postRows || []).map((row) => ({
      id: row.id,
      authorId: row.author_id,
      sellerId: row.seller_id,
      lane: row.lane,
      category: row.category,
      type: row.type,
      body: row.body,
      createdAt: row.created_at,
      helpful: row.helpful,
      replies: [],
      seller,
    }));
    const { data: confirmationAll } = await sb
      .from('confirmations')
      .select('*')
      .eq('seller_id', seller.id);
    const confirmations = (confirmationAll || []).map((row) => ({
      id: row.id,
      sellerId: row.seller_id,
      orderRef: row.order_ref,
      amount: Number(row.amount),
      trackingRef: row.tracking_ref,
      status: row.status,
      createdAt: row.created_at,
    }));
    return { seller, deliveries, posts, confirmations };
  }
  const seller = SELLERS.find((s) => s.handle.toLowerCase() === q) || null;
  if (!seller) return respond(null);
  const posts = POSTS.filter((p) => p.sellerId === seller.id)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(enrichPost);
  return respond({
    seller,
    deliveries: DELIVERIES.filter((d) => d.sellerId === seller.id).sort((a, b) => b.confirmedAt.localeCompare(a.confirmedAt)),
    posts,
    confirmations: CONFIRMATIONS.filter((c) => c.sellerId === seller.id),
  });
}

/**
 * Get a report with its seller and reporter. Returns null when there is no match.
 * @param {string} id
 * @returns {Promise<{ report: any, seller: import('./types.js').Seller | null, reporter: import('./types.js').User | null } | null>}
 */
export async function getReport(id) {
  const report = REPORTS.find((r) => r.id === id) || null;
  if (!report) return respond(null);
  const seller = SELLERS.find((s) => s.id === report.sellerId) || null;
  const reporter = USERS.find((u) => u.id === report.reporterId) || null;
  return respond({ report, seller, reporter });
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

/* ---------- Ops (Phase 5) ---------- */

/** Flagged community posts for the moderation queue. @returns {Promise<any[]>} */
export async function listFlaggedPosts() {
  return respond(FLAGGED_POSTS);
}

/** Staff decision log, newest first. @returns {Promise<any[]>} */
export async function listAudit() {
  return respond(AUDIT_LOG.slice().sort((a, b) => b.at.localeCompare(a.at)));
}

/** Seller onboarding checklist steps. @returns {Promise<any[]>} */
export async function listOnboardingSteps() {
  return respond(ONBOARDING_STEPS);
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
    openReports: REPORTS.filter((r) => !['resolved', 'dismissed', 'confirmed'].includes(r.status)).length,
    awaitingReply: REPORTS.filter((r) => r.status === 'awaiting_reply').length,
    inReview: REPORTS.filter((r) => r.status === 'in_review').length,
    flagged: FLAGGED_POSTS.length,
    auditEntries: AUDIT_LOG.length,
    posts: POSTS.length,
    confirmations: CONFIRMATIONS.length,
  });
}
