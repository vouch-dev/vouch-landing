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
  lookup: true, // Phase 3: seller lookup and seller profile are built
  reports: true, // Phase 5: buyer reports, seller disputes and admin report review are built
  community: true, // Phase 4: community feed and thread are built
  confirmations: true, // Phase 5: buyer confirmations are built
  tiers: true, // Phase 9.5: tier calculation is implemented and tested
  admin: true, // Phase 5: staff screens are built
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
