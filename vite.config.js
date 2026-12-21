import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';

const page = (file) => fileURLToPath(new URL(file, import.meta.url));

// Serve /privacy, /terms and (in preview) /app and /_components from their HTML files
// in dev and preview. Cloudflare Pages does the clean URLs automatically in production.
function cleanUrls(appEnabled) {
  const pattern = appEnabled
    ? /^\/(privacy|terms|app)\/?$/
    : /^\/(privacy|terms)\/?$/;
  const rewrite = (req, _res, next) => {
    const [path, query] = req.url.split('?');
    const q = query ? `?${query}` : '';
    if (appEnabled && /^\/_components\/?$/.test(path)) {
      req.url = `/components.html${q}`;
      return next();
    }
    const match = pattern.exec(path);
    if (match) {
      req.url = `/${match[1]}.html${q}`;
    }
    next();
  };
  return {
    name: 'vouch-clean-urls',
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
    plugins: [cleanUrls(appEnabled), ...(appEnabled ? [noindex()] : [])],
    build: {
      rollupOptions: {
        input,
      },
    },
  };
});
