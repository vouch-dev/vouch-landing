# Vouch: app framework spec (for Freebuff)

## 0. Scope: read this first
Build the **skeleton only**: routes, layouts, navigation, reusable components, typed mock data and the states every page needs. **No real features.**

Do NOT build: authentication, a database, payments, file uploads, email sending, scraping, courier or Instagram integrations, or any real moderation logic. Pages must show realistic placeholder content from mock files and clearly say when a feature is not live.

Use the framework and styling the landing page already uses. If something below doesn't fit it, adapt and tell me what you changed.

## 1. Principles
1. Every route in section 2 exists, renders, and is reachable from navigation.
2. Real layout, fake content. Anything that would need a backend shows a "Coming soon" panel.
3. All data comes through `src/lib/api.ts`, which returns mock data. Features later replace its internals, not the pages.
4. Feature flags in `src/lib/flags.ts` control which features show as live. All start `false`.
5. Visual language matches the landing page: tokens in section 5, light and dark mode, 44px minimum touch targets, visible keyboard focus, reduced motion respected.
6. A thin banner on every app page: "Framework preview. Nothing is saved." (hidden by a flag).

## 2. Route map
| Route | Layout | Access | Page purpose (stub) |
|---|---|---|---|
| `/` | Marketing | Public | Existing landing page |
| `/thanks` | Marketing | Public | Waitlist thank-you |
| `/how-it-works` | Marketing | Public | Four-step explainer, static text |
| `/tiers` | Marketing | Public | Tier table, static |
| `/rules` | Marketing | Public | Community and report rules, static |
| `/privacy`, `/terms` | Marketing | Public | Existing legal pages |
| `/lookup` | App | Public | Search box, sample chips, result card |
| `/seller/[handle]` | App | Public | Seller profile |
| `/seller/[handle]/report` | App | Signed in | Report stepper, no real submit |
| `/community` | App | Public to read | Feed with two lanes |
| `/community/[id]` | App | Public to read | Thread |
| `/signin` | Auth | Public | Email field, "Send magic link" (does nothing) |
| `/signin/check-email` | Auth | Public | "Check your inbox" screen |
| `/join` | Auth | Public | Choose Buyer or Seller |
| `/confirm/[token]` | Minimal | Public link | Buyer confirms a delivery |
| `/account` | Account | Buyer | Overview |
| `/account/confirmations` | Account | Buyer | List of orders to confirm |
| `/account/reports` | Account | Buyer | My reports and their status |
| `/account/settings` | Account | Signed in | Profile, data, delete account |
| `/dashboard` | Account | Seller | Overview |
| `/dashboard/onboarding` | Account | Seller | Verification checklist |
| `/dashboard/orders` | Account | Seller | Orders table, add-order drawer |
| `/dashboard/disputes` | Account | Seller | Disputes list, reply drawer |
| `/dashboard/profile` | Account | Seller | Public profile, badge and QR preview |
| `/admin` | Admin | Staff | Counts overview |
| `/admin/reports`, `/admin/reports/[id]` | Admin | Staff | Queue and review screen |
| `/admin/sellers` | Admin | Staff | Verification queue |
| `/admin/moderation` | Admin | Staff | Flagged posts |
| `/admin/audit` | Admin | Staff | Decision log |
| `*` | Marketing | Public | 404 page |

Route guards are stubs: a guarded page shows a "Sign in to continue" panel when the dev role does not match (section 7). No real redirects needed yet.

## 3. Layouts
**Marketing** (public pages)
```
+--------------------------------------------------------------+
| (logo) Vouch   Lookup  Community  How it works  [Sign in]    |
+--------------------------------------------------------------+
|                         page content                         |
+--------------------------------------------------------------+
| (c) Vouch        Privacy   Terms   Rules                     |
+--------------------------------------------------------------+
```
**App** (lookup, seller, community): same top bar as Marketing, content max-width 1120px, optional right rail on desktop that drops below content on mobile.

**Account** (buyer and seller areas)
```
+--------------------------------------------------------------+
| (logo) Vouch                                  (avatar) menu  |
+------------+-------------------------------------------------+
| Overview   |  Page title                         [Action]    |
| Orders     |  -----------------------------------------------|
| Disputes   |  content                                        |
| Profile    |                                                 |
| Settings   |                                                 |
+------------+-------------------------------------------------+
```
Sidebar becomes a bottom tab bar under 768px. Items differ for buyer and seller.

**Auth**: centered card, 400px wide, logo above it, no navigation.

