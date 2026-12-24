# Vouch app guide (handover)

What exists in the app right now, how to open each part, and how to use it.
Everything here is based on the code in this repo and on a browser check of every route.
All app data is sample data. Nothing is saved and nothing is sent to a server.

Last checked: 22 Dec 2026 on branch `phase-9-5-core` (Phase 9.5 core work).

---

## 1. Route inventory

Status key:

- **Works (sample data)**: the page works end to end in the browser with mock data. Some actions keep local state in memory only (lost on reload).
- **Partly (sample UI)**: the screen shows sample content, but some or all actions do nothing or show a toast.
- **Coming soon**: shows the ComingSoon panel ("This page is not live yet") or a ComingSoon panel under a sample form.

Access key: `public` = anyone, `signed in` = any non-visitor dev role, `buyer` / `seller` / `admin` = that dev role only.
A wrong role gets a "Sign in to continue" panel. It is a stub guard, not a redirect.

| Route | What the page does | Who can see it | Status |
| --- | --- | --- | --- |
| `/` | Real landing page (production). Includes the waitlist CTA. | public | Works (production page) |
| `/privacy` | Real privacy notice page (still has draft placeholders). | public | Works (production page) |
| `/terms` | Real terms page (still has draft placeholders). | public | Works (production page) |
| `/thanks` | Waitlist thank-you page with static content. | public | Works (static) |
| `/how-it-works` | Four-step explainer. | public | Works (static) |
| `/tiers` | Trust tier table. Feature flag `tiers` is on. | public | Works (static) |
| `/rules` | Community and report rules. | public | Works (static) |
| `/lookup` | Search sellers by handle or category, sample chips, result cards, no-match state, `?q=` linkable search. | public | Works (sample data) |
| `/seller/:handle` | Seller trust profile: header, 4 stats, tier progress, recent verified deliveries, badge/QR placeholder, share button, community preview. | public | Works (sample data) |
| `/seller/:handle/report` | Four-step report filing flow with payment proof, description, evidence upload and review. | signed in | Works (sample + Supabase when configured) |
| `/community` | Feed with Discussion/Verified lanes, category chips, seller filter, sort, load more, composer, Helpful, post menu. | public (posting needs any signed-in role) | Works (sample data, local state) |
| `/community/:id` | One thread: post, replies with collapsible branch, seller reply style, reply box. Use a sample id such as `p-3001`. | public (reply needs any signed-in role) | Works (sample data, local state) |
| `/signin` | Email field and "Send magic link" button. Submit does nothing. ComingSoon panel under it. | public | Partly (sample UI) |
| `/signin/check-email` | "Check your inbox" stub. | public | Coming soon |
| `/join` | Buyer/Seller radio cards and Continue button. Continue does nothing. | public | Partly (sample UI) |
| `/confirm/:token` | Delivery confirmation with 3 choices and single-use submit. Loads by token, creates disputes on negative answers. | public | Works (sample + Supabase when configured) |
| `/account` | Buyer overview: pending confirmations, recent reports, stats, buyer record, how confirmations work. | buyer | Works (sample data) |
| `/account/confirmations` | Confirmations table with search, status filter, and a confirmation drawer for pending rows. | buyer | Works (sample data, in-page state) |
| `/account/reports` | Buyer's sample reports with status, seller reply, decision, countdown, expandable timeline. | buyer | Works (sample data) |
| `/account/settings` | Profile fields, notification checkboxes, data export download, account deletion request. | buyer | Partly (sample UI + Supabase when configured) |
| `/dashboard` | Seller overview: dispute banner with live countdown, stats, onboarding checklist, recent orders, disputes, profile rail, Add order drawer. Always uses @loomandlane. | seller | Works (sample data, local state) |
| `/dashboard/onboarding` | Six-step verification checklist with progress bar and tick buttons. | seller | Works (sample data, local state) |
| `/dashboard/orders` | Orders table, search, status filter, Add order drawer with validation. | seller | Works (sample data, local state) |
| `/dashboard/disputes` | Seller disputes with 5-stage timeline, 72-hour countdown, Reply drawer (600 characters max). | seller | Works (sample data, local state) |
| `/dashboard/profile` | Preview of the public profile, badge explanation, QR placeholder, links to the live profile. Edit profile shows a toast. | seller | Partly (sample UI) |
| `/admin` | Staff overview: open counts, reports needing attention, recent decisions, staff links. | admin | Works (sample data) |
| `/admin/reports` | Reports queue with search, status filter and links to review screens. | admin | Works (sample data) |
| `/admin/reports/:id` | Report review: details, seller reply, timeline, evidence, audit trail, decision panel and confirm modal. Use `r-2001` to `r-2008`. | admin | Works (sample data, local state) |
| `/admin/sellers` | Seller review queue with search, filter and review drawer (checks, outcome, note). | admin | Works (sample data, local state) |
| `/admin/moderation` | Flagged posts queue with search, filter and review drawer (keep/hide/remove + reason). | admin | Works (sample data, local state) |
| `/admin/audit` | Audit log with search and action-group filter. Includes decisions made in this session. | admin | Works (sample data, local state) |
| `*` (unknown path) | Page not found, with "Go to lookup". | public | Works |
| `/_components` | Hidden design system page (preview builds only): 29 sections, each in light and dark. | public (preview build only) | Works (dev page) |

