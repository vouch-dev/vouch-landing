# Deploy to Cloudflare Pages

Vouch is a static site. Vite builds it into `dist/`, and Cloudflare Pages serves that folder.

## Cloudflare Pages settings

Open Cloudflare dashboard → **Workers & Pages** → your Pages project → **Settings** → **Builds & deployments**.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | `Vite` (or `None`) |
| Root directory | *(leave empty)*: the repo root |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | `22` |

To pin Node 22, add a build environment variable in **Settings** → **Environment variables** for both **Production** and **Preview**:

| Variable | Value | Required |
| --- | --- | --- |
| `NODE_VERSION` | `22` | Yes |

The repo also has `.nvmrc` (`22`) and `"engines": { "node": "22.x" }` in `package.json`.

## Environment variables

- `NODE_VERSION=22` is required. It pins the Node version for the build.
- The site needs no secrets to build.
- **No secrets in any `VITE_` variable.** Vite inlines `VITE_*` values into the public JavaScript, so anyone can read them.
- `VITE_ENABLE_APP` turns the app preview on or off. It defaults to `false`. Read it as `import.meta.env.VITE_ENABLE_APP === 'true'` so it is `false` when unset.

## Cloudflare settings to apply by hand

Set these in the Cloudflare dashboard (Workers & Pages → the Pages project → **Settings**).

| Where | Setting | Value |
| --- | --- | --- |
| Builds & deployments | Production branch | `main` |
| Environment variables → **Production** | `VITE_ENABLE_APP` | `false` |
| Environment variables → **Preview** | `VITE_ENABLE_APP` | `true` |

What each value does:

- `VITE_ENABLE_APP=false` (production, `main`): the build excludes the app routes (`app.html`, `src/app/`), the `DevRoleSwitcher` and the "Framework preview. Nothing is saved." banner. Pages are indexable.
- `VITE_ENABLE_APP=true` (preview builds): the build includes the app routes, shows the "Framework preview. Nothing is saved." banner and the `DevRoleSwitcher`, and adds `noindex` to every page. Add `?demo=1` to any app URL (for example `/lookup?demo=1`) to enter demo mode for the browser tab. Demo mode keeps the preview banner and dev tools on. It does nothing in production builds.

## What Pages serves

- `/` → `index.html`
- `/privacy` → `privacy.html` (Pages clean URLs)
- `/terms` → `terms.html` (Pages clean URLs)
- Missing paths → `404.html`

App preview pages (only when `VITE_ENABLE_APP=true`):

- `/app` → `app.html`
- `/_components` → `components.html` (hidden component showcase, dev and preview only)

`robots.txt` is in `public/` and is copied to `dist/robots.txt`.

This site uses Pages only. The earlier Worker files (`wrangler.jsonc`, `worker.js`, `.assetsignore`) were removed.

## Checklist before every push

1. **Clean build passes.** In a fresh clone, run `npm ci` then `npm run build`. Check that `dist/index.html` exists.
2. **Preview works.** Run `npm run preview` and open `/`, `/privacy` and `/terms` directly.
3. **Lockfile is committed.** `package.json` and `package-lock.json` are tracked, and `npm ci` passes from the lockfile.
4. **No secrets.** Run `git status` and `git diff --cached`. No `.env`, keys or tokens are staged.
5. **No secrets in `VITE_` variables.** Only public values go in `VITE_*`.