**Admin**: same shell as Account but a dark sidebar, dense tables, and a "Staff area" label.

**Minimal** (`/confirm/[token]`): logo only, one centered column, no navigation, so the buyer can finish in one screen.

## 4. Key screens (wireframes)
**/lookup**
```
 Check a seller
 [ @handle ......................................] [Search]
 Try a sample: (@loomandlane) (@pixelbazaar.in) (@glowshelf.co)
 +----------------------------------------------------------+
 | (dot) Verified seller            [Gold]                  |
 | @loomandlane                                             |
 | Deliveries 214 | Independent 86% | Disputes 1.4% | Open 0|
 | [View full profile]            [Report this seller]      |
 +----------------------------------------------------------+
 No match -> EmptyState: "No record yet" + advice text
```
**/seller/[handle]**
```
 @handle  [Tier]  (status)            [Report] [Share]
 +-------------------------+  +---------------------------+
 | 4 StatCards             |  | Community preview (3 posts)|
 | ProgressBar: next tier  |  | "Ask about this seller"    |
 | Recent verified         |  | What this badge means      |
 | deliveries (table)      |  | Badge and QR (placeholder) |
 +-------------------------+  +---------------------------+
```
**/seller/[handle]/report**
```
 Stepper: 1 Payment  2 What happened  3 Evidence  4 Review
 Step body: fields (transaction ID, date, amount) -> Next/Back
 Footer note: "The seller gets 72 hours to reply before anything is public."
 Submit shows a Coming soon dialog.
```
**/community**
```
 [Discussion | Verified]  (segmented)
 +-------------------------------+  +--------------------+
 | Composer (disabled):          |  | Rules (short list)  |
 | "Sign in to post"             |  | Verified lane help  |
 | PostCard  PostCard  PostCard  |  +--------------------+
 +-------------------------------+
```
**/signin and /join**
```
 +------------------------------+      +--------------------------+
 | Sign in                      |      | Join Vouch               |
 | [ email ............... ]    |      | ( ) Buyer   ( ) Seller   |
 | [Send magic link]            |      | [Continue]               |
 | No password. Check email.    |      +--------------------------+
 +------------------------------+
```
**/dashboard (seller)**
```
 Overview                                    [Add order]
 [Alert: 1 dispute needs a reply, due in 41h]
 +-------------+ +-------------+ +----------------------+
 | Tier + bar  | | Deliveries  | | Onboarding checklist |
 +-------------+ +-------------+ +----------------------+
 Recent orders (table, 5 rows)
```
**/dashboard/orders and /dashboard/disputes**
```
 Table: order ref | buyer (masked) | amount | tracking | status
 [Add order] opens Drawer: order ref, tracking no., courier, amount, buyer contact
 Disputes: card per dispute with Timeline (5 stages) + [Reply] drawer, countdown
```
**/confirm/[token]**
```
 Order from @handle, 12 Dec, Rs 4,200
 ( ) Received as described
 ( ) Not received
 ( ) Received with a problem
 [Submit]            Footer: privacy link
```
**/admin/reports/[id]**
```
 +-----------------+ +------------------+ +----------------+
 | Report details  | | Evidence list    | | Decision panel |
 | status, dates   | | (file rows)      | | Dismiss        |
 | seller reply    | | chat excerpts    | | Resolve        |
 +-----------------+ +------------------+ | Confirm        |
                                          | Audit trail    |
                                          +----------------+
```

## 5. Design tokens (match the landing page)
- **Colors:** background `#FAFAFA`, surface `#FFFFFF`, ink `#1D1D1F`, muted `#5E5E63`, line `#E5E5EA`, accent `#3B5BFF` (dark mode `#7C93FF`). Semantic: ok `#1A7F4B`, danger `#B42318`. Tier chips: gold `#FFE08A`, silver `#D9DEE8`, bronze `#F7DCC8`, verified `#E4E4E9`. Dark mode values mirror the landing page.
- **Type:** the landing page font stack. Scale 14, 16, 17, 20, 24, 32, 52. Headings weight 600, tight letter-spacing.
- **Shape:** 14px radius for inputs and buttons, 22px for panels, 1px hairline borders, one soft shadow for floating panels only.
- **Motion:** state-change transitions only (200 to 350ms), none on load, off under `prefers-reduced-motion`.

