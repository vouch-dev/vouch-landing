// Central CTA config for the landing page (and shared header on legal pages).
// VITE_PRIMARY_CTA is a public flag, never a secret. Vite inlines it at build time.
//   waitlist (default): the main CTA opens the Tally waitlist form.
//   app: the main CTA goes to /signin, and a secondary waitlist link stays on the landing page.
// Keep this file free of app-only code. It is imported by the shared script.js entry.

export type PrimaryCta = 'waitlist' | 'app';

export const TALLY_FORM_ID = 'gbAxGD';
export const TALLY_SCRIPT_SRC = 'https://tally.so/widgets/embed.js';
export const TALLY_FALLBACK_URL = `https://tally.so/r/${TALLY_FORM_ID}`;
export const APP_SIGNIN_PATH = '/signin';

const env = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env || {});
const requested = String(env.VITE_PRIMARY_CTA || 'waitlist').trim().toLowerCase();

/** Active primary CTA. Anything other than "app" falls back to "waitlist". */
export const PRIMARY_CTA: PrimaryCta = requested === 'app' ? 'app' : 'waitlist';

export type CtaCopy = {
  /** Label for every main call-to-action button and link. */
  primaryLabel: string;
  /** Label for the Tally waitlist form. */
  waitlistLabel: string;
  /** Show the small "Not ready yet? Join the waitlist" link in app mode. */
  showSecondaryWaitlist: boolean;
  secondaryWaitlistLabel: string;
  /** Show the "Sign in" nav item in app mode. */
  showNavSignIn: boolean;
  navSignInLabel: string;
};

export const CTA_COPY: Record<PrimaryCta, CtaCopy> = {
  waitlist: {
    primaryLabel: 'Join waitlist',
    waitlistLabel: 'Join waitlist',
    showSecondaryWaitlist: false,
    secondaryWaitlistLabel: '',
    showNavSignIn: false,
    navSignInLabel: 'Sign in',
  },
  app: {
    primaryLabel: 'Sign in',
    waitlistLabel: 'Join waitlist',
    showSecondaryWaitlist: true,
    secondaryWaitlistLabel: 'Not ready yet? Join the waitlist',
    showNavSignIn: true,
    navSignInLabel: 'Sign in',
  },
};

function pageParams(search?: string): URLSearchParams {
  const value = typeof search === 'string' ? search : typeof window !== 'undefined' ? window.location.search : '';
  return new URLSearchParams(value);
}

/**
 * Tally fallback URL with the same tags used today: utm_source -> source,
 * utm_campaign -> campaign.
 */
export function tallyCtaUrl(search?: string): string {
  const params = pageParams(search);
  const source = params.get('utm_source');
  const campaign = params.get('utm_campaign');
  const query: string[] = [];
  if (source) query.push('source=' + encodeURIComponent(source));
  if (campaign) query.push('campaign=' + encodeURIComponent(campaign));
  return query.length ? `${TALLY_FALLBACK_URL}?${query.join('&')}` : TALLY_FALLBACK_URL;
}

/** Hidden fields for the Tally popup. Matches today's behaviour. */
export function tallyHiddenFields(search?: string): Record<string, string> {
  const params = pageParams(search);
  const fields: Record<string, string> = {};
  const source = params.get('utm_source');
  const campaign = params.get('utm_campaign');
  if (source) fields.source = source;
  if (campaign) fields.campaign = campaign;
  return fields;
}

/**
 * /signin URL that keeps every utm_* parameter from the current page
 * (utm_source, utm_medium, utm_campaign, utm_term, utm_content and any other utm_*).
 */
export function appCtaUrl(search?: string): string {
  const params = pageParams(search);
  const out = new URLSearchParams();
  params.forEach((value, key) => {
    if (key.toLowerCase().startsWith('utm_') && value) out.append(key, value);
  });
  const query = out.toString();
  return query ? `${APP_SIGNIN_PATH}?${query}` : APP_SIGNIN_PATH;
}
