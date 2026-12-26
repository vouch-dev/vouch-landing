# E2E tests

These tests run against a **separate Supabase TEST project**. Never point them at the pilot database.

## Setup

1. Create a new Supabase project (test only).
2. Apply every migration in `supabase/migrations/` in order (0001_init through 0014_part0_auth) in the SQL editor.
3. Copy `.env.example` to `.env.test.local` and fill in:
   - `TEST_SUPABASE_URL`
   - `TEST_SUPABASE_ANON_KEY`
   - `TEST_SUPABASE_SERVICE_ROLE_KEY`
4. Run `npm run test:e2e`.

The guard script (`scripts/check-e2e-env.mjs`) refuses to run if any `TEST_*` variable is missing.

## What is covered

- Sign-in via magic link and account page access.
- Delivery confirmation: create, submit, second use fails.
- Profile save and verification status persistence.
- Report flow: matching payment id, evidence upload, seller reply, admin decision, appeal.
- Cross-user privacy: RLS blocks reading and changing another user's data and evidence.
- Security: uninvited signup blocked, signed-out reads blocked, server-side report filing checks, self-grant of role/verification/tier blocked.

## Not covered

- Full UI-driven flows for every page (some pages still use sample data).
- Email delivery (magic links are generated server-side, no email sent).
- Tier recompute end-to-end against real data.
- Moderation queue UI.
- Performance or accessibility.
- Mobile viewport testing.