Notes:

- `/app` is an alias that serves `app.html`, but the router has no `/app` route. Opening `/app` directly shows "Page not found". Use the route paths above.
- The router has 28 app routes plus the 404 route.
- `/privacy` and `/terms` are real static pages, not part of the app router. Footer links to them load the real pages.

---

## 2. How to open the app

### Local preview (exact local URL)

```bash
VITE_ENABLE_APP=true npm run dev
```

Vite prints the local address (default `http://localhost:5173`). Open an app route directly:

- `http://localhost:5173/lookup`
- `http://localhost:5173/community`
- `http://localhost:5173/seller/loomandlane`
- `http://localhost:5173/_components`

Add `?demo=1` to any app URL to mark the tab as demo mode, for example `http://localhost:5173/lookup?demo=1`.

### Deployed preview URL for the `app` branch

The repo does not store the Cloudflare project name or preview address, so I cannot quote it from code.
Cloudflare Pages gives every branch a preview deployment. Find the exact URL in the Cloudflare dashboard:
**Workers & Pages → the Pages project → Deployments → the `app` branch deployment**.

For a Cloudflare Pages project named after the repo (`vouch-landing`), the branch alias has this form:

- `https://app.vouch-landing.pages.dev`
- plus a per-deployment URL like `https://<hash>.vouch-landing.pages.dev`

Confirm the project name in the dashboard. On that preview build, use the same route paths, for example `/lookup`, `/community`, `/seller/loomandlane`.

Local build check of the preview bundle:

```bash
VITE_ENABLE_APP=true npm run build
npm run preview
```

### Preview tools on every app page

When `VITE_ENABLE_APP=true`, every app page shows:

1. **Preview banner**: "Framework preview. Nothing is saved." at the top. Sticky under it are the top bar and sticky columns.
2. **DevRoleSwitcher**: a "Dev role" select at the bottom left. Values:
   - `visitor`: no user. Top bar shows "Sign in". Guarded pages show the sign-in panel.
   - `buyer`: Sample Buyer One (`buyer.one@example.test`). Top bar account link goes to `/account`.
   - `seller`: Sample Seller One (`seller.one@example.test`). Top bar account link goes to `/dashboard`.
   - `admin`: Sample Staff One (`staff.one@example.test`). Top bar account link goes to `/admin` and shows "Staff area".
   Changing the role re-renders the current page. The choice is saved in `localStorage` under `vouch-dev-role`. It is not auth.
3. **StateSwitcher**: a "Page state" select at the bottom left. Ready / Loading / Empty / Error / Not allowed. It adds `?state=loading|empty|error|not-allowed` to the URL. Pages that support forced states show skeleton, empty, error (with Retry) or the sign-in panel. The access guard still runs first on guarded pages.

### What `?demo=1` does

- `?demo=1` (or `?demo=true`) turns demo mode on for the browser tab. It stores `1` in `sessionStorage` under `vouch-demo` and sets `data-demo="1"` on `<html>`.
- In preview builds it keeps the preview banner and the dev role/state tools on.
- It is preview-only: in production builds (`VITE_ENABLE_APP=false`) the app entry is not built, so `?demo=1` does nothing.

### What happens in production (`VITE_ENABLE_APP=false` or unset)

- The build includes only `index.html`, `privacy.html`, `terms.html`, `404.html`, `robots.txt`, `sitemap.xml` and shared assets.
- `app.html`, `components.html`, all `src/app` code, the app pages, the stores and the app styles are not built.
- No preview banner, no `DevRoleSwitcher`, no `StateSwitcher`, no `noindex` tag.
- `/lookup`, `/community`, `/signin`, `/_components`, `/app`, `?demo=1` do not open app pages. On Cloudflare Pages they are missing paths and get the 404 page. On `vite preview` Vite's SPA fallback serves the landing `index.html` for any path, with no app code.
- `VITE_ENABLE_APP` and `VITE_PRIMARY_CTA` are public build-time flags, not secrets.

### Themes and responsive layouts

- Every app layout has a light/dark toggle in the top bar (◐). The choice is not saved across reloads in the app (the landing page saves `vouch-theme`).
- Layouts: Marketing (top bar + footer), App (top bar + footer + bottom tabs under 768px), Account (sidebar, bottom tabs under 768px), Admin (same shell, dark sidebar, "Staff area"), Auth (centered card, no nav), Minimal (logo only, for `/confirm/:token`).

---

## 3. Feature-by-feature guide

### 3.1 Lookup

**Where:** `/lookup` (top bar "Lookup"; header button "Search" on mobile is not present, use the nav/bottom tab).

**Steps:**

1. Open `/lookup`. On wide screens the input takes focus.
2. Type a handle (for example `loomandlane`) or part of a handle or category (for example `beauty`). Results appear after about 0.3s.
3. Or click a sample chip: `@loomandlane`, `@pixelbazaar.in`, `@glowshelf.co`.
4. The result card shows status, tier badge, handle, four stats, and buttons "View full profile" and "Report this seller".
5. Press Search or Enter to run the search now. The query is stored in the URL as `?q=loomandlane`.
6. Search for something unknown (for example `nobody`) to see the "No record yet" state with "Clear search".

