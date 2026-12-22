// Trust tier rules and badge explanations. Starting thresholds from README.
// Tiers come from deliveries, time and disputes, never from a payment.

import { TIER_LABELS } from './format.js';

/** @type {import('./types.js').Tier[]} */
export const TIER_ORDER = ['unverified', 'verified', 'bronze', 'silver', 'gold'];

/** Starting thresholds (README). Deliveries / different buyers / days active. */
export const TIER_THRESHOLDS = {
  unverified: { deliveries: 0, buyers: 0, days: 0 },
  verified: { deliveries: 0, buyers: 0, days: 0 },
  bronze: { deliveries: 10, buyers: 8, days: 30 },
  silver: { deliveries: 30, buyers: 20, days: 90 },
  gold: { deliveries: 100, buyers: 60, days: 180 },
};

/** Short plain-language meaning of each badge, for the popover and rail card. */
export const TIER_MEANINGS = {
  unverified: {
    title: 'Unverified',
    text: 'No confirmed deliveries yet and identity checks are not done. Treat this seller with care and pay in a way you can reverse.',
  },
  verified: {
    title: 'Verified',
    text: 'Identity and payment details are checked by Vouch. There is no delivery record yet.',
  },
  bronze: {
    title: 'Bronze',
    text: 'At least 10 confirmed deliveries from 8 different buyers over 30 days, with no open hard-evidence disputes.',
  },
  silver: {
    title: 'Silver',
    text: 'At least 30 confirmed deliveries from 20 different buyers over 90 days, with under 5% of orders disputed.',
  },
  gold: {
    title: 'Gold',
    text: 'At least 100 confirmed deliveries from 60 different buyers over 180 days, with under 3% of orders disputed.',
  },
};

/**
 * Next tier and progress from the seller's confirmed deliveries.
 * @param {import('./types.js').Seller} seller
 * @returns {{ next: import('./types.js').Tier | null, current: number, needed: number, pct: number, label: string }}
 */
export function tierProgress(seller) {
  const idx = TIER_ORDER.indexOf(seller.tier);
  const next = idx >= 0 && idx < TIER_ORDER.length - 1 ? TIER_ORDER[idx + 1] : null;
  const current = seller.confirmedDeliveries;
  if (!next) {
    return { next: null, current, needed: current, pct: 100, label: 'Top tier reached' };
  }
  const needed = TIER_THRESHOLDS[next].deliveries;
  const pct = needed > 0 ? Math.min(100, Math.round((current / needed) * 100)) : 100;
  return {
    next,
    current,
    needed,
    pct,
    label: `${current} of ${needed} confirmed deliveries to ${TIER_LABELS[next]}`,
  };
}

/**
 * Calculate a seller's trust tier from confirmed delivery stats.
 * Tiers come from deliveries, distinct buyers, time and disputes. Never from payment.
 * @param {{ confirmedDeliveries?: number, distinctBuyers?: number, daysActive?: number, disputeRate?: number, openHardDisputes?: number, identityVerified?: boolean }} stats
 * @returns {import('./types.js').Tier}
 */
export function calculateTier(stats = {}) {
  const confirmedDeliveries = Number(stats.confirmedDeliveries || 0);
  const distinctBuyers = Number(stats.distinctBuyers || 0);
  const daysActive = Number(stats.daysActive || 0);
  const disputeRate = Number(stats.disputeRate || 0);
  const openHardDisputes = Number(stats.openHardDisputes || 0);
  const identityVerified = Boolean(stats.identityVerified);

  if (openHardDisputes > 0) return 'unverified';
  if (
    confirmedDeliveries >= 100 &&
    distinctBuyers >= 60 &&
    daysActive >= 180 &&
    disputeRate < 3
  ) {
    return 'gold';
  }
  if (
    confirmedDeliveries >= 30 &&
    distinctBuyers >= 20 &&
    daysActive >= 90 &&
    disputeRate < 5
  ) {
    return 'silver';
  }
  if (
    confirmedDeliveries >= 10 &&
    distinctBuyers >= 8 &&
    daysActive >= 30
  ) {
    return 'bronze';
  }
  if (confirmedDeliveries === 0 && identityVerified) return 'verified';
  return 'unverified';
}

/** Status text for a seller record. */
export function sellerStatus(seller) {
  if (seller.status === 'dispute_open') return { tone: 'danger', label: 'Dispute open' };
  if (seller.status === 'suspended') return { tone: 'danger', label: 'Suspended' };
  if (seller.status === 'active') return { tone: 'ok', label: 'Verified seller' };
  return { tone: 'muted', label: 'Not checked' };
}