## 6. Components to build (`src/components`)
`ui/`: Button, IconButton, Input, Select, Textarea, Checkbox, RadioCard, FormField (label, hint, error), SegmentedControl, Tabs, Badge, TierBadge, StatusDot, Card/Panel, StatCard, ProgressBar, Table, Stepper, Timeline, Drawer, Modal, Toast, Skeleton, EmptyState, ComingSoon, Avatar, SearchBox, Pagination, Banner.
`domain/`: SellerCard, SellerHeader, TrustStats, TierProgress, DeliveryRow, PostCard, Composer (disabled), ReportStepper, DisputeCard, OrderForm (UI only), ConfirmChoice, DevRoleSwitcher.
Each component gets props typed and a short usage comment. Build a hidden `/_components` page that shows every component in every state (dev only).

## 7. Data, auth and flags
`src/lib/types.ts`
```ts
type Role = 'visitor' | 'buyer' | 'seller' | 'admin'
type Tier = 'unverified' | 'verified' | 'bronze' | 'silver' | 'gold'
type ReportStatus = 'submitted' | 'notice_sent' | 'awaiting_reply' | 'in_review' | 'dismissed' | 'resolved' | 'confirmed'
interface User { id: string; email: string; role: Role; displayName: string }
interface Seller { id: string; handle: string; category: string; tier: Tier; confirmedDeliveries: number; independentShare: number; disputeRate: number; openDisputes: number; activeSince: string; status: 'active' | 'dispute_open' | 'suspended' }
interface Confirmation { id: string; sellerId: string; orderRef: string; amount: number; trackingRef: string; status: 'pending' | 'confirmed' | 'issue'; createdAt: string }
interface Report { id: string; sellerId: string; reporterId: string; status: ReportStatus; createdAt: string; replyDueAt?: string }
interface Post { id: string; authorId: string; sellerId?: string; lane: 'discussion' | 'verified'; body: string; createdAt: string }
```
`src/mock/`: three sellers (loomandlane gold, pixelbazaar.in silver, glowshelf.co dispute open), five confirmations, three reports in different statuses, six posts across both lanes, two users per role. Handles and numbers are made up; label them as samples in the UI.

`src/lib/api.ts`: async functions (`searchSellers`, `getSeller`, `listPosts`, `listConfirmations`, `listReports`, ...) returning the mock data after a short fake delay, so loading states are real.

`src/lib/auth.ts`: `useSession()` returns the current dev user. `DevRoleSwitcher` (bottom-left, dev builds only) switches between visitor, buyer, seller and admin so every area can be viewed.

`src/lib/flags.ts`: `{ lookup, reports, community, confirmations, tiers, admin }`, all `false`. Pages check a flag and show `ComingSoon` over the real layout.

## 8. States every page needs
Loading (Skeleton), empty (EmptyState with a next step), error (message, what to do, Retry), not allowed (Sign in panel), feature not live (ComingSoon), and 404.

## 9. Suggested structure (adapt to the existing framework)
```
src/
  layouts/        Marketing, App, Account, Auth, Admin, Minimal
  routes or pages/  one file per route in section 2
  components/ui/  components/domain/
  lib/            types.ts  api.ts  auth.ts  flags.ts  format.ts
  mock/           sellers.ts  confirmations.ts  reports.ts  posts.ts  users.ts
  styles/         tokens.css
```

## 10. Build steps (commit after each; show me the diff first)
1. **Tokens and base UI:** tokens, light and dark themes, Button, Input, Badge, Card, FormField, `/_components` page.
2. **Layouts and navigation:** all six layouts, responsive nav, footer, mobile tab bar, 404.
3. **Mock data and lib:** types, mock files, `api.ts`, `auth.ts`, `flags.ts`, DevRoleSwitcher.
4. **Public routes:** `/lookup`, `/seller/[handle]`, `/community`, `/community/[id]`, marketing pages.
5. **Auth and join:** `/signin`, `/signin/check-email`, `/join`, `/confirm/[token]`.
6. **Account and dashboard:** buyer and seller routes with their sidebars.
7. **Admin:** all admin routes with dense tables.
8. **Polish and QA:** states on every page, keyboard pass, 375, 768 and 1280px checks, dark mode, no console errors, build passes.

**Acceptance:** all routes load with no errors; every link works; nothing sends data anywhere except the existing waitlist form; no secrets in the repo; Lighthouse accessibility 90 or higher on three sampled pages.

## 11. Launch checklist (keep this section)
- [ ] Fill the highlighted placeholders in the privacy and terms pages, remove the DRAFT comment, and have a lawyer review both.
- [ ] Replace the sample data and "Framework preview" banner before any public launch.
- [ ] Write full service terms and an updated privacy notice before collecting seller or buyer data.
- [ ] Security review of auth and data storage before real users sign up.
