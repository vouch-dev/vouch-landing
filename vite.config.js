import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { writeFileSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';

const page = (file) => fileURLToPath(new URL(file, import.meta.url));

// Dev and preview server routing:
// - real pages: /, /privacy, /terms
// - preview pages: /app, /_components
// - app routes: every other extension-less path goes to app.html (the single-page app)
// Production (VITE_ENABLE_APP unset) keeps only the real pages and the clean URLs.
function serveRoutes(appEnabled) {
  const realPages = new Set(['/', '/privacy', '/terms', '/privacy/', '/terms/']);
  const rewrite = (req, _res, next) => {
    const [path, query] = req.url.split('?');
    const q = query ? `?${query}` : '';

    if (!appEnabled) {
      const match = /^\/(privacy|terms)\/?$/.exec(path);
      if (match) req.url = `/${match[1]}.html${q}`;
      return next();
    }

    if (/^\/_components\/?$/.test(path)) {
      req.url = `/components.html${q}`;
      return next();
    }
    if (/^\/app\/?$/.test(path)) {
      req.url = `/app.html${q}`;
      return next();
    }
    if (/^\/privacy\/?$/.test(path)) {
      req.url = `/privacy.html${q}`;
      return next();
    }
    if (/^\/terms\/?$/.test(path)) {
      req.url = `/terms.html${q}`;
      return next();
    }
    if (path === '/') {
      req.url = `/app.html${q}`;
      return next();
    }

    // Any other path that is not a file or asset is an app route (or the app 404 page).
    // Handles can contain dots (for example @pixelbazaar.in), so only known file
    // extensions count as files.
    const fileExt = /\.(js|mjs|css|map|png|jpe?g|gif|svg|ico|webp|avif|woff2?|ttf|otf|html|json|txt|xml|webmanifest|wasm)$/i;
    const isAsset =
      path.startsWith('/@') ||
      path.startsWith('/src/') ||
      path.startsWith('/node_modules/') ||
      path.startsWith('/assets/') ||
      fileExt.test(path);
    if (!realPages.has(path) && !isAsset) {
      req.url = `/app.html${q}`;
      return next();
    }
    next();
  };
  return {
    name: 'vouch-serve-routes',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

// Preview builds (VITE_ENABLE_APP=true) must never be indexed.
function noindex() {
  return {
    name: 'vouch-noindex',
    transformIndexHtml(html) {
      if (/<meta[^>]+name=["']robots["']/i.test(html)) return html;
      return html.replace(/<head[^>]*>/i, (head) => `${head}\n<meta name="robots" content="noindex, nofollow">`);
    },
  };
}

// Cloudflare Pages SPA fallback for preview builds: any path that is not a real
// file is served as app.html with a 200 status, so client routes such as
// /lookup and /community open directly. Written only when the app is enabled,
// so production builds keep app routes hidden. Destination uses the clean URL
// /app (not /app.html) to avoid a clean-URL redirect loop on Pages.
function spaFallback(appEnabled) {
  return {
    name: 'vouch-spa-fallback',
    closeBundle() {
      if (!appEnabled) return;
      const target = resolve(process.cwd(), 'dist', '_redirects');
      writeFileSync(target, '/assets/* /assets/:splat 200\n/* /app 200\n');
      copyFileSync(resolve(process.cwd(), 'dist', 'app.html'), resolve(process.cwd(), 'dist', '404.html'));
      // Preview builds serve the app at the root address.
      copyFileSync(resolve(process.cwd(), 'dist', 'app.html'), resolve(process.cwd(), 'dist', 'index.html'));

    },
  };
}

export default defineConfig(({ mode }) => {
  // VITE_ENABLE_APP defaults to false. Only the exact string "true" enables the app.
  const env = loadEnv(mode, process.cwd(), '');
  const appEnabled = env.VITE_ENABLE_APP === 'true';

  const input = {
    main: page('./index.html'),
    privacy: page('./privacy.html'),
    terms: page('./terms.html'),
    notFound: page('./404.html'),
  };
  if (appEnabled) {
    input.app = page('./app.html');
    input.components = page('./components.html');
  }

  return {
    plugins: [serveRoutes(appEnabled), ...(appEnabled ? [noindex()] : []), spaFallback(appEnabled)],
    build: {
      rollupOptions: {
        input,
      },
    },
  };
});