**Sample sellers:**

| Handle | Category | Tier | Deliveries | Independent | Disputes | Open disputes |
| --- | --- | --- | --- | --- | --- | --- |
| `@loomandlane` | Fashion | Gold | 214 | 86% | 1.4% | 0 |
| `@pixelbazaar.in` | Electronics | Silver | 68 | 72% | 3.2% | 0 |
| `@glowshelf.co` | Beauty | Bronze | 24 | 61% | 8.7% | 1 (dispute open) |

**What is mocked:** all sellers, stats, dates and search results come from `src/mock/sellers.js` through `src/lib/api.js`. "Report this seller" goes to `/seller/:handle/report`, which is a ComingSoon stub.

### 3.2 Seller profile

**Where:** click a result card in `/lookup`, or open `/seller/loomandlane`, `/seller/pixelbazaar.in`, `/seller/glowshelf.co`.

**Steps:**

1. Header shows `@handle`, tier badge, status ("Verified seller" or "Dispute open"), last active date, "Share" and "Report this seller". Missing handle shows "No record yet" with "Back to lookup".
2. "Share" copies `/seller/<handle>` to the clipboard and shows a toast ("Share link copied (sample)."). If the clipboard is blocked, the toast shows the link.
3. Four stat cards: confirmed deliveries, independent buyers share, dispute rate, open disputes.
4. "Progress to next tier" shows a progress bar and text (for example "214 of ... confirmed deliveries to ..."). Gold shows top tier reached.
5. "Recent verified deliveries" table shows up to 5 sample rows (order, date, masked buyer, amount, Verified badge).
6. Right rail: "Badge and QR" is a placeholder QR (not a real code) with the profile link; "Community preview" shows up to 3 sample posts about that seller and an "Ask about this seller" button to `/community`.
7. Tier badge in the header opens a popover explaining what the badge means (click or keyboard).

**Sample data:** @loomandlane has 4 sample deliveries (V-1001, V-1004, V-0998, V-0991); @pixelbazaar.in has 3; @glowshelf.co has 2. See `src/mock/deliveries.js`.

**What is mocked:** seller record, tier, deliveries, posts, status. There is no QR image generated.

### 3.3 Community

**Where:** `/community` (top bar/nav "Community").

**Steps:**

1. Use the segmented control **Discussion / Verified**. Verified shows 5 sample posts; Discussion shows 9 (including any you add).
2. Filter by category chips (All, Fashion, Sneakers, Electronics, Beauty, Home, Handmade, Gifts) in the left column on desktop or the chip row on mobile. The seller filter box filters by seller handle. "Clear filters" resets both.
3. Sort with "Newest" / "Most helpful" in the toolbar above the feed.
4. Scroll to the bottom or click "Load more posts" to load 4 more at a time (skeletons show while loading). The end shows "You're all caught up. Sample posts only."
5. On a post card: click **Helpful** to toggle it (count moves by 1, local only). Click the reply count or "Read more" to open the thread. Click **⋯** to open the menu with "Report post" (toast: reports not live) and "Open thread".
6. To post: sign in with the dev role select (buyer, seller or admin). Click the composer bar "Ask about a seller…" (or the floating "＋ Ask" button on mobile). In the sheet:
   - Write "Your post".
   - Optionally tag a seller: type in "Tag a seller" and pick from the autocomplete (e.g. `loom`, `pixel`, `glow`). Remove the tag with the ✕ button.
   - Pick type Question / Experience / Warning, and a category.
   - For a Warning, click "Add proof" first. Without proof, Post is disabled and the note says "Warnings need proof before posting."
   - Click "Post". The sheet closes, a toast says "Sample post added. Nothing is saved.", and the post appears at the top of the Discussion lane. New posts always go to Discussion.
7. Signed out: the composer bar is locked and shows "Sign in to post".

**Sample posts to try:**

- `/community/p-3001`: @loomandlane, Verified lane, experience with a seller reply and a nested reply.
- `/community/p-3002`: @pixelbazaar.in, Discussion lane, question with one reply.
- `/community/p-3003`: @glowshelf.co, Verified lane, "Under review" banner and seller reply.
- `/community/p-3009`: @pixelbazaar.in, warning with proof.
- `/community/p-3010`: @glowshelf.co, Verified warning with proof and "Under review".
- `/community/p-3004`: a seller post from @loomandlane.

**Threads (`/community/:id`):**

1. Post is expanded by default. Replies sit below with a connecting line; a reply branch has a "Hide reply" / "Show reply" button (`aria-expanded`).
2. Seller replies use a highlighted card and a "Seller reply" chip.
3. Signed-in roles get a reply box. Type text, click "Reply" (disabled until text), and the reply is added locally with a toast. Seller role replies get the seller chip. Signed-out visitors see "Sign in to post a reply".
4. Unknown post id shows "Post not found" with "Back to community".

