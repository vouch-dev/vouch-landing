// Auth stub. No real sign-in. useSession() returns the current dev user,
// picked by the DevRoleSwitcher (visitor, buyer, seller, admin).
// A real auth provider replaces the internals later.

import { USERS } from '../mock/users.js';

/** @typedef {import('./types.js').Role} Role */
/** @typedef {import('./types.js').User} User */

const STORAGE_KEY = 'vouch-dev-role';
const ROLES = ['visitor', 'buyer', 'seller', 'admin'];
const CHANGE_EVENT = 'vouch-role-change';

/** @returns {Role} */
export function getDevRole() {
  try {
    const role = localStorage.getItem(STORAGE_KEY);
    return ROLES.includes(role) ? role : 'visitor';
  } catch {
    return 'visitor';
  }
}

/**
 * Set the current dev role and notify listeners.
 * @param {Role} role
 */
export function setDevRole(role) {
  const next = ROLES.includes(role) ? role : 'visitor';
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be blocked. The role just will not persist.
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { role: next } }));
  }
}

/**
 * Current dev user. Returns null for a visitor.
 * @returns {User | null}
 */
export function getCurrentUser() {
  const role = getDevRole();
  if (role === 'visitor') return null;
  const found = USERS.find((u) => u.role === role);
  return found || null;
}

/**
 * Session stub.
 * @returns {{ user: User | null, role: Role, signedIn: boolean }}
 */
export function useSession() {
  const role = getDevRole();
  const user = getCurrentUser();
  return { user, role, signedIn: Boolean(user) };
}

/**
 * Check a route access rule against the current dev role.
 * @param {import('./types.js').Access} access
 * @returns {boolean}
 */
export function canAccess(access) {
  if (!access || access === 'public') return true;
  const { role, signedIn } = useSession();
  if (access === 'signed_in') return signedIn;
  return role === access;
}

/**
 * Listen for dev role changes. Returns an unsubscribe function.
 * @param {() => void} listener
 * @returns {() => void}
 */
export function onRoleChange(listener) {
  window.addEventListener(CHANGE_EVENT, listener);
  return () => window.removeEventListener(CHANGE_EVENT, listener);
}
