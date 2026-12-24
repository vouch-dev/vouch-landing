# Manual test plan (Phase 9.5)

Run with `VITE_ENABLE_APP=true npm run dev`. Use the Dev role switcher to change roles.

## Auth and invites
- Visit `/join`, tick consent, submit. Check email for magic link.
- Open `/signin/check-email`. Confirm copy mentions pilot invite and spam folder.
- Sign in with a magic link. Confirm `/account` loads for buyer.

## Seller profile and payments
- As seller, open `/dashboard/profile` and edit profile fields.
- Add a payment identifier (UPI or bank). Confirm it shows masked and matches on report filing.
- Remove a payment identifier.

## Verification
- As seller, open `/dashboard/onboarding` and click "Schedule video call".
- As admin, open `/admin/sellers`, review seller, approve. Confirm tier updates.

## Delivery confirmations
- As seller, open `/dashboard/orders`, add an order. Copy the confirmation link.
- Open link in incognito, submit "Received as described". Confirm status becomes confirmed.
- Repeat with "Not received" and confirm a dispute is created and visible to admin.

## Reports
- As buyer, open `/seller/loomandlane/report`, complete four steps with a matching transaction ID.
- Upload 1-5 images/PDFs under 5 MB. Submit. Confirm report appears in `/account/reports`.
- Try duplicate transaction ID; confirm it is blocked.
- File 4 reports in one day; confirm the 4th is blocked.

## Community reporting and search
- As signed-in user, report a post from the post menu. Confirm toast.
- Search community by seller handle and by body text.

## Tiers
- Open `/tiers`. Confirm tiers list.
- After a confirmed delivery, confirm seller tier and progress update.

## Content pages
- Open `/how-it-works`, `/rules`, `/thanks`. Confirm content renders.

## Account
- As buyer, click "Export my data". Confirm JSON downloads.
- Click "Delete account" with open reports; confirm blocked. Resolve reports, retry; confirm request succeeds.

## Admin tracking check
- As admin, open `/admin`, mark a confirmation tracking number as checked.

## Builds
- `npm run check` passes.
- `VITE_ENABLE_APP=false npm run build` passes.