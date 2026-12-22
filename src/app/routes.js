// Route table from FRAMEWORK.md section 2. Real landing and legal pages (/, /privacy, /terms)
// are separate static pages and are not part of this app router.
// Access and feature flags follow FRAMEWORK.md sections 2 and 7.

import { getSeller, getConfirmation, getConfirmationByToken } from '../lib/api.js';
import { signinExtra, joinExtra, confirmExtra, checkEmailExtra } from '../pages/extras.js';
import { renderLookupPage } from '../pages/lookup.js';
import { renderReportPage } from '../pages/report.js';
import { renderHowItWorksPage, renderTiersPage, renderRulesPage, renderThanksPage } from '../pages/content.js';
import { renderSellerPage } from '../pages/seller.js';
import { renderCommunityPage } from '../pages/community.js';
import { renderThreadPage } from '../pages/thread.js';
import {
  renderAccountOverviewPage,
  renderConfirmationsPage,
  renderReportsPage,
  renderSettingsPage,
} from '../pages/account.js';
import {
  renderDashboardOverviewPage,
  renderOnboardingPage,
  renderOrdersPage,
  renderDisputesPage,
  renderSellerProfilePage,
} from '../pages/dashboard.js';
import {
  renderAdminOverviewPage,
  renderAdminReportsPage,
  renderAdminReportReviewPage,
  renderAdminSellersPage,
  renderAdminModerationPage,
  renderAdminAuditPage,
} from '../pages/admin.js';

/**
 * @typedef {Object} Route
 * @property {string} path
 * @property {string} title
 * @property {string} [description]
 * @property {'marketing'|'app'|'account'|'auth'|'minimal'|'admin'} layout
 * @property {'buyer'|'seller'} [variant]   For the account layout.
 * @property {import('../lib/types.js').Access} [access]
 * @property {keyof import('../lib/flags.js').FeatureFlags} [flag]
 * @property {(params: Record<string, string>) => Promise<any>} [load]
 * @property {(data: any, params: Record<string, string>) => Node|null} [extra]
 * @property {string} [emptyText]
 * @property {(params: Record<string, string>) => Node} [render]  Custom page renderer instead of a stub.
 */

