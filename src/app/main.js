// App preview entry. Built only when VITE_ENABLE_APP=true.
// Phase 2: router, six layouts, route stubs, mock state and dev tools.

import { startRouter } from './router.js';
import { initAuth } from '../lib/auth.js';
import { isSupabaseConfigured } from '../lib/supabase.js';

const root = document.getElementById('app');
if (!isSupabaseConfigured()) {
  if (root) {
    root.innerHTML = '<div style="padding:24px;text-align:center"><h1>Supabase is not configured</h1><p>Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON in your environment.</p></div>';
  }
} else {
  initAuth().then(() => startRouter(root));
}