**What is mocked:** all 14 posts, authors, replies, helpful counts. Local posts, replies and Helpful clicks are kept in memory in `src/lib/communityStore.js` and are lost on reload.

### 3.4 Report flow (what exists and what does not)

The full report filing flow is **not built**. What exists:

1. **Buyer report view** — `/account/reports` (dev role `buyer`). Shows all 8 sample reports, newest first: report card with status badge, order, seller link, amount, summary, seller reply window countdown when waiting, seller reply, decision note, and an expandable "Status timeline" (5 stages). Buttons: "View seller profile". Read-only.
2. **Seller disputes** — `/dashboard/disputes` (dev role `seller`). Shows the 3 sample reports linked to @loomandlane, sorted with open disputes first. Each card has a 5-stage timeline, live 72-hour countdown when waiting for a reply, "Reply to report" / "Add another reply" button. The Reply drawer shows report context, a text area (600 characters max with counter), and "Send reply". A reply is added in local state with a toast; it also shows on the buyer report and admin review in the same tab. Closed or decided reports hide the reply button.
3. **Admin review** — `/admin/reports` and `/admin/reports/:id` (dev role `admin`). See Admin below. Staff can choose Dismiss report, Resolve report or Confirm dispute, add a reason, confirm in a modal, and the decision is recorded in local state with an audit entry. The buyer and seller pages read the same local decision in that tab.
4. **Filing a report** — `/seller/:handle/report` is a stub: visitors get the sign-in panel, signed-in roles get "This page is not live yet". There is no stepper, file upload, transaction check or submit.

**Sample report ids:** `r-2001` (glowshelf, awaiting reply, due in about 41h from load), `r-2002` (pixelbazaar, submitted), `r-2003` (loomandlane, resolved), `r-2004` (glowshelf, in review), `r-2005` (loomandlane, awaiting reply), `r-2006` (loomandlane, in review), `r-2007` (pixelbazaar, dismissed), `r-2008` (glowshelf, awaiting reply, due in about 62h). Dates in `src/mock/reports.js` are relative to the time the page loads, so countdowns are live.

**What is mocked:** reports, evidence names and chat excerpts, seller replies, decisions, audit trail. No real report can be filed, no file can be uploaded, and no reply or decision is saved.

### 3.5 Buyer account

Switch the dev role to `buyer`. The sidebar (or bottom tabs on mobile) shows Overview, Confirmations, Reports, Settings.

**Overview `/account`:**

- Stat cards: waiting for you, confirmed deliveries, open reports, closed reports.
- "Waiting for your confirmation" table (order, seller, amount, status, Review/Confirm) and "Your reports" table.
- Right rail: buyer record (Sample Buyer One, email, masked phone `+91 ***** 42`, member since), "How confirmations work" list, and Account settings link.

**Confirmations `/account/confirmations`:**

1. Search by order ref or tracking, or filter with All / Pending / Confirmed / Issue.
2. Click "Confirm" / "Review" on a row (or the row action) to open the "Confirm delivery" drawer.
3. Pending rows (sample `c-1001`, `c-1005`): pick one of "Received as described", "Not received", "Received with a problem", optionally add a note, then click "Submit confirmation". The row status changes to Confirmed or Issue, the list and counts update, and a toast says "Sample confirmation saved for V-1001. Nothing is saved." This change stays on this page view only and is lost on reload or when you leave the page.
4. Confirmed/issue rows open in read-only mode with an explanation and no submit button.

Sample confirmations: `c-1001` (loomandlane, V-1001, Rs 2,400, pending), `c-1002` (pixelbazaar, V-1002, Rs 1,150, confirmed), `c-1003` (glowshelf, V-1003, Rs 4,200, issue), `c-1004` (loomandlane, V-1004, Rs 890, confirmed), `c-1005` (pixelbazaar, V-1005, Rs 3,100, pending).

**Reports `/account/reports`:** see 3.4.

**Settings `/account/settings`:**

- Display name, email, phone inputs; "Save profile" shows "Sample profile saved to local state. Nothing is stored." Email changes are not live.
- Notification checkboxes: sample settings, no email is sent.
- "Export my data" shows "Sample only. Export is not live yet."
- "Delete account" opens a modal titled "Delete account (sample)"; its delete button closes it and shows "Nothing was deleted. This is a sample."
- Privacy card explains masking.

**What is mocked:** all buyer records, confirmations and reports. The buyer pages show all sample rows, not only rows for Sample Buyer One.

### 3.6 Seller dashboard

Switch the dev role to `seller`. The sidebar (or bottom tabs) shows Overview, Onboarding, Orders, Disputes, Profile. All seller pages use the sample seller `@loomandlane`.

**Overview `/dashboard`:**

- If any dispute needs a reply (sample `r-2005`), a warning banner shows "1 dispute needs a reply" with a live countdown and "Open disputes".
- Stats: Tier (Gold + progress text), Confirmed deliveries (214), Open disputes, Onboarding (3/6).
- "Onboarding checklist" card with progress bar and up to 3 pending steps, link to `/dashboard/onboarding`.
- "Recent orders" table with up to 5 orders (add-order button in the page header opens the same drawer as Orders).
- "Dispute needing a reply" card when open disputes exist, with a Reply/Open button that goes to `/dashboard/disputes`.
- Right rail: public profile summary, tier badge, deliveries/independent/dispute rate, links "View public profile" and "Badge preview", Quick links, and "Signed in as Sample Seller One".

