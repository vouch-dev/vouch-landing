import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const page = (file) => fileURLToPath(new URL(file, import.meta.url));

// Serve /privacy and /terms from privacy.html and terms.html in dev and preview.
// Cloudflare Pages does this automatically in production.
function cleanUrls() {
  const rewrite = (req, _res, next) => {
    const [path, query] = req.url.split('?');
    const match = /^\/(privacy|terms)\/?$/.exec(path);
    if (match) {
      req.url = `/${match[1]}.html${query ? `?${query}` : ''}`;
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

export default defineConfig({
  plugins: [cleanUrls()],
  build: {
    rollupOptions: {
      input: {
        main: page('./index.html'),
        privacy: page('./privacy.html'),
        terms: page('./terms.html'),
        notFound: page('./404.html'),
      },
    },
  },
});
