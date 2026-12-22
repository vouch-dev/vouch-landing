# Vouch: build roadmap for Freebuff

## Status (as of 21 Dec 2026)

**Done (UI with sample data, preview only):** Phases 0 to 6: design tokens and UI kit (`/_components`), six layouts, mock data and lib, public routes (lookup, seller profile, community, threads), auth/join/confirm sample screens, buyer account, seller dashboard, admin screens, polish and QA. All 28 app routes render with `VITE_ENABLE_APP=true`; the landing page and waitlist are unchanged in production (`VITE_ENABLE_APP=false`).

**Done:** Phase 6.5: handover guide (`docs/APP_GUIDE.md`), demo script (`docs/DEMO_SCRIPT.md`), central CTA config (`src/config/cta.ts`, `VITE_PRIMARY_CTA`, default `waitlist`), route and production build verification.

**Next:** user approval, merge `phase-6-5-handover` into `app` and push `app`. Then run the validation work in section 1 and the pilot gate. Only after the gate: Phase 7 (real backend: auth, database, saving data, report filing, confirmations, tier calculation, moderation, emails).

### Phase list

| Phase | Name | Status |
| --- | --- | --- |
| 0 | Project setup and repo rules | Done |
| 1 | Design tokens and base UI (`/_components`) | Done (UI, sample data) |
| 2 | Layouts and navigation | Done (UI, sample data) |
| 3 | Mock data and lib (api, auth, flags, dev tools) | Done (mock only) |
| 4 | Public routes: lookup, seller profile, community, threads | Done (mock data) |
| 5 | Auth, join and confirm screens | Partial (sample UI only; no real auth, report filing or confirm submit) |
| 6 | Buyer account, seller dashboard, admin, polish and QA | Done (mock data; local state only) |
| 6.5 | Handover guide, demo script, CTA config | Done (pending approval and merge into `app`) |
| 7 | Real backend | Not started (blocked by pilot gate) |

## 0\. How to work (read first)

* **One repo, one project.** The landing page and the app live in the same Vite codebase. Features live in folders (`src/features/lookup`, `src/features/community`, ...) so any of them can be split out later.
* **One Freebuff session per phase.** Assume Freebuff does not remember earlier sessions. The repo files are its memory: `PROJECT.md`, `FRAMEWORK.md` and this file.
* **`main` is production** (the live landing page on Cloudflare). Never commit to, merge into, or push to `main` unless the user types exactly `MERGE TO MAIN` in that session.
* **All app work lives on `app`**, a long-lived integration branch. Each phase gets its own branch `phase-N-name` created from `app`, for example `phase-3-lookup`. A phase branch is merged into `app` only after the user approves it. Cloudflare gives every branch a preview address.
* **`app` merges into `main` only after Phase 7 is finished** and the user says so (and types `MERGE TO MAIN`).
* **LANDING HOTFIX exception:** a change the user labels `LANDING HOTFIX` is made on a branch created from `main`, contains no app code, and the user merges it. After any hotfix, merge `main` into `app` to keep them in sync. See `BRANCHING.md`.
* **Before every commit and every push**, run `git branch --show-current` and tell the user the result. If it says `main`, stop. The hooks in `.githooks` enforce this.
* **App routes stay hidden in production** behind `VITE\_ENABLE\_APP=false` until you choose to launch. Preview builds use `VITE\_ENABLE\_APP=true`: app routes included, "Framework preview. Nothing is saved." banner and `DevRoleSwitcher` shown, every page `noindex`.
* **Mock data first, real backend later.** Phases 1 to 6 are UI with fake data. The real backend starts only after the pilot gate.

**Start every session with this preamble**

```
Read PROJECT.md, FRAMEWORK.md and ROADMAP.md. Work only on the phase I name. Create the phase branch from `app` (`phase-N-name`). Do not add dependencies without asking. Before every commit and push, run `git branch --show-current` and stop if it says main. NEVER commit to, merge into, or push to main unless I type exactly "MERGE TO MAIN". Phase branches merge into `app` only after my approval; app merges into main only after Phase 7. When done, run `npm run check`, list every file changed, show me the diff, and wait for my approval before committing. Mock data only unless the phase says otherwise.
```

## 1\. Run these alongside the code (about 3 hours a week)

Code is not your bottleneck. Validation is.

1. Post 4 to 5 times a week (the content plan).
2. Interview 20 buyers and 10 sellers.
3. Recruit 10 to 15 pilot sellers, running the manual pilot from a spreadsheet.
4. Fill in the privacy and terms placeholders (still pending) before collecting more than waitlist emails.

