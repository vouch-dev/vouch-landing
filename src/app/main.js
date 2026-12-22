// App preview entry. Built only when VITE_ENABLE_APP=true.
// Phase 2: router, six layouts, route stubs, mock state and dev tools.

import { startRouter } from './router.js';

startRouter(document.getElementById('app'));