/** @type {Route[]} */
export const ROUTES = [
  /* Marketing stubs */
  {
    path: '/thanks',
    title: 'Thanks for joining',
    description: 'Waitlist thank-you page.',
    layout: 'marketing',
    access: 'public',
    render: () => renderThanksPage(),
  },
  {
    path: '/how-it-works',
    title: 'How it works',
    description: 'Four steps: look up, pay, confirm, review.',
    layout: 'marketing',
    access: 'public',
    render: () => renderHowItWorksPage(),
  },
  {
    path: '/tiers',
    title: 'Trust tiers',
    description: 'Verified, Bronze, Silver and Gold. Tiers come from deliveries, time and disputes, never from a payment.',
    layout: 'marketing',
    access: 'public',
    render: () => renderTiersPage(),
  },
  {
    path: '/rules',
    title: 'Community and report rules',
    description: 'Short, plain rules for posts, reports and seller replies.',
    layout: 'marketing',
    access: 'public',
    render: () => renderRulesPage(),
  },

  /* App */
  {
    path: '/lookup',
    title: 'Check a seller',
    description: 'Search a seller by handle and see their sample record before you pay.',
    layout: 'app',
    access: 'public',
    flag: 'lookup',
    render: () => renderLookupPage(),
  },
  {
    path: '/seller/:handle',
    title: 'Seller profile',
    description: 'Trust summary, tiers, recent verified deliveries, and community posts. Sample seller data.',
    layout: 'app',
    access: 'public',
    flag: 'lookup',
    render: (params) => renderSellerPage(params),
  },
  {
    path: '/seller/:handle/report',
    title: 'Report a seller',
    description: 'Report a seller with payment proof and evidence.',
    layout: 'app',
    access: 'signed_in',
    render: (params) => renderReportPage(params),
  },
  {
    path: '/community',
    title: 'Community',
    description: 'Discussion and Verified lanes. Sample posts only.',
    layout: 'app',
    access: 'public',
    flag: 'community',
    render: () => renderCommunityPage(),
  },
  {
    path: '/community/:id',
    title: 'Community thread',
    description: 'One sample thread with seller replies. Read only.',
    layout: 'app',
    access: 'public',
    flag: 'community',
    render: (params) => renderThreadPage(params),
  },

  /* Auth */
  {
    path: '/signin',
    title: 'Sign in',
    description: 'Enter an email and get a magic link. Sample form only.',
    layout: 'auth',
    access: 'public',
    load: async () => ({ ok: true }),
    extra: () => signinExtra(),
  },
  {
    path: '/signin/check-email',
    title: 'Check your inbox',
    description: 'We sent a sign-in link to your email.',
    layout: 'auth',
    access: 'public',
    load: async () => ({ ok: true }),
    extra: () => checkEmailExtra(),
  },
  {
    path: '/join',
    title: 'Join Vouch',
    description: 'Choose Buyer or Seller. Sample screen only.',
    layout: 'auth',
    access: 'public',
    load: async () => ({ ok: true }),
    extra: () => joinExtra(),
  },

  /* Minimal */
  {
    path: '/confirm/:token',
    title: 'Confirm delivery',
    description: 'Buyer confirms a delivery in one screen. Nothing is saved.',
    layout: 'minimal',
    access: 'public',
    flag: 'confirmations',
    load: ({ token }) => getConfirmationByToken(token),
    extra: (confirmation) => confirmExtra(confirmation),
  },

  /* Buyer account */
  {
    path: '/account',
    title: 'Account overview',
    description: 'Your confirmations, reports and settings in one place. Sample records.',
    layout: 'account',
    variant: 'buyer',
    access: 'buyer',
    render: () => renderAccountOverviewPage(),
  },
  {
    path: '/account/confirmations',
    title: 'Confirmations',
    description: 'Orders waiting for your confirmation. Sample records.',
    layout: 'account',
    variant: 'buyer',
    access: 'buyer',
    flag: 'confirmations',
    render: () => renderConfirmationsPage(),
  },
  {
    path: '/account/reports',
    title: 'My reports',
    description: 'Reports you filed and their status. Sample records.',
    layout: 'account',
    variant: 'buyer',
    access: 'buyer',
    flag: 'reports',
    render: () => renderReportsPage(),
  },
  {
    path: '/account/settings',
    title: 'Settings',
    description: 'Profile, data and account deletion. Sample screen only.',
    layout: 'account',
    variant: 'buyer',
    access: 'buyer',
    render: () => renderSettingsPage(),
  },

  /* Seller dashboard */
  {
    path: '/dashboard',
    title: 'Seller overview',
    description: 'Tier, deliveries, onboarding checklist and recent orders. Sample records.',
    layout: 'account',
    variant: 'seller',
    access: 'seller',
    render: () => renderDashboardOverviewPage(),
  },
  {
    path: '/dashboard/onboarding',
    title: 'Verification checklist',
    description: 'Steps to verify a seller account. Sample screen only.',
    layout: 'account',
    variant: 'seller',
    access: 'seller',
    render: () => renderOnboardingPage(),
  },
  {
    path: '/dashboard/orders',
    title: 'Orders',
    description: 'Orders table with an add-order drawer. Sample records.',
    layout: 'account',
    variant: 'seller',
    access: 'seller',
    render: () => renderOrdersPage(),
  },
  {
    path: '/dashboard/disputes',
    title: 'Disputes',
    description: 'Disputes list with a reply drawer and a 72-hour reply window. Sample records.',
    layout: 'account',
    variant: 'seller',
    access: 'seller',
    flag: 'reports',
    render: () => renderDisputesPage(),
  },
  {
    path: '/dashboard/profile',
    title: 'Public profile',
    description: 'Public seller profile, badge and QR preview. Sample screen only.',
    layout: 'account',
    variant: 'seller',
    access: 'seller',
    render: () => renderSellerProfilePage(),
  },

  /* Admin */
  {
    path: '/admin',
    title: 'Admin overview',
    description: 'Counts overview for staff. Sample records.',
    layout: 'admin',
    access: 'admin',
    flag: 'admin',
    render: () => renderAdminOverviewPage(),
  },
  {
    path: '/admin/reports',
    title: 'Reports queue',
    description: 'Queue of reports for review. Sample records.',
    layout: 'admin',
    access: 'admin',
    flag: 'admin',
    render: () => renderAdminReportsPage(),
  },
  {
    path: '/admin/reports/:id',
    title: 'Report review',
    description: 'Report details, evidence, decision panel and audit trail. Use a sample id such as r-2001.',
    layout: 'admin',
    access: 'admin',
    flag: 'admin',
    render: (params) => renderAdminReportReviewPage(params),
  },
  {
    path: '/admin/sellers',
    title: 'Seller reviews',
    description: 'Seller verification requests. Sample records.',
    layout: 'admin',
    access: 'admin',
    flag: 'admin',
    render: () => renderAdminSellersPage(),
  },
  {
    path: '/admin/moderation',
    title: 'Flagged posts',
    description: 'Flagged community posts. Sample records.',
    layout: 'admin',
    access: 'admin',
    flag: 'admin',
    render: () => renderAdminModerationPage(),
  },
  {
    path: '/admin/audit',
    title: 'Audit log',
    description: 'Log of staff decisions with reasons. Sample records.',
    layout: 'admin',
    access: 'admin',
    flag: 'admin',
    render: () => renderAdminAuditPage(),
  },
];

/** Fallback route for unknown paths. */
export const NOT_FOUND = {
  path: '*',
  title: 'Page not found',
  layout: 'marketing',
  access: 'public',
};

const COMPILED = ROUTES.map((route) => {
  const keys = [];
  const source = route.path
    .split('/')
    .map((part) => {
      if (part.startsWith(':')) {
        keys.push(part.slice(1));
        return '([^/]+)';
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { route, keys, regex: new RegExp(`^${source}/?$`) };
}).sort((a, b) => b.keys.length - a.keys.length);

/**
 * Match a pathname to a route. Returns NOT_FOUND when nothing matches.
 * @param {string} pathname
 * @returns {{ route: Route, params: Record<string, string> }}
 */
export function matchRoute(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  for (const { route, keys, regex } of COMPILED) {
    const match = regex.exec(path);
    if (match) {
      /** @type {Record<string, string>} */
      const params = {};
      keys.forEach((key, i) => {
        params[key] = decodeURIComponent(match[i + 1]);
      });
      return { route, params };
    }
  }
  return { route: NOT_FOUND, params: {} };
}
