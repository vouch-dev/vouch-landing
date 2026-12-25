// Auth. Uses Supabase magic-link auth when VITE_SUPABASE_URL and
// VITE_SUPABASE_ANON_KEY are set. Falls back to the dev role switcher
// otherwise, so the preview still works without a backend.

import { getSupabase } from './supabase.js';
import { USERS } from '../mock/users.js';

const STORAGE_KEY = 'vouch-dev-role';
const ROLES = ['visitor', 'buyer', 'seller', 'admin'];
const CHANGE_EVENT = 'vouch-role-change';
const PENDING_ROLE_KEY = 'vouch-pending-role';

let cachedUser = null; // { id, email, role, displayName } | null
let initialAuthPromise = null;

function dispatchRoleChange() {
  if (typeof window === 'undefined') return;
  const role = cachedUser ? cachedUser.role : (getSupabase() ? 'visitor' : readDevRole());
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { role } }));
}

function readDevRole() {
  try {
    const role = localStorage.getItem(STORAGE_KEY);
    return ROLES.includes(role) ? role : 'visitor';
  } catch {
    return 'visitor';
  }
}

export function getDevRole() {
  const sb = getSupabase();
  if (sb) return cachedUser ? cachedUser.role : 'visitor';
  return readDevRole();
}

export function setDevRole(role) {
  const next = ROLES.includes(role) ? role : 'visitor';
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be blocked. The role just will not persist.
  }
  if (!getSupabase()) cachedUser = null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { role: next } }));
  }
}

async function loadProfile(supabaseUser) {
  const sb = getSupabase();
  if (!sb || !supabaseUser) {
    cachedUser = null;
    return;
  }
  const metadata = supabaseUser.user_metadata || {};
  const consentedAt = metadata.consented_at || null;
  try {
    const { data: profile } = await sb
      .from('profiles')
      .select('id, email, role, display_name')
      .eq('id', supabaseUser.id)
      .maybeSingle();
    if (profile) {
      if (consentedAt && !profile.consented_at) {
        await sb.from('profiles').update({ consented_at: consentedAt }).eq('id', profile.id);
      }
      cachedUser = {
        id: profile.id,
        email: profile.email || supabaseUser.email,
        role: profile.role || 'buyer',
        displayName: profile.display_name || supabaseUser.email,
      };
      return;
    }
    // Profile is created by the database trigger. If it is missing, do not
    // let the client create one with an arbitrary role.
    cachedUser = null;
  } catch {
    cachedUser = {
      id: supabaseUser.id,
      email: supabaseUser.email,
      role,
      displayName: supabaseUser.email,
    };
  }
}

export async function initAuth() {
  const sb = getSupabase();
  if (!sb) {
    initialAuthPromise = Promise.resolve();
    return initialAuthPromise;
  }
  if (initialAuthPromise) return initialAuthPromise;
  initialAuthPromise = (async () => {
    const { data } = await sb.auth.getSession();
    await loadProfile(data?.session?.user || null);
    sb.auth.onAuthStateChange(async (_event, session) => {
      await loadProfile(session?.user || null);
      dispatchRoleChange();
    });
  })();
  return initialAuthPromise;
}

export function getCurrentUser() {
  const sb = getSupabase();
  if (sb) return cachedUser;
  const role = readDevRole();
  if (role === 'visitor') return null;
  const found = USERS.find((u) => u.role === role);
  return found || null;
}

export function useSession() {
  const sb = getSupabase();
  if (sb) {
    const user = cachedUser;
    const role = user ? user.role : 'visitor';
    return { user, role, signedIn: Boolean(user) };
  }
  const role = readDevRole();
  const user = getCurrentUser();
  return { user, role, signedIn: Boolean(user) };
}

export function canAccess(access) {
  if (!access || access === 'public') return true;
  const { role, signedIn } = useSession();
  if (access === 'signed_in') return signedIn;
  return role === access;
}

export function onRoleChange(listener) {
  const handler = () => listener();
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

export async function signInWithMagicLink(email, role = 'buyer', consented = false) {
  const sb = getSupabase();
  if (!sb) return { error: new Error('Supabase is not configured.') };
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return { error: new Error('Email is required.') };

  // Pilot allowlist: only invited emails may sign in. Checked server-side.
  const { data: inviteRows, error: inviteError } = await sb.rpc('check_invite', {
    p_email: cleanEmail,
  });
  if (inviteError) return { error: inviteError };
  const invite = Array.isArray(inviteRows) ? inviteRows[0] : inviteRows;
  if (!invite) {
    return { error: new Error('This email is not on the pilot invite list.') };
  }

  const redirectTo = `${window.location.origin}/`;
  const { error } = await sb.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        consented_at: consented ? new Date().toISOString() : null,
      },
    },
  });
  if (error) {
    const msg = String(error.message || '');
    if (/database error saving new user/i.test(msg)) {
      return {
        error: new Error(
          'Sign-in failed: the database setup may be incomplete, or this email is not on the pilot invite list. ' +
            'Apply the auth migration (0014_part0_auth.sql) and add this email to public.invites, then try again.'
        ),
      };
    }
  }
  return { error: error || null };
}

export async function signOut() {
  const sb = getSupabase();
  if (sb) await sb.auth.signOut();
  cachedUser = null;
  dispatchRoleChange();
}