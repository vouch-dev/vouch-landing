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
import { isAllowedPost } from './contentFilter.js';
import { createRateLimiter } from './rateLimit.js';
import { calculateTier } from './tiers.js';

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
 * Get the seller owned by a profile (real backend). Returns null when none.
 * @param {string} ownerId
 * @returns {Promise<import('./types.js').Seller | null>}
 */
export async function getSellerByOwner(ownerId) {
  const sb = getSupabase();
  if (sb) {
    if (!ownerId) return null;
    const { data, error } = await sb.from('sellers').select('*').eq('owner_id', ownerId).maybeSingle();
    if (error) throw error;
    return mapSeller(data);
  }
  // Mock mode: fall back to the sample seller.
  return respond(SELLERS[0] || null);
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
  const sb = getSupabase();
  if (sb) {
    let query = sb
      .from('posts')
      .select('*, author:profiles!author_id(id,email,display_name,role), seller:sellers!seller_id(id,handle,category,tier,confirmed_deliveries,independent_share,dispute_rate,open_disputes,active_since,status), replies:post_replies(id,author_id,body,created_at,is_seller_reply,author:profiles!author_id(id,email,display_name,role))')
      .order('created_at', { ascending: false });
    if (lane) query = query.eq('lane', lane);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      authorId: row.author_id,
      sellerId: row.seller_id,
      lane: row.lane,
      category: row.category,
      type: row.type,
      body: row.body,
      createdAt: row.created_at,
      helpful: row.helpful ?? 0,
      replies: (row.replies || []).map((reply) => ({
        id: reply.id,
        authorId: reply.author_id,
        body: reply.body,
        createdAt: reply.created_at,
        isSeller: Boolean(reply.is_seller_reply),
        author: reply.author
          ? { id: reply.author.id, email: reply.author.email, displayName: reply.author.display_name, role: reply.author.role }
          : undefined,
      })),
      author: row.author
        ? { id: row.author.id, email: row.author.email, displayName: row.author.display_name, role: row.author.role }
        : undefined,
      seller: row.seller ? mapSeller(row.seller) : null,
    }));
  }
  const found = lane ? POSTS.filter((p) => p.lane === lane) : POSTS;
  return respond(found.map(enrichPost));
}

/**
 * Get one post with its replies. Returns null when there is no match.
 * @param {string} id
 * @returns {Promise<import('./types.js').Post | null>}
 */
export async function getPost(id) {
  const sb = getSupabase();
  if (!sb) {
    const post = POSTS.find((p) => p.id === id) || null;
    return respond(post ? enrichPost(post) : null);
  }
  const { data, error } = await sb.from('posts').select('*, author:profiles!author_id(id,email,display_name,role), seller:sellers!seller_id(id,handle,category,tier,confirmed_deliveries,independent_share,dispute_rate,open_disputes,active_since,status), replies:post_replies(id,author_id,body,created_at,is_seller_reply,author:profiles!author_id(id,email,display_name,role))').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    id: data.id,
    authorId: data.author_id,
    sellerId: data.seller_id,
    lane: data.lane,
    category: data.category,
    type: data.type,
    body: data.body,
    createdAt: data.created_at,
    helpful: data.helpful ?? 0,
    replies: (data.replies || []).map((reply) => ({
      id: reply.id,
      authorId: reply.author_id,
      body: reply.body,
      createdAt: reply.created_at,
      isSeller: Boolean(reply.is_seller_reply),
      author: reply.author ? { id: reply.author.id, email: reply.author.email, displayName: reply.author.display_name, role: reply.author.role } : undefined,
    })),
    author: data.author ? { id: data.author.id, email: data.author.email, displayName: data.author.display_name, role: data.author.role } : undefined,
    seller: data.seller ? { id: data.seller.id, handle: data.seller.handle, category: data.seller.category, tier: data.seller.tier, confirmedDeliveries: data.seller.confirmed_deliveries ?? 0, independentShare: Number(data.seller.independent_share ?? 0), disputeRate: Number(data.seller.dispute_rate ?? 0), openDisputes: data.seller.open_disputes ?? 0, activeSince: data.seller.active_since, status: data.seller.status } : null,
  };
}

/* ---------- Confirmations ---------- */

/** @returns {Promise<import('./types.js').Confirmation[]>} */
export async function listConfirmations() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('confirmations').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      token: row.token,
      sellerId: row.seller_id,
      buyerId: row.buyer_id,
      orderRef: row.order_ref,
      amount: Number(row.amount),
      trackingRef: row.tracking_ref,
      courier: row.courier,
      status: row.status,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      trackingChecked: row.tracking_checked,
    }));
  }
  return respond(CONFIRMATIONS);
}

/**
 * Get a confirmation by id (used by the minimal confirm page stub).
 * @param {string} id
 * @returns {Promise<import('./types.js').Confirmation | null>}
 */
