<div align="center">
  <img src="assets/vouch-icon-180.png" alt="Vouch" width="112">
  <h1>Vouch</h1>
  <p><strong>Check the seller before you pay.</strong></p>
  <p>Vouch is a trust layer for online sellers in India. Look up an Instagram seller to see<br>verified deliveries, open disputes, trust tiers and what other buyers say — before you send a rupee.</p>
  <p>
    <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
    <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css&logoColor=white" alt="CSS3">
    <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
    <img src="https://img.shields.io/badge/Runtime%20deps-0-1A7F4B?style=for-the-badge" alt="Zero runtime dependencies">
    <img src="https://img.shields.io/badge/Waitlist-Tally-3B5BFF?style=for-the-badge" alt="Waitlist on Tally">
  </p>
  <p>
    <a href="https://github.com/vouch-dev/vouch-landing/stargazers"><img src="https://img.shields.io/github/stars/vouch-dev/vouch-landing?style=flat-square&color=3B5BFF" alt="GitHub stars"></a>
    <a href="https://github.com/vouch-dev/vouch-landing/commits/main"><img src="https://img.shields.io/github/last-commit/vouch-dev/vouch-landing?style=flat-square&color=1A7F4B" alt="Last commit"></a>
    <img src="https://img.shields.io/github/languages/code-size/vouch-dev/vouch-landing?style=flat-square&color=0E9F9F" alt="Code size">
  </p>
</div>

---

## Why Vouch?

Buying from a small Instagram seller in India usually means sending money first and hoping for the best. One bad order can cost a buyer thousands of rupees, and honest sellers lose sales to people who never deliver.

Vouch gives both sides a record they can check:

- **Buyers** can search a seller before paying, ask other buyers, and report a bad order with real payment proof.
- **Sellers** can get verified once and build a public record with every delivery.

---

## What Vouch does

| | |
| --- | --- |
| 🔍 **Seller lookup** | Paste an Instagram handle and see the seller's record in seconds. |
| 📦 **Verified deliveries** | Orders are checked against courier tracking, and Vouch asks the buyer directly. Sellers never collect their own confirmations. |
| 🧾 **Evidence-backed reports** | Every report needs a transaction ID that matches a payment detail on the seller's profile. Random accusations can't stick. |
| ⚖️ **Right of reply** | Sellers get 72 hours to answer with evidence before anything goes public, plus one appeal after a decision. |
| 🏅 **Trust tiers** | Bronze, Silver and Gold are earned over time with real buyers and low disputes. They can't be bought. |
| 💬 **Community** | Ask about a seller and share what happened. Posts backed by a real purchase are marked as verified and count toward the record. |
| 🔗 **Repeat-offender tracking** | A confirmed scammer can't restart under a new handle. Linked UPI IDs, phone numbers and accounts stay flagged. |
| 🛡️ **Badges you can check** | Every badge links to a live profile, so a copied logo doesn't fool anyone. |
| 🔒 **Private by default** | Buyer names are never shown. Phone numbers and UPI IDs are masked in public. |

---

## How a dispute works

Every report gets a fair hearing. Buyers only see a limited view while a case is open.

| Stage | What happens | What buyers see |
| :---: | --- | --- |
| **01 · Report** | A buyer files a report with the payment's transaction ID. It must match a payment detail on the seller's profile. No match, no report. | Nothing yet. |
| **02 · Notice** | The seller is told what was reported and gets **72 hours** to reply. | At most a count of open disputes. Never the word "scammer". |
| **03 · Reply** | The seller answers with tracking proof, chats, supplier invoices or a refund receipt. | At most a count of open disputes. |
| **04 · Review** | A person checks the evidence against a written rubric and records the reasons for the decision. | At most a count of open disputes. |
| **05 · Outcome** | Dismissed, resolved with a refund, or confirmed. Confirmed needs hard evidence or several independent victims. Either side can appeal once to a different reviewer. | Confirmed entries read "Reported by buyers, evidence reviewed". Dismissed reports are never shown. |