The finished UI from phases 1 to 6 becomes your **demo**. A clickable prototype is the best way to recruit sellers.

**Pilot gate (before phase 7):** buyers say they would check before paying, and at least 10 sellers agree to the pilot. If not, rethink before building a backend.

## 2\. Design principles (apply to every phase)

* **Calm and precise:** lots of whitespace, one accent colour, 1px borders, soft shadows only on floating things.
* **Spacing scale of 4/8/12/16/24/32/48.** Radius 14 for controls, 18 to 22 for cards.
* **Type scale:** 13, 15, 17, 20, 24, 32, 48. Body 15 to 17, muted text 13 to 14.
* **Motion only on state change,** 150 to 250 ms, ease-out, and off under `prefers-reduced-motion`. Never animate on page load.
* **Every screen has loading, empty, error and "not live yet" states.**
* **Trust cues are consistent:** green check means verified purchase, blue means Vouch-verified, grey means unverified. Use them the same way everywhere.
* **Mobile first:** 375px works before 1280px does. 44px touch targets. Visible keyboard focus.
* **Dark mode from day one,** with contrast checked.

## 3\. UI inspirations

Take patterns, never code, logos or assets. I haven't re-checked these products' current designs, so open them and look yourself.

|Area|Look at|Take this|
|-|-|-|
|Overall polish|Linear, Stripe, Apple.com|Restraint, tight type, hairline borders, tasteful motion|
|Lookup|Spotlight and Raycast, Linear's command menu|One large focused input, instant results, keyboard first|
|Seller profile|Airbnb host profiles, Trustpilot company pages|Trust summary at the top, clear badges, "what this means" explanations|
|Tiers and progress|Airbnb Superhost, GitHub profile badges|Badge plus progress to the next level|
|Community feed|Product Hunt discussions, GitHub Discussions, Skool|Clean cards, strong hierarchy, "answered" highlights|
|Threads|Reddit comment threads, Discourse|Indent line, collapsible replies|
|Verified cues|Amazon "Verified Purchase", Stack Overflow accepted answers|A small chip that makes proof visible|
|Disputes|Stripe disputes page, Linear issue activity, Shopify order timeline|Vertical timeline with status and timestamps|
|Dashboards and admin|Linear, Vercel, Stripe dashboard|Dense but calm tables, side panels, filters|
|Mobile feel|Threads, Instagram, CRED|Bottom navigation, bottom sheets, confident spacing|

## 4\. Community design spec (make this one great)

**Layout.** Desktop: three columns. Left (240px) holds category chips and filters. Centre (680px) is the feed. Right (300px) holds "How verification works" and the rules. Mobile: single column, a sticky segmented control, and a floating "Ask" button that opens a bottom sheet.

**Lanes.** A segmented control with **Discussion** and **Verified**, using the sliding pill. Verified posts show a green chip: "Verified purchase", with a tooltip "Backed by a confirmed delivery". Unverified posts show a grey "Unverified" chip and a line: "Doesn't change the seller's score."

**Post card anatomy**

* Avatar made from initials, with a deterministic pastel colour per user.
* Handle, a role chip (Buyer or Seller), and relative time ("2h").
* Seller tag, a chip linking to that seller's profile with their tier colour.
* Body text, clamped to 4 lines with "Read more".
* Footer: a **Helpful** button (the count ticks up with a tiny pop), reply count, and a "..." menu with Report.
* Radius 18, 1px border, and a 1 to 2px lift with a soft shadow on hover.

**Composer.** Collapsed to one line: "Ask about a seller…". On focus it expands to show seller autocomplete, type chips (Question, Experience, Warning), and an "Add proof" row. Warnings require proof, with a note on the right of reply.

**Seller replies.** Highlighted card with a left accent border and a "Seller reply" chip, so the right of reply is visible. Posts with an open dispute show an "Under review" banner.

**Thread view.** Original post on top, replies below with a thin connecting line, collapsible branches, and a sticky reply box.

**Controls and states.** Sort menu (Newest, Most helpful), seller search, category chips (Fashion, Sneakers, Electronics, Beauty, Home, Handmade, Gifts), infinite scroll with skeletons, friendly empty states, and a toast after actions.

**Mock content:** 10 to 15 posts across both lanes, a mix of questions, experiences and seller replies, all clearly fake and marked "Sample".