export async function getConfirmation(id) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('confirmations').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      sellerId: data.seller_id,
      buyerId: data.buyer_id,
      orderRef: data.order_ref,
      amount: Number(data.amount),
      trackingRef: data.tracking_ref,
      courier: data.courier,
      buyerContact: data.buyer_contact,
      status: data.status,
      createdAt: data.created_at,
      expiresAt: data.expires_at,
      invited: data.invited,
      buyerInitiated: !data.invited,
      trackingChecked: data.tracking_checked,
    };
  }
  return respond(getMockConfirmations().find((c) => c.id === id) || null);
}

/* ---------- Reports ---------- */

/**
 * List reports. With a seller id, returns only that seller's reports.
 * @param {string} [sellerId]
 * @returns {Promise<import('./types.js').Report[]>}
 */
export async function listReports(sellerId) {
  const sb = getSupabase();
  if (!sb) {
    const found = sellerId ? REPORTS.filter((r) => r.sellerId === sellerId) : REPORTS;
    return respond(found);
  }
  let q = sb.from('reports').select('*').order('created_at', { ascending: false });
  if (sellerId) q = q.eq('seller_id', sellerId);
  const { data, error } = await q;
  if (error) throw error;
  return (data || []).map((row) => ({
    id: row.id,
    sellerId: row.seller_id,
    reporterId: row.reporter_id,
    status: row.status,
    transactionRef: row.transaction_ref,
    amount: row.amount === null ? null : Number(row.amount),
    description: row.description,
    replyDueAt: row.reply_due_at,
    createdAt: row.created_at,
  }));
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
  const sb = getSupabase();
  if (!sb) {
    const report = REPORTS.find((r) => r.id === id) || null;
    if (!report) return respond(null);
    const seller = SELLERS.find((s) => s.id === report.sellerId) || null;
    const reporter = USERS.find((u) => u.id === report.reporterId) || null;
    return respond({ report, seller, reporter });
  }
  const { data: report, error } = await sb.from('reports').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!report) return null;
  const { data: seller } = await sb.from('sellers').select('*').eq('id', report.seller_id).maybeSingle();
  const { data: reporter } = await sb.from('profiles').select('id,email,display_name,role').eq('id', report.reporter_id).maybeSingle();
  return {
    report: {
      id: report.id,
      sellerId: report.seller_id,
      reporterId: report.reporter_id,
      status: report.status,
      transactionRef: report.transaction_ref,
      amount: report.amount === null ? null : Number(report.amount),
      description: report.description,
      replyDueAt: report.reply_due_at,
      createdAt: report.created_at,
    },
    seller: seller ? { id: seller.id, handle: seller.handle, category: seller.category, tier: seller.tier, confirmedDeliveries: seller.confirmed_deliveries ?? 0, independentShare: Number(seller.independent_share ?? 0), disputeRate: Number(seller.dispute_rate ?? 0), openDisputes: seller.open_disputes ?? 0, activeSince: seller.active_since, status: seller.status } : null,
    reporter: reporter ? { id: reporter.id, email: reporter.email, displayName: reporter.display_name, role: reporter.role } : null,
  };
}

/* ---------- Seller profile and payment identifiers (Phase 9.5) ---------- */

async function sha256Hex(value) {
  const data = new TextEncoder().encode(String(value).trim().toLowerCase());
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function maskValue(kind, value) {
  const v = String(value).trim();
  if (kind === 'upi') {
    const at = v.indexOf('@');
    if (at > 2) return `${v.slice(0, 2)}***${v.slice(at)}`;
    return '***';
  }
  const digits = v.replace(/\D/g, '');
  if (digits.length >= 4) return `+91 ***** ${digits.slice(-4)}`;
  return '***';
}

const MOCK_PAYMENT_IDENTIFIERS = [];

export async function updateSellerProfile(sellerId, patch) {
  const sb = getSupabase();
  const allowed = {
    display_name: patch.displayName ?? null,
    category: patch.category ?? null,
    city: patch.city ?? null,
    bio: patch.bio ?? null,
    shop_link: patch.shopLink ?? null,
  };
  if (sb) {
    const { data, error } = await sb.from('sellers').update(allowed).eq('id', sellerId).select('*').single();
    if (error) throw error;
    return mapSeller(data);
  }
  const seller = SELLERS.find((s) => s.id === sellerId);
  if (seller) {
    if (patch.category) seller.category = patch.category;
  }
  return respond(seller ? { ...seller } : null);
}

export async function listPaymentIdentifiers(sellerId) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('payment_identifiers').select('id, kind, masked_value, created_at').eq('seller_id', sellerId).order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => ({ id: row.id, kind: row.kind, maskedValue: row.masked_value, createdAt: row.created_at }));
  }
  return respond(MOCK_PAYMENT_IDENTIFIERS.filter((x) => x.sellerId === sellerId).map(({ sellerId, ...rest }) => rest));
}