---

## Trust tiers

Tiers come from deliveries, time and disputes — never from a payment. Starting thresholds:

| Tier | Confirmed deliveries | Different buyers | Days active | Dispute rate | Largest order |
| --- | :---: | :---: | :---: | --- | :---: |
| **Verified** | 0 | 0 | 0 | No open hard-evidence disputes | ₹3,000 |
| **Bronze** | 10 | 8 | 30 | No open hard-evidence disputes | ₹5,000 |
| **Silver** | 30 | 20 | 90 | Under 5% disputed | ₹15,000 |
| **Gold** | 100 | 60 | 180 | Under 3% disputed | No cap |

> These are starting thresholds. They will be tuned as real data comes in.

---

## Built with plain web tech

No framework and no runtime dependencies. The pages are hand-written HTML, CSS and JavaScript. Vite bundles them into `dist/` for production.

- **Light and dark theme** — follows your system by default, and the toggle remembers your choice.
- **Keyboard friendly** — skip link, visible focus rings, arrow-key tabs and a working mobile menu.
- **Reduced motion** — animations step aside when your system asks for less movement.
- **Waitlist popup** — the Tally form opens in a popup from every "Join waitlist" button. The Tally script loads once, only when it is needed. Without JavaScript, the buttons still link to the form.
- **Campaign tracking** — `utm_source` and `utm_campaign` from the page URL are passed into the form's hidden `source` and `campaign` fields.

---

## Project structure

```text
vouch-landing/
├── index.html          # Landing page: hero lookup demo, features, disputes, tiers, community, FAQ, waitlist
├── privacy.html        # Privacy notice
├── terms.html          # Terms of use
├── 404.html            # Not found page
├── styles.css          # Site styles, light and dark themes, responsive layout
├── legal.css           # Extra styles for the legal pages
├── script.js           # Lookup demo, tabs, FAQ, theme, mobile menu, Tally popup
├── assets/             # Vouch logos and app icons
├── public/robots.txt   # Copied to dist/robots.txt
├── vite.config.js      # Vite build and clean URL settings
├── package.json        # Vite scripts and Node 22 engine
├── package-lock.json   # Locked build tool versions
├── .nvmrc              # Node 22
├── DEPLOY.md           # Cloudflare Pages settings and pre-push checklist
└── README.md
```

| Page | URL | File |
| --- | --- | --- |
| Landing | `/` | `index.html` |
| Privacy notice | `/privacy` | `privacy.html` |
| Terms of use | `/terms` | `terms.html` |

Clean URLs (`/privacy`, `/terms`) work on Cloudflare Pages. `npm run dev` and `npm run preview` also serve them.

---

## Run it locally

Use Node 22. Then:

```bash
git clone https://github.com/vouch-dev/vouch-landing.git
cd vouch-landing
npm ci
npm run dev
```

Open the URL that Vite prints. To test a production build, run `npm run build` and then `npm run preview`.

Cloudflare Pages settings and the pre-push checklist are in [DEPLOY.md](DEPLOY.md).

To test a campaign link, add UTM parameters:

```text
http://localhost:3000/?utm_source=instagram&utm_campaign=launch
```

Click **Join waitlist**. The popup opens the Tally form with `source=instagram` and `campaign=launch` filled into its hidden fields.

> **Before launch:** the privacy and terms pages still contain highlighted placeholder details (contact email, address, dates) that must be filled in.

---

## Disclaimer

Vouch is independent and isn't affiliated with Instagram or Meta. The sample sellers and posts on the landing page use made-up data to show how the product works. A badge reflects verified records up to now. It isn't a guarantee of future behaviour, so pay in a way you can reverse when you can.

<div align="center">
  <sub>Built with care for buyers and honest sellers in India. 🇮🇳</sub>
</div>
