// App preview entry. Built only when VITE_ENABLE_APP=true.
// Phase 0: a small placeholder so the flag, banner and DevRoleSwitcher can be verified.
// Phase 1 replaces this with the real router, layouts and pages.

import { createPreviewBanner } from './Banner.js';
import { createDevRoleSwitcher } from './DevRoleSwitcher.js';

const app = document.getElementById('app');

if (app) {
  const heading = document.createElement('h1');
  heading.textContent = 'Vouch app preview';
  heading.style.cssText = 'font-size:32px;letter-spacing:-0.02em;margin:0 0 8px;';

  const note = document.createElement('p');
  note.textContent =
    'App routes are enabled for preview builds. Routes, layouts and sample data arrive in the next phases.';
  note.style.cssText = 'color:var(--muted);margin:0 0 24px;';

  app.append(heading, note);

  document.body.prepend(createPreviewBanner());
  document.body.append(createDevRoleSwitcher());
}