export async function addPaymentIdentifier(sellerId, kind, rawValue) {
  if (!rawValue || !String(rawValue).trim()) throw new Error('Value is required.');
  const sb = getSupabase();
  if (sb) {
    // Hashing and masking happen on the server via a SECURITY DEFINER RPC.
    // The raw value is never stored or returned.
    const { data, error } = await sb.rpc('add_payment_identifier', {
      p_seller_id: sellerId,
      p_kind: kind,
      p_value: String(rawValue).trim(),
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new Error('Could not add payment identifier.');
    return { id: row.id, kind: row.kind, maskedValue: row.masked_value, createdAt: row.created_at };
  }
  const masked = maskValue(kind, rawValue);
  const hash = await sha256Hex(rawValue);
  const item = { id: `pi-${Date.now()}`, sellerId, kind, maskedValue: masked, valueHash: hash, createdAt: new Date().toISOString() };
  MOCK_PAYMENT_IDENTIFIERS.push(item);
  return respond(item);
}

export async function removePaymentIdentifier(id) {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('payment_identifiers').delete().eq('id', id);
    if (error) throw error;
    return { ok: true };
  }
  const idx = MOCK_PAYMENT_IDENTIFIERS.findIndex((x) => x.id === id);
  if (idx >= 0) MOCK_PAYMENT_IDENTIFIERS.splice(idx, 1);
  return respond({ ok: true });
}

export async function matchPaymentIdentifier(sellerId, transactionRef) {
  if (!transactionRef) return false;
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.rpc('match_payment_identifier', {
      p_seller_id: sellerId,
      p_value: String(transactionRef).trim(),
    });
    if (error) throw error;
    return Boolean(data);
  }
  const hash = await sha256Hex(transactionRef);
  return MOCK_PAYMENT_IDENTIFIERS.some((x) => x.sellerId === sellerId && x.valueHash === hash);
}

/* ---------- Seller verification (Phase 9.5) ---------- */

const MOCK_VERIFICATIONS = [];

export async function getVerification(sellerId) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('seller_verifications').select('*').eq('seller_id', sellerId).maybeSingle();
    if (error) throw error;
    return data ? { id: data.id, sellerId: data.seller_id, status: data.status, notes: data.notes, scheduledAt: data.scheduled_at, verifiedAt: data.verified_at, verifiedBy: data.verified_by } : { sellerId, status: 'not_started', notes: null, scheduledAt: null, verifiedAt: null, verifiedBy: null };
  }
  const found = MOCK_VERIFICATIONS.find((x) => x.sellerId === sellerId);
  return respond(found || { sellerId, status: 'not_started', notes: null, scheduledAt: null, verifiedAt: null, verifiedBy: null });
}

export async function scheduleVerification(sellerId) {
  const sb = getSupabase();
  const now = new Date().toISOString();
  if (sb) {
    const { data: existing } = await sb.from('seller_verifications').select('id').eq('seller_id', sellerId).maybeSingle();
    if (existing) {
      const { data, error } = await sb.from('seller_verifications').update({ status: 'video_call_scheduled', scheduled_at: now, updated_at: now }).eq('id', existing.id).select('*').single();
      if (error) throw error;
      return { id: data.id, sellerId: data.seller_id, status: data.status, notes: data.notes, scheduledAt: data.scheduled_at, verifiedAt: data.verified_at, verifiedBy: data.verified_by };
    }
    const { data, error } = await sb.from('seller_verifications').insert({ seller_id: sellerId, status: 'video_call_scheduled', scheduled_at: now }).select('*').single();
    if (error) throw error;
    return { id: data.id, sellerId: data.seller_id, status: data.status, notes: data.notes, scheduledAt: data.scheduled_at, verifiedAt: data.verified_at, verifiedBy: data.verified_by };
  }
  let found = MOCK_VERIFICATIONS.find((x) => x.sellerId === sellerId);
  if (!found) {
    found = { id: `v-${Date.now()}`, sellerId, status: 'video_call_scheduled', notes: null, scheduledAt: now, verifiedAt: null, verifiedBy: null };
    MOCK_VERIFICATIONS.push(found);
  } else {
    found.status = 'video_call_scheduled';
    found.scheduledAt = now;
  }
  return respond(found);
}

export async function setVerificationStatus(sellerId, { status, notes = null, by = null }) {
  const sb = getSupabase();
  const now = new Date().toISOString();
  if (sb) {
    const { data: existing } = await sb.from('seller_verifications').select('id').eq('seller_id', sellerId).maybeSingle();
    const verifiedAt = status === 'verified' ? now : null;
    const verifiedBy = status === 'verified' ? by : null;
    if (existing) {
      const { data, error } = await sb.from('seller_verifications').update({ status, notes, verified_at: verifiedAt, verified_by: verifiedBy, updated_at: now }).eq('id', existing.id).select('*').single();
      if (error) throw error;
      await sb.from('audit_log').insert({ actor_id: by || null, action: `verification_${status}`, target: sellerId, reason: notes || null });
      try { await recomputeSellerTier(sellerId); } catch { /* best effort */ }
      return { id: data.id, sellerId: data.seller_id, status: data.status, notes: data.notes, scheduledAt: data.scheduled_at, verifiedAt: data.verified_at, verifiedBy: data.verified_by };
    }
    const { data, error } = await sb.from('seller_verifications').insert({ seller_id: sellerId, status, notes, verified_at: verifiedAt, verified_by: verifiedBy }).select('*').single();
    if (error) throw error;
    await sb.from('audit_log').insert({ actor_id: by || null, action: `verification_${status}`, target: sellerId, reason: notes || null });
    return { id: data.id, sellerId: data.seller_id, status: data.status, notes: data.notes, scheduledAt: data.scheduled_at, verifiedAt: data.verified_at, verifiedBy: data.verified_by };
  }
  let found = MOCK_VERIFICATIONS.find((x) => x.sellerId === sellerId);
  if (!found) {
    found = { id: `v-${Date.now()}`, sellerId, status, notes, scheduledAt: null, verifiedAt: status === 'verified' ? now : null, verifiedBy: status === 'verified' ? by : null };
    MOCK_VERIFICATIONS.push(found);
  } else {
    found.status = status;
    found.notes = notes;
    found.verifiedAt = status === 'verified' ? now : found.verifiedAt;
  }
  return respond(found);
}