**Onboarding `/dashboard/onboarding`:**

- Progress bar "3 of 6 steps done" initially.
- Steps: 1 Claim your seller handle (done), 2 Add business details (done), 3 Verify your identity (done), 4 Add a payout account (to do), 5 Add your first order (to do), 6 Turn on two-step sign-in (optional, to do).
- Click "Mark as done" / "Mark as not done" on any step. Progress bar, badges and overview counts update in local state with a toast ("Step marked done in local state. Nothing is saved." / "Step reopened in local state."). Lost on reload.

**Orders `/dashboard/orders`:**

1. Search by order ref, masked buyer, tracking or courier. Filter All / Delivered / In transit / Dispute. "Add order" in the header opens the drawer.
2. Add order drawer fields: Order ref (3–20 letters, numbers or dashes, e.g. `V-1012`), Tracking number (required, sample only), Courier (Sample Express / Sample Post / Sample Courier), Amount in rupees (above zero), Buyer contact (sample phone or email, at least 4 characters). Invalid fields show inline errors.
3. Click "Add order" or press Enter in an input. The contact is masked: email `s***@domain`, phone `+91 ***** 12` style, or name `S*** B***`. The new order appears at the top with status "In transit" and a "New" chip; a toast says "Sample order added to local state. Nothing is saved." The new order also appears on the overview and is lost on reload.
4. Sample orders: V-1001 (delivered), V-1002 (in transit), V-1003 (dispute), V-1004 (delivered), V-1005 (delivered); buyers masked (`S*** B***`, etc.).

**Disputes `/dashboard/disputes`:** see 3.4. Buttons open the Reply drawer; sending a reply updates the card, timeline and overview, and the toast says "Sample reply saved to local state. Nothing is saved."

**Profile `/dashboard/profile`:**

- Header button "Open public profile" goes to `/seller/loomandlane`.
- "Profile preview" card: handle, tier badge, status, stats, tier progress, "View live profile page" and "Edit profile" (toast: not live).
- "Badge preview" card with tier badge and meaning text.
- Right rail: Badge and QR placeholder with profile URL, and "What could change your badge".

**What is mocked:** seller record, orders, onboarding steps, disputes, profile preview and QR. Local orders, ticks and replies are in memory (`src/lib/opsStore.js`).

### 3.7 Admin

Switch the dev role to `admin`. The dark sidebar (or bottom tabs) shows Overview, Reports, Sellers, Moderation, Audit.

**Overview `/admin`:**

- Stat cards: Open reports (6 initially), Awaiting seller reply (3), In review (2), Flagged posts (5), Decisions logged (8 initially).
- "Reports needing attention" table (oldest reply deadline first, up to 5) with links to review; "Recent decisions" timeline from the audit log.
- Right rail: Staff tools links; "How decisions work" list.

**Reports queue `/admin/reports`:**

- Search by report id, seller, order ref, summary or masked buyer. Filter All / Open / Awaiting reply / In review / Closed.
- Table columns: Report, Seller, Buyer, Amount, Status, Filed, Reply due (live countdown for awaiting reply), action button "Review" or "Open".

**Report review `/admin/reports/:id` (use `r-2001` to `r-2008`):**

1. Read three columns: report details + seller right of reply + dispute timeline; evidence + audit trail; decision panel.
2. Evidence file rows have a "Preview" button that shows a toast ("File preview is not live yet"); chat excerpts are sample text.
3. If there is no decision yet: pick Dismiss report / Resolve report / Confirm dispute, type a reason, then click "Review decision". A "Confirm decision" modal summarises the outcome and note. Click "Confirm decision" in the modal to record it.
4. After confirming, the decision card shows the recorded outcome, note, staff name and time (marked local state only), the status badge updates, the audit trail gains an entry, and the queue/overview/audit pages reflect it in the same tab. A toast says nothing is saved. Lost on reload.
5. Unknown report id shows an empty state ("No sample reports found" style) with no page heading.

**Seller reviews `/admin/sellers`:**

- Search by handle or category; filter All / In review / Approved / On hold / Declined.
- Click "Review" on a seller row (sample sellers @loomandlane, @pixelbazaar.in, @glowshelf.co) to open the Seller review drawer.
- Drawer shows checks: identity (masked ID ending 4821, last 4 only), payout (UPI `loo***@upi`, sample), delivery samples against confirmed deliveries, and open hard-evidence disputes. Checks show pass/fail marks.
- Pick Approve request / Put on hold / Decline request, add a short reason, then "Save review". A toast appears; the row state updates to Approved / On hold / Declined; an audit entry is added in local state.
- Initial sample state: @glowshelf.co has one open dispute, so that check fails. Local state is lost on reload.

**Moderation `/admin/moderation`:**

