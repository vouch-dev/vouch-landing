# Vouch demo script (5 minutes)

Use this with a seller or a buyer. Everything is sample data in a browser preview.
Say clearly at the start: **"This is a preview with sample data. Nothing is saved. No real sellers or buyers are shown."**
Do not claim real data, real deliveries, real reports or real verification.

Setup before the call:

```bash
VITE_ENABLE_APP=true npm run dev
```

Open `http://localhost:5173/lookup?demo=1` (or the `app` preview URL with `?demo=1`).
Keep the preview page open. The "Dev role" and "Page state" boxes sit at the bottom left.
If you are on a deployed preview and the CTA flag is set to app, use the route URLs directly.

---

## Before you start (15 seconds)

- Banner at the top: "Framework preview. Nothing is saved."
- Bottom-left box: **Dev role**. You will change it during the demo.
- Bottom-left box: **Page state** (Ready / Loading / Empty / Error / Not allowed). Leave it on Ready.
- Every seller, post, report and number is a made-up sample. All screens show a "Sample" chip.

Say: "Vouch is a trust layer for checking online sellers before you pay. I will show you what a buyer sees, what a seller sees, and the staff review screen. Everything here is sample data."

---

## 0:00–0:30 — Lookup (any audience)

1. Set **Dev role** to `visitor` (bottom-left).
2. Open `/lookup`.
3. Type `loom` or click the chip `@loomandlane`.
4. Point to the result card: status "Verified seller", Gold badge, 214 deliveries, 86% independent buyers, 1.4% dispute rate, 0 open disputes.
5. Type `beauty` or click `@glowshelf.co` to show a second seller with "Dispute open" and 1 open dispute.
6. Say: "A buyer can check a seller before paying. The record shows deliveries, disputes and a trust tier. In this preview all sellers are samples."

---

## 0:30–1:30 — Seller profile (any audience)

1. Click **View full profile** on the result card (or open `/seller/loomandlane`).
2. Point to the header, tier badge, and the four stat cards.
3. Point to **Progress to next tier** (deliveries toward the next tier).
4. Point to **Recent verified deliveries**: each row has a masked buyer and an amount. Say: "Every delivery is backed by a buyer confirmation. In the preview these rows are sample data."
5. Click the tier badge or show the right rail **Badge and QR** (placeholder QR) and **Community preview**.
6. Click **Share**. A toast says the share link is copied. Say: "A seller can share this profile link."
7. Say: "Trust tiers come from deliveries, time and disputes, never from a payment." (The rules text is sample; tier calculation is not live.)

---

## 1:30–2:15 — Community (any audience)

1. Open `/community`.
2. Show the **Discussion / Verified** switch and switch to Verified. Say: "Verified posts are backed by a confirmed delivery. Unverified posts do not change a seller's score."
3. Point to the **Verified purchase** chip and the **Unverified** chip. Use a sample post such as `/community/p-3001`.
4. On the thread, point to the seller reply card (left accent bar and "Seller reply" chip) and the reply box. Say: "Sellers get a right of reply."
5. Go back to `/community`. Click a post's **Helpful** button. Say: "Posts and replies here are sample content. Helping or posting in this preview stays in memory and disappears when you reload."
6. If the person is a seller, mention the composer: set **Dev role** to `seller`, click "Ask about a seller…", show the seller tag autocomplete and the **Warning** type (it needs proof before posting). Do not post unless you want to show the toast.

---

## 2:15–3:15 — Buyer view (use this block for buyers)

1. Set **Dev role** to `buyer` (bottom-left). Wait for the page to update.
2. Open `/account`. Point to the stats, the "Waiting for your confirmation" table and "Your recent reports".
3. Open `/account/confirmations`. Click the "Confirm" button on sample order `V-1001` (or `V-1005`).
4. In the "Confirm delivery" drawer, pick **Received as described** and click **Submit confirmation**. Point to the new Confirmed status and the toast ("Sample confirmation saved for V-1001. Nothing is saved."). Say: "The buyer confirms only after the parcel arrives. Only confirmed deliveries count on a seller's record."
5. Close the drawer. Open `/account/reports`. Point to sample report `r-2001`: awaiting reply, live countdown, seller reply window, and the expandable "Status timeline".
6. Say: "Reports and confirmations here are sample records. Filing a new report is not built yet. The seller gets 72 hours to reply before staff review."

---

## 2:15–3:15 — Seller view (use this block for sellers instead)

1. Set **Dev role** to `seller`.
2. Open `/dashboard`. Point to the warning banner "1 dispute needs a reply" with the live countdown, the tier/deliveries stats, the onboarding checklist (3/6 steps done) and recent orders.
3. Open `/dashboard/disputes`. Point to sample report `r-2005` (awaiting reply) and its timeline. Click **Reply to report**.
4. Type a short sample reply (for example "Sample reply: I will check the courier receipt and update you.") and click **Send reply**. The reply appears on the card and a toast says "Sample reply saved to local state. Nothing is saved."
5. Open `/dashboard/orders`. Click **Add order**. Type `V-1012`, tracking `SAMPLE-TRK-1012`, amount `1200`, contact `sample@example.test`, click **Add order**. Point to the masked buyer `s***@example.test` and the "New" chip. Say: "Orders, replies and ticks stay in memory in this preview and are lost on reload."
6. Open `/dashboard/profile` and point to the public profile preview and badge.

---

## 3:15–4:15 — Staff review (any audience)

1. Set **Dev role** to `admin`.
2. Open `/admin`. Point to the counts and "Reports needing attention".
3. Open `/admin/reports/r-2001`. Point to details, the seller reply space, the 5-stage timeline, evidence with sample chat excerpts, and the audit trail.
4. In the **Decision** panel, pick **Resolve report**, type a short reason (for example "Sample demo decision."), click **Review decision**, then **Confirm decision** in the modal.
5. Point to the recorded outcome and the new audit entry. Say: "Every decision needs a reason and goes to the audit log. This is local state only and nothing is saved."
6. Optional: open `/admin/sellers` and show the review drawer (masked ID last 4, masked UPI `loo***@upi`). Open `/admin/moderation` to show flagged sample posts.

---

## 4:15–4:45 — Close and limits (say this clearly)

Say:

- "This is the app skeleton with sample data: lookup, seller profiles, community, buyer confirmations and reports, seller dashboard, and staff screens."
- "What is mocked: sign-in, saving data, filing new reports, confirmation links, emails, tier calculation, moderation and real verification. Nothing here checks a real seller or stores real data."
- "The next step is feedback on the flow, before we connect a real backend."

---

## 4:45–5:00 — Ask for feedback

Use the questions below.

---

## 8 feedback questions

1. After seeing the seller profile, what would make you trust the record enough to pay a seller you have not bought from before?
2. What is the first thing you would check: verified deliveries, dispute rate, open disputes, or the tier badge? Why?
3. For buyers: would you confirm a delivery after it arrives? What would make that easy or safe for you?
4. For sellers: would you reply to a report within 72 hours? What would you need to see in the report to reply well?
5. Which screen felt confusing or had too much information? Point to it.
6. What is missing on the seller profile or shop page that you would need before sharing it with a buyer?
7. Would you use the community feed before paying? What would make a post feel trustworthy or untrustworthy?
8. If this were live next month, would you use it or recommend it to a friend? What is the one thing that must work first?
