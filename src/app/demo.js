// Demo mode for the preview branch.
// App routes live only in preview builds (VITE_ENABLE_APP=true). Visiting any app
// page with ?demo=1 turns demo mode on for this browser tab, keeps the
// "Framework preview. Nothing is saved." banner visible, and marks the page
// with data-demo="1". Production builds (VITE_ENABLE_APP=false) do not include
// this entry, so ?demo=1 does nothing there.

const STORAGE_KEY = 'vouch-demo';

/** True only in preview builds. Read at build time so production drops this code. */
export function isPreviewBuild() {
  return import.meta.env.VITE_ENABLE_APP === 'true';
}

/** True when the current URL asks for demo mode: ?demo=1 (or ?demo=true). */
export function demoRequested() {
  const value = new URLSearchParams(window.location.search).get('demo');
  return value === '1' || value === 'true';
}

/**
 * Demo mode is on in preview builds when the URL asks for it or this tab already
 * entered demo mode earlier. Production always returns false.
 */
export function demoModeActive() {
  if (!isPreviewBuild()) return false;
  const requested = demoRequested();
  try {
    if (requested) {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
      return true;
    }
    return window.sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    // Storage can be blocked. Fall back to the URL only.
    return requested;
  }
}

/** Turn demo mode off for this tab. */
export function clearDemoMode() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

export { STORAGE_KEY as DEMO_STORAGE_KEY };