/* ---------- Orders (seller dashboard) ---------- */

/**
 * List orders for a seller.
 * @param {string} [sellerId]
 * @returns {Promise<import('./types.js').Order[]>}
 */
export async function listOrders(sellerId) {
  const sb = getSupabase();
  if (!sb) {
    const found = sellerId ? ORDERS.filter((o) => o.sellerId === sellerId) : ORDERS;
    return respond(found);
  }
  // No orders table exists yet; return an empty list so the dashboard shows an empty state.
  return [];
}

/* ---------- Ops (Phase 5) ---------- */

/** Flagged community posts for the moderation queue. @returns {Promise<any[]>} */
export async function listFlaggedPosts() {
  const sb = getSupabase();
  if (!sb) return respond(FLAGGED_POSTS);
  const { data, error } = await sb.from('moderation_queue').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((row) => ({
    id: row.id,
    targetType: row.target_type,
    targetId: row.target_id,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
  }));
}


/** Seller onboarding checklist steps. @returns {Promise<any[]>} */
export async function listOnboardingSteps() {
  return respond(ONBOARDING_STEPS);
}

/* ---------- Users and counts ---------- */


/** @returns {Promise<import('./types.js').User[]>} */
export async function listUsers() {
  const sb = getSupabase();
  if (!sb) return respond(USERS);
  const { data, error } = await sb.from('profiles').select('id,email,display_name,role').order('email', { ascending: true });
  if (error) throw error;
  return (data || []).map((row) => ({ id: row.id, email: row.email, displayName: row.display_name, role: row.role }));
}

/**
 * Small summary for the admin overview stub.
 * @returns {Promise<{ sellers: number, openReports: number, posts: number, confirmations: number }>}
 */
export async function getAdminCounts() {
  const sb = getSupabase();
  if (!sb) {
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
  const [sellers, openReports, awaitingReply, inReview, flagged, auditEntries, posts, confirmations] = await Promise.all([
    sb.from('sellers').select('id', { count: 'exact', head: true }),
    sb.from('reports').select('id', { count: 'exact', head: true }).not('status', 'in', '(resolved,dismissed,confirmed)'),
    sb.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'awaiting_reply'),
    sb.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'in_review'),
    sb.from('moderation_queue').select('id', { count: 'exact', head: true }),
    sb.from('audit_log').select('id', { count: 'exact', head: true }),
    sb.from('posts').select('id', { count: 'exact', head: true }),
    sb.from('confirmations').select('id', { count: 'exact', head: true }),
  ]);
  return {
    sellers: sellers.count || 0,
    openReports: openReports.count || 0,
    awaitingReply: awaitingReply.count || 0,
    inReview: inReview.count || 0,
    flagged: flagged.count || 0,
    auditEntries: auditEntries.count || 0,
    posts: posts.count || 0,
    confirmations: confirmations.count || 0,
  };
}

/* ---------- Phase 8: confirmations ---------- */

function getMockConfirmations() {
  if (!globalThis.__MOCK_CONFIRMATIONS__) {
    globalThis.__MOCK_CONFIRMATIONS__ = CONFIRMATIONS.map((c) => ({
      id: c.id,
      token: c.id,
      sellerId: c.sellerId,
      buyerId: c.buyerId || null,
      orderRef: c.orderRef,
      amount: c.amount,
      trackingRef: c.trackingRef,
      courier: c.courier || null,
      buyerContact: c.buyerContact || null,
      status: c.status,
      createdAt: c.createdAt,
      expiresAt: c.expiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      invited: c.invited !== false,
      buyerInitiated: c.buyerInitiated === true,
      trackingChecked: c.trackingChecked === true,
    }));
  }
  return globalThis.__MOCK_CONFIRMATIONS__;
}

