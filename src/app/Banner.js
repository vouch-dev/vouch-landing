// Preview banner. Shown on preview builds (VITE_ENABLE_APP=true) and in ?demo=1 mode.
// The solid accent keeps white text readable in both light and dark themes.
// Usage: document.body.prepend(createPreviewBanner())

import { demoModeActive, isPreviewBuild } from './demo.js';
import { isSupabaseConfigured } from '../lib/supabase.js';

export function createPreviewBanner() {
  const el = document.createElement('div');
  el.className = 'preview-banner';
  el.setAttribute('role', 'status');
  if (demoModeActive()) {
    el.textContent = 'Demo mode. Sample data, nothing is saved.';
  } else if (isSupabaseConfigured()) {
    el.textContent = 'Private pilot';
  } else {
    el.textContent = 'Demo mode. Sample data, nothing is saved.';
  }
  el.style.cssText =
    'position:sticky;top:0;z-index:50;background:var(--accent-solid);color:var(--accent-on);' +
    'font-size:14px;font-weight:600;text-align:center;padding:10px 16px;';
  return el;
}

export default createPreviewBanner;