- Search by post, author or reason; filter All / Open / Actioned.
- Table shows sample flagged posts: excerpt, author, seller tag, reason badge, flag count, flagged time, state, and an action button (Review / Open).
- Flagged samples `f-5001` to `f-5005` cover reasons: Spam or duplicate, Personal data in post (masked), Abuse or hate, Warning without proof, Off-topic promotion.
- Drawer "Review flagged post": shows author, seller tag, lane, category, flag reason, flags, flagged time, current state; pick Keep post / Hide post / Remove post, add a reason, click "Apply decision". Local state badge and an audit entry update in the same tab. Lost on reload.

**Audit log `/admin/audit`:**

- Search by staff, target or reason; filter by action group: All actions, Report decisions, Seller reviews, Moderation.
- Table: When, Staff, Action badge, Target, Reason. Includes the 8 sample entries plus entries from decisions made in this session (marked as local? local entries are shown with a local style; page text notes local state).

**What is mocked:** every report, seller, flagged post, audit entry, evidence and decision. No real staff auth, no persistence.

### 3.8 Design system page

**Where:** `/_components` (preview builds only; available on local dev with `VITE_ENABLE_APP=true` and on preview deployments). Not linked from navigation; open the URL directly.

**What it shows:** 29 sections, each in a light and dark frame (58 theme frames): Tokens (colour swatches, type scale, spacing/radius/motion), Button, IconButton, Input, Select, Textarea, Checkbox, RadioCard, FormField, SegmentedControl, Tabs, Badge and TierBadge, StatusDot, Card and Panel, StatCard, ProgressBar, Table, Stepper, Timeline, Drawer, Modal, Toast, Skeleton, EmptyState, ComingSoon, Avatar, SearchBox, Pagination, Banner. A table of contents at the top jumps to sections via anchor links.

**Things to try:** open the Drawer ("Open drawer") and close with Escape or backdrop; open the Modal and close with Escape; click "Show toast"; switch tabs in the Tabs sample with arrow keys; use the pagination buttons.

**What is mocked:** all sample content and actions on this page. It exists only in preview builds (`components.html` is excluded from production).

---

## 4. Not built yet (needs the real backend)

- **Real sign-in / magic links**: `/signin` does not send email; `/join` does not create an account; there is no password/OTP, no session, no sign-out. Dev roles are a local switch.
- **Accounts and roles**: buyer/seller/admin users are sample records; seller pages always use @loomandlane; buyer pages show all sample rows.
- **Saving data**: posts, replies, Helpful clicks, added orders, onboarding ticks, seller reviews, moderation decisions, staff decisions, confirmations (in-page only), profile settings and notifications are not saved anywhere. Everything resets on reload. No database.
- **Report filing**: no working report stepper or submit, no transaction ID/payment matching, no evidence upload or storage, no file preview.
- **Delivery confirmations**: no real confirmation links/tokens, no courier checks; `/confirm/:token` always shows sample `c-1001` and Submit does nothing.
- **Trust tier calculation**: thresholds and progress text exist and are computed from the sample seller's delivery count in `src/lib/tiers.js`, but there is no service that awards/changes tiers from deliveries, time or disputes.
- **Moderation and enforcement**: no real post flagging, no auto-checks, no hiding/removal effect on the community feed, no staff auth or permissions.
- **Emails and notifications**: no emails are sent yet. Recommended provider: Resend (free tier 100 emails/day) or Postmark; sending must be server-side (Supabase Edge Function or backend). Notification checkboxes are samples.
- **Admin security and audit persistence**: admin pages are role-switched UI only. Audit entries made in a session are lost on reload.
- **QR codes, sharing, exports, deletion**: QR is a placeholder; share copies a sample link to the clipboard; data export and account deletion are sample toasts/modals.
- **Real integrations**: no payments, courier tracking, Instagram lookup/scraping, uploads, or email service.
- **Static marketing stubs**: `/how-it-works`, `/tiers`, `/rules`, `/thanks` show ComingSoon above sample content; the trust tier flag is off.
- **Production app hosting**: production builds exclude the app until `VITE_ENABLE_APP=true` is set for the environment (Cloudflare Production is `false` today). Deep links on Cloudflare Pages need a routing rule for app paths; see rough edges.

---

## 5. Keyboard shortcuts and accessibility features

### Keyboard behaviour

- **Skip link**: "Skip to content" link to `#main` on app layouts; appears on focus.
- **Global focus ring**: visible 2px focus outline on interactive elements (`:focus-visible`) across the app, modal and drawer; inputs get a focus outline.
- **Lookup (`/lookup`)**: `/` focuses the seller input from anywhere on the page (when not typing in a field). `Escape` in a filled input clears the search and returns to the idle hint.
- **Post menu (⋯ on community cards)**: opens and moves focus to the first item. `ArrowDown` / `ArrowUp` move between items, `Home` / `End` jump, `Escape` closes and returns focus to the button, `Tab` closes the menu.
- **Composer seller suggestions**: `ArrowDown` / `ArrowUp` move through suggestions, `Enter` selects the highlighted one, `Escape` closes only the suggestions. `Escape` elsewhere in the composer closes the sheet and returns focus to the composer trigger. The overlay closes when clicked.
- **SearchSelect / Tabs**: `ArrowLeft` / `ArrowRight` / `Home` / `End` move between options and tabs (seen on SegmentedControl filters/lanes and on the Tabs component sample on `/_components`).
- **Drawers**: `Escape` closes, clicking the backdrop closes, `Tab` / `Shift+Tab` stay inside the panel (focus trap), focus moves into the panel on open and returns to the trigger on close, body scroll is locked.
- **Modals**: native `<dialog>` (`showModal`) gives focus containment and `Escape` to close; clicking the backdrop closes; close returns focus via the browser dialog behaviour.
- **Toasts**: `role="status"` style live messages; no keyboard focus needed.
- **Theme toggle**: button in the top bar, labelled "Switch to dark theme" / "Switch to light theme".