export async function createConfirmation({ sellerId, orderRef, amount, buyerId = null, courier = null, buyerContact = null, trackingRef = null, expiresInHours = 168, invited = true, initiatedBy = null }) {
  if (initiatedBy === 'buyer') invited = false;
  if (initiatedBy === 'seller') invited = true;
  const sb = getSupabase();
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString();
  if (!sb) {
    const list = getMockConfirmations();
    if (list.some((c) => c.sellerId === sellerId && c.orderRef === orderRef)) {
      throw new Error('Duplicate confirmation.');
    }
    const id = `c-${Date.now()}`;
    const token = `tok-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const created = {
      id,
      token,
      sellerId,
      buyerId,
      orderRef,
      amount,
      courier,
      buyerContact,
      trackingRef,
      status: 'pending',
      createdAt: new Date().toISOString(),
      expiresAt,
      invited,
      buyerInitiated: !invited,
      trackingChecked: false,
    };
    list.push(created);
    return respond(created);
  }
  const { data, error } = await sb.rpc('create_confirmation', {
    p_seller_id: sellerId,
    p_order_ref: orderRef,
    p_amount: amount,
    p_buyer_id: buyerId,
    p_courier: courier,
    p_buyer_contact: buyerContact,
    p_tracking_ref: trackingRef,
    p_expires_in_hours: expiresInHours,
    p_invited: invited,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return {
    id: row.id,
    token: row.token,
    sellerId: row.seller_id,
    buyerId: row.buyer_id,
    orderRef: row.order_ref,
    amount: Number(row.amount),
    courier: row.courier,
    buyerContact: row.buyer_contact,
    trackingRef: row.tracking_ref,
    status: row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    invited: row.invited,
    buyerInitiated: !row.invited,
    trackingChecked: row.tracking_checked,
  };
}

export async function getConfirmationByToken(token) {
  const sb = getSupabase();
  if (!sb) {
    const found = getMockConfirmations().find((c) => c.token === token || c.id === token) || null;
    if (!found) return null;
    return respond({ ...found, token });
  }
  const { data, error } = await sb.rpc('get_confirmation_by_token', { p_token: token });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    id: row.id,
    token,
    sellerId: row.seller_id,
    buyerId: row.buyer_id,
    orderRef: row.order_ref,
    amount: Number(row.amount),
    trackingRef: row.tracking_ref,
    courier: row.courier,
    buyerContact: row.buyer_contact,
    status: row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    invited: row.invited,
    buyerInitiated: !row.invited,
    trackingChecked: row.tracking_checked,
  };
}

export async function submitConfirmation(token, status, options = {}) {
  const sb = getSupabase();
  const normalized = String(status || '').toLowerCase();
  const nextStatus = normalized === 'received' || normalized === 'ok' || normalized === 'confirmed' ? 'confirmed' : 'issue';
  if (!sb) {
    const list = getMockConfirmations();
    const conf = list.find((c) => c.token === token || c.id === token);
    if (!conf) return { token, status: 'not_found', ok: false };
    if (conf.expiresAt && new Date(conf.expiresAt) < new Date()) {
      return { token, status: 'expired', ok: false };
    }
    if (conf.status !== 'pending') {
      return { token, status: 'already_submitted', ok: false };
    }
    conf.status = nextStatus;
    conf.submittedAt = new Date().toISOString();
    return respond({ token, status: nextStatus, ok: true, id: conf.id });
  }
  const { data, error } = await sb.rpc('submit_confirmation', {
    p_token: token,
    p_status: status,
    p_submitter_id: options.submitterId || options.buyerId || null,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  const result = { token, status: row.status, ok: row.ok, id: row.id };
  if (row.ok && row.status === 'confirmed' && row.seller_id) {
    try { await recomputeSellerTier(row.seller_id); } catch { /* best effort */ }
  }
  return result;
}

/* ---------- Confirmation tracking check (Phase 9.5) ---------- */

export async function markTrackingChecked(confirmationId, by = null) {
  const sb = getSupabase();
  if (!sb) {
    const conf = getMockConfirmations().find((c) => c.id === confirmationId);
    if (conf) conf.trackingChecked = true;
    return respond({ confirmationId, trackingChecked: true, checkedAt: new Date().toISOString() });
  }
  const { data, error } = await sb.rpc('mark_confirmation_tracking_checked', {
    p_confirmation_id: confirmationId,
    p_by: by,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return { confirmationId: row.id, trackingChecked: row.tracking_checked, checkedAt: row.tracking_checked_at };
}


/* ---------- Phase 8: reports and audit ---------- */

export async function createReport({ sellerId, reporterId, transactionRef, amount = null, happenedAt = null, description = '' }) {
  if (!transactionRef || !String(transactionRef).trim()) {
    throw new Error('Transaction ID is required.');
  }
  const matched = await matchPaymentIdentifier(sellerId, String(transactionRef).trim());
  if (!matched) {
    throw new Error('Transaction ID does not match a payment identifier for this seller.');
  }
  const sb = getSupabase();
  const replyDueAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
  if (!sb) {
    return respond({
      id: `r-${Date.now()}`,
      sellerId,
      reporterId,
      status: 'awaiting_reply',
      transactionRef: String(transactionRef).trim(),
      amount,
      happenedAt,
      description,
      replyDueAt,
      createdAt: new Date().toISOString(),
    });
  }
  const { data, error } = await sb
    .from('reports')
    .insert({
      seller_id: sellerId,
      reporter_id: reporterId,
      transaction_ref: String(transactionRef).trim(),
      amount,
      happened_at: happenedAt,
      description,
      status: 'awaiting_reply',
      reply_due_at: replyDueAt,
    })
    .select('*')
    .single();
  if (error) throw error;
  return {
    id: data.id,
    sellerId: data.seller_id,
    reporterId: data.reporter_id,
    status: data.status,
    transactionRef: data.transaction_ref,
    amount: data.amount === null ? null : Number(data.amount),
    description: data.description,
    replyDueAt: data.reply_due_at,
    createdAt: data.created_at,
  };
}

export async function addReportReply(reportId, body, authorId) {
  const sb = getSupabase();
  if (!sb) {
    return respond({ id: `reply-${Date.now()}`, reportId, body, authorId, createdAt: new Date().toISOString() });
  }
  const { data, error } = await sb
    .from('report_replies')
    .insert({ report_id: reportId, author_id: authorId, body })
    .select('*')
    .single();
  if (error) throw error;
  return { id: data.id, reportId: data.report_id, body: data.body, authorId: data.author_id, createdAt: data.created_at };
}

export async function setReportDecision(reportId, { outcome, note, by }) {
  const status =
    outcome === 'confirmed' ? 'confirmed' : outcome === 'dismissed' ? 'dismissed' : 'resolved';
  const sb = getSupabase();
  if (!sb) {
    return respond({ reportId, outcome, status, note, at: new Date().toISOString(), by });
  }
  const { error: reportError } = await sb.from('reports').update({ status, decided_by: by, decided_at: new Date().toISOString() }).eq('id', reportId);
  if (reportError) throw reportError;
  const { error: auditError } = await sb.from('audit_log').insert({
    actor_id: null,
    action: `report_${status}`,
    target: reportId,
    reason: note,
  });
  if (auditError) throw auditError;
  return { reportId, outcome, status, note, at: new Date().toISOString(), by };
}

export async function listAudit() {
  const sb = getSupabase();
  if (!sb) {
    return respond(AUDIT_LOG.slice().sort((a, b) => b.at.localeCompare(a.at)));
  }
  const { data, error } = await sb.from('audit_log').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    action: row.action,
    target: row.target,
    reason: row.reason,
    at: row.created_at,
  }));
}

/* ---------- Report evidence and checks (Phase 9.5) ---------- */

export async function countReportsByReporterToday(reporterId) {
  const sb = getSupabase();
  if (!sb) return 0;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const { count, error } = await sb.from('reports').select('id', { count: 'exact', head: true }).eq('reporter_id', reporterId).gte('created_at', start.toISOString());
  if (error) throw error;
  return count || 0;
}

export async function hasDuplicateReport(sellerId, transactionRef) {
  const sb = getSupabase();
  if (!sb) return false;
  const { data, error } = await sb.from('reports').select('id').eq('seller_id', sellerId).eq('transaction_ref', String(transactionRef).trim()).limit(1);
  if (error) throw error;
  return (data || []).length > 0;
}

export async function uploadEvidence(reportId, file) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];
  const maxBytes = 5 * 1024 * 1024;
  if (!allowed.includes(file.type)) throw new Error('Unsupported file type.');
  if (file.size > maxBytes) throw new Error('File too large.');
  const sb = getSupabase();
  if (!sb) return { id: `ev-${Date.now()}`, reportId, fileName: file.name, storagePath: `mock/${file.name}`, createdAt: new Date().toISOString() };
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const path = `${reportId}/${safeName}`;
  const { error: uploadError } = await sb.storage.from('evidence').upload(path, file, { contentType: file.type });
  if (uploadError) throw uploadError;
  const { data, error } = await sb.from('report_evidence').insert({ report_id: reportId, storage_path: path, file_name: file.name, mime_type: file.type, size_bytes: file.size }).select('*').single();
  if (error) throw error;
  return { id: data.id, reportId: data.report_id, fileName: data.file_name, storagePath: data.storage_path, createdAt: data.created_at };
}

export async function listEvidence(reportId) {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.from('report_evidence').select('*').eq('report_id', reportId);
  if (error) throw error;
  return (data || []).map((row) => ({ id: row.id, reportId: row.report_id, fileName: row.file_name, storagePath: row.storage_path, mimeType: row.mime_type, sizeBytes: row.size_bytes, createdAt: row.created_at }));
}

export async function getEvidenceSignedUrl(storagePath, expiresIn = 60) {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.storage.from('evidence').createSignedUrl(storagePath, expiresIn);
  if (error) throw error;
  return data?.signedUrl || null;
}


/* ---------- Report appeals and public counts (Phase 9.5 Part 3) ---------- */

export async function submitAppeal(reportId, text, by = null) {
  const sb = getSupabase();
  if (!sb) {
    return respond({ reportId, appealText: text, appealedAt: new Date().toISOString(), by });
  }
  const { data, error } = await sb
    .from('reports')
    .update({ appeal_text: text, appealed_at: new Date().toISOString() })
    .eq('id', reportId)
    .is('appeal_text', null)
    .select('*')
    .single();
  if (error) throw error;
  return { reportId: data.id, appealText: data.appeal_text, appealedAt: data.appealed_at, by };
}

export async function decideAppeal(reportId, { outcome, note, by }) {
  const sb = getSupabase();
  if (!sb) {
    return respond({ reportId, outcome, note, by, at: new Date().toISOString() });
  }
  const { data: report, error: fetchError } = await sb.from('reports').select('decided_by').eq('id', reportId).maybeSingle();
  if (fetchError) throw fetchError;
  if (report?.decided_by && report.decided_by === by) {
    throw new Error('A different reviewer must decide the appeal.');
  }
  const status = outcome === 'confirmed' ? 'confirmed' : outcome === 'dismissed' ? 'dismissed' : 'resolved';
  const { error } = await sb.from('reports').update({
    appeal_decision: outcome,
    appeal_decided_by: by,
    appeal_decided_at: new Date().toISOString(),
    status,
  }).eq('id', reportId);
  if (error) throw error;
  const { error: auditError } = await sb.from('audit_log').insert({
    actor_id: by,
    action: 'appeal_decided',
    target: reportId,
    reason: note,
  });
  if (auditError) throw auditError;
  return { reportId, outcome, status, note, by, at: new Date().toISOString() };
}

export async function countOpenReports(sellerId) {
  const sb = getSupabase();
  if (!sb) {
    return REPORTS.filter((r) => r.sellerId === sellerId && !['resolved', 'dismissed', 'confirmed'].includes(r.status)).length;
  }
  const { count, error } = await sb
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .eq('seller_id', sellerId)
    .not('status', 'in', '(resolved,dismissed,confirmed)');
  if (error) throw error;
  return count || 0;
}


/* ---------- Tier recompute (Phase 9.5) ---------- */

export async function recomputeSellerTier(sellerId) {
  const sb = getSupabase();
  if (!sb) return null;
  const { data: seller } = await sb.from('sellers').select('*').eq('id', sellerId).maybeSingle();
  if (!seller) return null;
  const { data: confs } = await sb.from('confirmations').select('buyer_contact,buyer_id,tracking_checked').eq('seller_id', sellerId).eq('status', 'confirmed').eq('tracking_checked', true);
  const { data: reps } = await sb.from('reports').select('id,status').eq('seller_id', sellerId);
  const confirmed = (confs || []).length;
  const distinctBuyers = new Set((confs || []).map((c) => c.buyer_contact || c.buyer_id)).size;
  const activeSince = seller.active_since ? new Date(seller.active_since) : new Date(seller.created_at);
  const daysActive = Math.max(0, Math.floor((Date.now() - activeSince.getTime()) / (24 * 60 * 60 * 1000)));
  const total = (confs || []).length + (reps || []).length;
  const disputeRate = total > 0 ? ((reps || []).length / total) * 100 : 0;
  const openHardDisputes = (reps || []).filter((r) => r.status !== 'resolved' && r.status !== 'closed').length;
  const { data: ver } = await sb.from('seller_verifications').select('status').eq('seller_id', sellerId).maybeSingle();
  const identityVerified = ver?.status === 'verified';
  const tier = calculateTier({ confirmedDeliveries: confirmed, distinctBuyers, daysActive, disputeRate, openHardDisputes, identityVerified });
  await sb.from('sellers').update({ tier, confirmed_deliveries: confirmed, dispute_rate: disputeRate, open_disputes: openHardDisputes }).eq('id', sellerId);
  return tier;
}

/* ---------- Account export and deletion (Phase 9.5) ---------- */

export async function exportUserData(userId) {
  const sb = getSupabase();
  if (!sb) return { userId, exportedAt: new Date().toISOString(), reports: [], confirmations: [] };
  const [{ data: profile }, { data: reports }, { data: confirmations }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', userId).maybeSingle(),
    sb.from('reports').select('*').eq('reporter_id', userId),
    sb.from('confirmations').select('*').eq('buyer_id', userId),
  ]);
  return { userId, exportedAt: new Date().toISOString(), profile, reports: reports || [], confirmations: confirmations || [] };
}

export async function requestAccountDeletion(userId) {
  const sb = getSupabase();
  if (!sb) return { ok: true, message: 'Sample: nothing deleted.' };
  const { data: openReports } = await sb.from('reports').select('id').eq('reporter_id', userId).not('status', 'in', '(resolved,closed)');
  if ((openReports || []).length > 0) throw new Error('You have open reports. Resolve them before deleting your account.');
  const { error } = await sb.from('profiles').update({ deletion_requested_at: new Date().toISOString() }).eq('id', userId);
  if (error) throw error;
  return { ok: true, message: 'Deletion requested.' };
}

/* ---------- Phase 9: community ---------- */

const postRateLimiter = createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });

export async function createPost({ authorId, sellerId = null, lane = 'discussion', category = 'Fashion', type = 'question', body, proof = false, transactionId = null }) {
  if (!isAllowedPost(body)) {
    throw new Error('Post contains blocked content (phone number, UPI ID or address).');
  }
  if (lane === 'verified' && (!transactionId || !String(transactionId).trim())) {
    throw new Error('Verified posts require a transaction ID.');
  }
  if (!postRateLimiter.allow(authorId || 'anonymous')) {
    throw new Error('Rate limit reached. Try again later.');
  }
  const sb = getSupabase();
  if (!sb) {
    return respond({
      id: `p-${Date.now()}`,
      authorId,
      sellerId,
      lane,
      category,
      type,
      body,
      createdAt: new Date().toISOString(),
      helpful: 0,
      replies: [],
    });
  }
  const { data, error } = await sb
    .from('posts')
    .insert({
      author_id: authorId,
      seller_id: sellerId,
      lane,
      category,
      type,
      body,
      helpful: 0,
    })
    .select('*, author:profiles!author_id(id,email,display_name,role), seller:sellers!seller_id(id,handle,category,tier,confirmed_deliveries,independent_share,dispute_rate,open_disputes,active_since,status)')
    .single();
  if (error) throw error;
  return {
    id: data.id,
    authorId: data.author_id,
    sellerId: data.seller_id,
    lane: data.lane,
    category: data.category,
    type: data.type,
    body: data.body,
    createdAt: data.created_at,
    helpful: data.helpful ?? 0,
    replies: [],
    author: data.author ? { id: data.author.id, email: data.author.email, displayName: data.author.display_name, role: data.author.role } : undefined,
    seller: data.seller ? mapSeller(data.seller) : null,
  };
}

export async function addPostReply(postId, { authorId, body, isSellerReply = false }) {
  if (!isAllowedPost(body)) {
    throw new Error('Reply contains blocked content (phone number, UPI ID or address).');
  }
  const sb = getSupabase();
  if (!sb) {
    return respond({ id: `reply-${Date.now()}`, postId, authorId, body, createdAt: new Date().toISOString(), isSeller: isSellerReply });
  }
  const { data, error } = await sb
    .from('post_replies')
    .insert({ post_id: postId, author_id: authorId, body, is_seller_reply: isSellerReply })
    .select('*, author:profiles!author_id(id,email,display_name,role)')
    .single();
  if (error) throw error;
  return {
    id: data.id,
    postId: data.post_id,
    authorId: data.author_id,
    body: data.body,
    createdAt: data.created_at,
    isSeller: Boolean(data.is_seller_reply),
    author: data.author ? { id: data.author.id, email: data.author.email, displayName: data.author.display_name, role: data.author.role } : undefined,
  };
}

export async function toggleHelpful(postId, userId) {
  const sb = getSupabase();
  if (!sb) {
    return respond({ postId, userId, active: true });
  }
  const { data: existing } = await sb.from('post_helpful').select('id').eq('post_id', postId).eq('user_id', userId).maybeSingle();
  if (existing) {
    await sb.from('post_helpful').delete().eq('id', existing.id);
    await sb.rpc('decrement_helpful', { post_id: postId }).catch(() => {});
    return { postId, userId, active: false };
  }
  await sb.from('post_helpful').insert({ post_id: postId, user_id: userId });
  await sb.rpc('increment_helpful', { post_id: postId }).catch(() => {});
  return { postId, userId, active: true };
}

export async function reportPost(postId, reporterId, reason) {
  const sb = getSupabase();
  if (!sb) {
    return respond({ id: `pr-${Date.now()}`, postId, reporterId, reason, createdAt: new Date().toISOString() });
  }
  const { data, error } = await sb
    .from('post_reports')
    .insert({ post_id: postId, reporter_id: reporterId, reason })
    .select('*')
    .single();
  if (error) throw error;
  await sb.from('moderation_queue').insert({ target_type: 'post', target_id: postId, status: 'open' });
  return { id: data.id, postId: data.post_id, reporterId: data.reporter_id, reason: data.reason, createdAt: data.created_at };
}

export async function listModerationQueue() {
  const sb = getSupabase();
  if (!sb) {
    return respond([]);
  }
  const { data, error } = await sb.from('moderation_queue').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((row) => ({
    id: row.id,
    targetType: row.target_type,
    targetId: row.target_id,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
  }));
}

export async function moderatePost(queueId, { action, notes, by }) {
  const sb = getSupabase();
  if (!sb) {
    return respond({ queueId, action, notes, by, at: new Date().toISOString() });
  }
  const status = action === 'keep' ? 'closed' : 'actioned';
  const { error } = await sb.from('moderation_queue').update({ status, notes }).eq('id', queueId);
  if (error) throw error;
  await sb.from('audit_log').insert({ actor_id: by || null, action: 'moderate_post', target: String(queueId), reason: notes || action });
  return { queueId, action, notes, by, at: new Date().toISOString() };
}
