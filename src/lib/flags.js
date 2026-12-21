// Feature flags. All start false. Pages check a flag and show ComingSoon
// over the real layout until the feature is built.

/**
 * @typedef {Object} FeatureFlags
 * @property {boolean} lookup
 * @property {boolean} reports
 * @property {boolean} community
 * @property {boolean} confirmations
 * @property {boolean} tiers
 * @property {boolean} admin
 */

/** @type {FeatureFlags} */
export const flags = {
  lookup: false,
  reports: false,
  community: false,
  confirmations: false,
  tiers: false,
  admin: false,
};

/** Human labels for each flag, used in stub pages and docs. */
export const FLAG_LABELS = {
  lookup: 'Seller lookup',
  reports: 'Reports and disputes',
  community: 'Community',
  confirmations: 'Delivery confirmations',
  tiers: 'Trust tiers',
  admin: 'Staff tools',
};

/**
 * @param {keyof FeatureFlags} key
 * @returns {boolean}
 */
export function isFlagOn(key) {
  return Boolean(flags[key]);
}