### Accessibility features present

- Every page has one `h1` and ordered headings (Cards use `h2` by default; ComingSoon/EmptyState use `h2`). All 28 routes were scanned after the Phase 6 fix.
- Landmarks: header, nav (`aria-label`), main (`#main`), footer, asides with labels.
- Icon-only buttons have `aria-label`s (theme toggle, menu, close, drawer close, etc.); form fields have labels; `aria-invalid`/`aria-describedby` on validated fields.
- `aria-live`: lookup results region, community feed, form/status messages.
- `aria-expanded` on menu/trigger buttons and collapsible replies; `aria-pressed` on toggle buttons and segmented options; `aria-current="page"` on active nav items; `aria-busy` on loading regions.
- 44px minimum touch targets for buttons, inputs, selects, chips, menu items and icon buttons (audited at 375/768/1280).
- Reduced motion: CSS reduces transition/animation durations to near zero under `prefers-reduced-motion: reduce` across layouts, UI components, modals, drawers, toasts, lookup bars, ops pages and seller profile. No JavaScript animation runs on load except scroll reveal on the landing page, which is skipped when reduced motion is on.
- Light and dark themes use CSS tokens; contrast script checks 54+ colour pairs in both themes; Lighthouse accessibility on five key pages scored 100 in Phase 6.
- Preview-only tools have labelled selects ("Dev role", "Preview page state").

---

## 6. Known rough edges and bugs found while verifying

1. **`/app` shows "Page not found"**. `DEPLOY.md` says `/app` → `app.html`, and the dev/preview server serves the app shell there, but the router has no `/app` route. Use `/lookup` and other real paths.
2. **Report filing is missing**. `/seller/:handle/report` is a ComingSoon stub; the landing page describes a full evidence-backed report flow. Only viewing reports/disputes and staff decisions exist.
3. **`/confirm/:token` ignores the token** and always shows sample order `c-1001`; Submit does nothing.
4. **Nothing persists**. Local state (community posts, Helpful clicks, replies, added orders, onboarding ticks, confirmations on the page, staff decisions, seller reviews, moderation decisions, audit additions) is in memory only and resets on reload. Confirmation status changes reset when you leave the confirmations page.
5. **Buyer and seller data are not per user**. Both buyer dev roles see the same rows; any seller sees @loomandlane; local state is shared between roles in the same tab (for example an admin decision appears on the buyer report and seller dispute).
6. **Stale copy**: the seller profile rail says "Community is not live yet. Sample posts only." although the community feed is built. Some sample copy still says actions are not live.
7. **Marketing stubs**: `/how-it-works`, `/tiers`, `/rules` and `/thanks` show ComingSoon even though the landing page already has matching sections. Feature flag `tiers` stays off.
8. **Auth screens are samples**: `/signin` and `/join` render forms with a ComingSoon panel; buttons do nothing; `/signin/check-email` is a stub.
9. **`/admin/reports/:id` with an unknown id** shows an empty state with no page heading (no `h1` on that view).
10. **Preview dev tools overlap content**. The fixed "Dev role" and "Page state" boxes sit bottom-left over the sidebar/footer on desktop and can cover page edges. Mobile app layouts get extra bottom padding in preview, but desktop does not.
11. **Deep links on Cloudflare Pages** are not configured in the repo. `vite preview` serves the landing page for unknown paths when `VITE_ENABLE_APP=false`; Cloudflare Pages returns `404.html` for missing paths. App deep links like `/lookup` on a preview deployment need Pages routing/fallback to `app.html` (there is no `_redirects` file in `public/`). Check this in the Cloudflare preview before sharing a link.
12. **Composer is not a focus-trapped dialog**: it closes on Escape, traps nothing, and the background remains reachable by Tab. The bottom sheet also has no `aria-modal`. Drawers and modals are fine.
13. **Confirmation page lookups**: the buyer confirmations table lists all 5 sample confirmations, including confirmed/issue ones; no buyer-specific filtering.
14. **Legal pages** still contain the draft placeholders listed in the launch checklist; do not collect real user data before replacing them.
15. **App title** always ends with "| Vouch preview", including in a production build where the app is enabled.

---

## 7. CTA config (`src/config/cta.ts`)

The landing page CTA is controlled by one central config. Default behaviour is unchanged.

**File:** `src/config/cta.ts` (TypeScript config; imported by `script.js`; Vite compiles it with no extra dependency).

**Flag:** `VITE_PRIMARY_CTA`

