# PROJECT.md

This file is the project memory. Read it, `FRAMEWORK.md` and `ROADMAP.md` at the start of every session.

## What Vouch is

Vouch is a trust layer for checking online sellers in India before paying. A buyer can look up a seller, see verified deliveries, open disputes, trust tiers and community posts. A seller can build a public record and reply to reports. Nothing is a guarantee of future behaviour.

- The landing page (`/`, `/privacy`, `/terms`) is production, served by Cloudflare Pages from `main`.
- The app (lookup, seller profiles, community, buyer account, seller dashboard, admin) is a framework preview until the launch checklist is done.
- Before Phase 7, all app data is mock data. No real backend.

## Branch rules (non-negotiable)

- `main` is production: the live landing page on Cloudflare. **NEVER commit to, merge into, or push to `main`, in this session or any later one, unless the user types exactly `MERGE TO MAIN` in that session.**
- All app work happens on the long-lived integration branch `app`.
- Each phase gets its own branch `phase-N-name`, created from `app`. It is merged back into `app` only after the user approves.
- `app` is merged into `main` only after Phase 7 is finished and the user says so (and types `MERGE TO MAIN`).
- Exception: a change the user labels `LANDING HOTFIX` is made on a branch created from `main`, contains no app code, and the user merges it. After any hotfix, merge `main` into `app` to keep them in sync.
- Before every commit and every push, run `git branch --show-current` and tell the user the result. If it says `main`, stop.
- The git hooks in `.githooks` enforce this: commits and pushes on `main` are refused unless `ALLOW_MAIN=1` is set. Do not set `ALLOW_MAIN=1` unless the user asked for a `main` change in this session.
- See `BRANCHING.md` for the diagram, sync steps, hotfix flow and the final merge steps.

## Privacy rules

- Never name or hint at a real seller in any mock or sample content. All handles, names, posts and numbers are made up.
- No real personal data in mocks: no real names, emails, phone numbers, UPI IDs, addresses or order references.
- Mask UPI IDs and phone numbers in any UI text (for example `rah***@upi`, `+91 ***** 12345` style, or `@masked`).
- Never store full Aadhaar numbers, not even in mocks. At most show the last 4 digits, or nothing.
- Label sample data as samples in the UI.
- No secrets in the repo. No keys, tokens or passwords in files, tests or CI. No secrets in `VITE_` variables: Vite inlines them into public JavaScript. `VITE_ENABLE_APP` is a public boolean flag, never a secret.
- `.env` and `.env.*` are gitignored. Only `.env.example` may be tracked.

## Coding conventions

- Plain HTML, CSS and JavaScript with Vite. No framework, no TypeScript, no runtime dependencies. Ask before adding any dependency.
- Match the landing page tokens in `styles.css` (and `FRAMEWORK.md` section 5). Light and dark mode from day one.
- 2-space indent. Semicolons. Single quotes in JS. CSS custom properties for color and spacing.
- Keep app code under `src/` (`src/app/` for the current preview entry). App HTML entries live at the repo root like the other pages.
- Feature flags come from `src/lib/flags.ts` / `src/lib/flags.js` and `VITE_ENABLE_APP`. Read the env flag as `import.meta.env.VITE_ENABLE_APP === 'true'` so it is `false` when unset.
- `VITE_ENABLE_APP=true` (preview builds): app routes are built, every page gets `noindex`, and the app shows the "Framework preview. Nothing is saved." banner and the `DevRoleSwitcher`. `?demo=1` on an app URL turns on demo mode for the tab (`src/app/demo.js`). Production builds ignore it.
- `VITE_ENABLE_APP=false` or unset (production): the build excludes app routes, `DevRoleSwitcher` and the banner. Do not put app code in shared entries.
- Accessibility: 44px minimum touch targets, visible keyboard focus, reduced motion respected, every page has loading, empty, error, not-allowed and not-live states where it applies.
- Commit after each step of a phase, with a short message that says why. Show the diff before committing.
- Cloudflare Pages settings to apply by hand (also in `DEPLOY.md`): production branch `main`; Production environment `VITE_ENABLE_APP=false`; Preview environment `VITE_ENABLE_APP=true`.

## Definition of done

A change is done when:

1. `npm run check` (lint and build) passes.
2. The pages load with no console errors.
3. The user approved the diff.

For preview changes, also confirm the app routes are absent in the `VITE_ENABLE_APP=false` build and present in the `VITE_ENABLE_APP=true` build.
