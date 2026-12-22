import { h } from '../components/ui/dom.js';
import { Card } from '../components/ui/Card.js';
import { Badge } from '../components/ui/Badge.js';
import { pageHead } from './pagekit.js';

export function renderHowItWorksPage() {
  const page = h('div', { class: 'page ops-page' });
  page.replaceChildren(
    pageHead({ title: 'How it works', description: 'Four steps: look up, pay, confirm, review.' }),
    h('div', { class: 'ops-wrap' },
      Card({ title: '1. Look up the seller', children: [h('p', { class: 'ops-text' }, 'Search by handle before you pay. See confirmed deliveries, open disputes, tier and recent community posts.')] }),
      Card({ title: '2. Pay safely', children: [h('p', { class: 'ops-text' }, 'Pay only through the identifiers registered by the seller. Keep your transaction ID.')] }),
      Card({ title: '3. Confirm delivery', children: [h('p', { class: 'ops-text' }, 'Use the single-use link the seller sends. Your answer builds the seller record.')] }),
      Card({ title: '4. Review and report', children: [h('p', { class: 'ops-text' }, 'If something goes wrong, file a report with proof. The seller has 72 hours to reply.')] })
    )
  );
  return page;
}

export function renderTiersPage() {
  const page = h('div', { class: 'page ops-page' });
  const tiers = [
    ['Unverified', 'No confirmed deliveries yet.'],
    ['Verified', 'Identity and payment details checked. No delivery record yet.'],
    ['Bronze', '10+ deliveries, 8+ buyers, 30+ days active.'],
    ['Silver', '30+ deliveries, 20+ buyers, 90+ days, under 5% disputed.'],
    ['Gold', '100+ deliveries, 60+ buyers, 180+ days, under 3% disputed.'],
  ];
  page.replaceChildren(
    pageHead({ title: 'Trust tiers', description: 'Tiers come from deliveries, time and disputes, never from a payment.' }),
    h('div', { class: 'ops-wrap' },
      ...tiers.map(([name, desc]) => Card({ title: name, children: [h('p', { class: 'ops-text' }, desc)] }))
    )
  );
  return page;
}

export function renderRulesPage() {
  const page = h('div', { class: 'page ops-page' });
  page.replaceChildren(
    pageHead({ title: 'Community and report rules', description: 'Short, plain rules for posts, reports and seller replies.' }),
    h('div', { class: 'ops-wrap' },
      Card({ title: 'Posts', children: [h('p', { class: 'ops-text' }, 'Be factual. No personal attacks. Sellers can reply once.')] }),
      Card({ title: 'Reports', children: [h('p', { class: 'ops-text' }, 'One report per transaction. Provide a transaction ID and evidence. Sellers have 72 hours to reply.')] }),
      Card({ title: 'Evidence', children: [h('p', { class: 'ops-text' }, 'Images and PDFs only, 5 MB each, up to 5 files. Files are private.')] })
    )
  );
  return page;
}

export function renderThanksPage() {
  const page = h('div', { class: 'page ops-page' });
  page.replaceChildren(
    pageHead({ title: 'Thanks for joining', description: 'Waitlist thank-you page.' }),
    h('div', { class: 'ops-wrap' },
      Card({ title: 'You are on the list', children: [h('p', { class: 'ops-text' }, 'We will email you when Vouch opens in your city.')] })
    )
  );
  return page;
}