- Unset or any value other than `app` → `waitlist` (default).
- `app` → app mode.
- It is a public build-time flag (Vite inlines it). Never put a secret in a `VITE_` variable.

**What the config exports:**

- `PRIMARY_CTA` — `'waitlist'` or `'app'`.
- `CTA_COPY` — labels and switches for each mode.
- `tallyCtaUrl(search)` and `tallyHiddenFields(search)` — build the Tally fallback URL and popup hidden fields. Mapping is the same as before: `utm_source` → `source`, `utm_campaign` → `campaign`.
- `appCtaUrl(search)` — builds `/signin` and keeps every `utm_*` query parameter from the current page (`utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, any other `utm_*`).
- Constants: `TALLY_FORM_ID = 'gbAxGD'`, `TALLY_SCRIPT_SRC`, `TALLY_FALLBACK_URL`, `APP_SIGNIN_PATH = '/signin'`.

**What changes on the landing page:**

Every `a[data-waitlist]` on the landing page (header CTA, mobile menu CTA, join section CTA) reads its label and destination from the config in `script.js`.

- **`VITE_PRIMARY_CTA` unset or `waitlist` (default):**
  - All three links show the label `Join waitlist`.
  - All three point to the Tally form (`https://tally.so/r/gbAxGD`), with `?source=` / `?campaign=` when `utm_source` / `utm_campaign` are in the page URL.
  - Clicking opens the Tally popup with the same hidden fields as before, with the fallback URL if the script fails.
  - No secondary waitlist link is added. No "Sign in" nav item is added.
  - This is the same behaviour as before.
- **`VITE_PRIMARY_CTA=app`:**
  - All three links become the main CTA: label `Sign in`, destination `/signin?…` with all `utm_*` parameters kept (for example `/?utm_source=test&utm_medium=social&utm_campaign=launch` → `/signin?utm_source=test&utm_medium=social&utm_campaign=launch`).
  - The header CTA is the nav "Sign in" button; the mobile menu CTA and join section CTA also show "Sign in".
  - A small secondary link, `Not ready yet? Join the waitlist`, is added right after the main CTA in the join section. It points to the Tally form with the same `source`/`campaign` tags and uses the same Tally popup handler.
  - `styles.css` has small styles for `.waitlist-secondary`.
- The shared `script.js` runs on `/privacy`, `/terms` and `/404` too, so their header/mobile-menu "Join waitlist" links follow the same config. The secondary link is added only on the landing join section (`.waitlist`).
- The static HTML keeps `data-waitlist`, `href="https://tally.so/r/gbAxGD"` and the text "Join waitlist" as the no-JavaScript fallback; JavaScript applies the config label and destination on load.

**Important:** `VITE_PRIMARY_CTA=app` points to `/signin`, which exists only when `VITE_ENABLE_APP=true`. Keep production on the default `waitlist` unless the app is also enabled in that environment.

**How to test:**

```bash
# Default waitlist mode
VITE_ENABLE_APP=true npm run dev
# open http://localhost:5173/?utm_source=test&utm_campaign=launch

# App mode
VITE_ENABLE_APP=true VITE_PRIMARY_CTA=app npm run dev
# open http://localhost:5173/?utm_source=test&utm_medium=social&utm_campaign=launch
```

---

## 8. Verification results (this handover pass)

- **App routes (VITE_ENABLE_APP=true, dev server, browser):** all 28 routes opened plus an unknown path (404), `/app` and `/_components` at roles visitor, buyer, seller and admin. All rendered with no page errors and no console errors; no horizontal overflow on the tested pages. Guarded routes showed the sign-in panel for the wrong role (checked buyer → /dashboard and /admin, seller → /account, visitor → /seller/loomandlane/report). `/admin/reports/missing-id` showed the empty state. `/app` showed "Page not found". `/_components` showed 29 sections and 58 theme frames.
- **Production build (VITE_ENABLE_APP=false):** build passed. `dist` contains only `index.html`, `privacy.html`, `terms.html`, `404.html`, `robots.txt`, `sitemap.xml` and `assets/`. No `app.html`, no `components.html`, no app strings ("Framework preview", "vouch-demo", "DevRoleSwitcher", "Vouch components", "app.html" all absent). `vite preview` served only the landing page for `/lookup`, `/app`, `/signin`, `/community`, `/_components`, `/admin`, `?demo=1` and unknown paths (landing title, zero app markers). The only `/signin` string in the landing JS is the CTA config constant. On Cloudflare Pages, missing paths get `404.html`.
- **CTA config:** waitlist default verified in browser: three "Join waitlist" links to `https://tally.so/r/gbAxGD?source=test&campaign=launch`, no secondary link, no "Sign in" link. App mode verified in browser: three "Sign in" links to `/signin?utm_source=test&utm_medium=social&utm_campaign=launch`, secondary link "Not ready yet? Join the waitlist" after the join CTA with `https://tally.so/r/gbAxGD?source=test&campaign=launch`.
- **`npm run check`:** passed with exit 0 in production mode (`VITE_ENABLE_APP` unset, landing-only build) and with exit 0 with `VITE_ENABLE_APP=true` (app preview build). Lint, contrast check and build all passed.
