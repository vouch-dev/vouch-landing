// Small wireframe extras for stub pages. UI only: nothing sends data or saves.

import { h } from '../components/ui/dom.js';
import { SearchBox } from '../components/ui/SearchBox.js';
import { SegmentedControl } from '../components/ui/SegmentedControl.js';
import { FormField } from '../components/ui/FormField.js';
import { Input } from '../components/ui/Input.js';
import { Button } from '../components/ui/Button.js';
import { RadioCard } from '../components/ui/RadioCard.js';
import { TierBadge } from '../components/ui/TierBadge.js';
import { StatCard } from '../components/ui/StatCard.js';
import { formatRs, timeAgo } from '../lib/format.js';

function note(text) {
  return h('p', { class: 'stub-note' }, text);
}

/** Lookup stub: search box and sample handles. */
export function lookupExtra() {
  return h(
    'div',
    { class: 'stub-extra' },
    SearchBox({ id: 'lookup-search', label: 'Check a seller', placeholder: '@handle' }),
    h(
      'p',
      { class: 'stub-note' },
      'Try a sample: ',
      h('button', { class: 'stub-chip', type: 'button' }, '@loomandlane'),
      ' ',
      h('button', { class: 'stub-chip', type: 'button' }, '@pixelbazaar.in'),
      ' ',
      h('button', { class: 'stub-chip', type: 'button' }, '@glowshelf.co')
    ),
    note('Sample data only. Search is not live yet.')
  );
}

/** Seller profile stub: header card from the loaded sample seller. */
export function sellerExtra(seller) {
  if (!seller) return null;
  return h(
    'div',
    { class: 'stub-extra' },
    h(
      'div',
      { class: 'seller-stub-head' },
      h('div', {}, h('strong', {}, `@${seller.handle}`), h('p', { class: 'stub-note' }, `${seller.category} · Sample seller`)),
      TierBadge({ tier: seller.tier })
    ),
    h(
      'div',
      { class: 'stat-grid' },
      StatCard({ label: 'Deliveries', value: String(seller.confirmedDeliveries), hint: 'Confirmed' }),
      StatCard({ label: 'Independent', value: `${seller.independentShare}%`, hint: 'Buyers' }),
      StatCard({ label: 'Disputes', value: `${seller.disputeRate}%`, hint: 'Rate' }),
      StatCard({ label: 'Open disputes', value: String(seller.openDisputes), hint: seller.status === 'dispute_open' ? 'Dispute open' : 'All clear', tone: seller.openDisputes > 0 ? 'danger' : 'ok' })
    )
  );
}

/** Community stub: lane switch and loaded sample count. */
export function communityExtra(posts = []) {
  return h(
    'div',
    { class: 'stub-extra' },
    SegmentedControl({
      name: 'lane',
      ariaLabel: 'Feed lane',
      options: [
        { value: 'discussion', label: 'Discussion' },
        { value: 'verified', label: 'Verified' },
      ],
      value: 'discussion',
    }),
    note(`Sample posts loaded: ${posts.length}. The feed is not live yet.`)
  );
}

/** Sign in stub: email field and a button that does nothing. */
export function signinExtra() {
  const id = 'signin-email';
  return h(
    'form',
    {
      class: 'stub-extra',
      onSubmit: (event) => event.preventDefault(),
    },
    FormField({ id, label: 'Email', hint: 'No password. We would send a sign-in link.', children: Input({ id, type: 'email', placeholder: 'you@example.test', label: 'Email' }) }),
    Button({ label: 'Send magic link', type: 'submit' }),
    note('Sample only. No email is sent.')
  );
}

/** Join stub: choose Buyer or Seller. */
export function joinExtra() {
  return h(
    'div',
    { class: 'stub-extra' },
    h(
      'div',
      { class: 'demo-grid-2' },
      RadioCard({ id: 'join-buyer', name: 'join-role', value: 'buyer', title: 'Buyer', description: 'I want to check sellers before I pay.', checked: true }),
      RadioCard({ id: 'join-seller', name: 'join-role', value: 'seller', title: 'Seller', description: 'I want to build a public record.' })
    ),
    Button({ label: 'Continue' }),
    note('Sample only. Nothing is saved.')
  );
}

/** Confirm stub: three delivery choices and a submit button that does nothing. */
export function confirmExtra(confirmation) {
  if (!confirmation) return null;
  return h(
    'div',
    { class: 'stub-extra' },
    h('p', { class: 'stub-order' }, `${confirmation.orderRef} · ${formatRs(confirmation.amount)} · ${timeAgo(confirmation.createdAt)} ago`),
    h(
      'div',
      { class: 'demo-col' },
      RadioCard({ id: 'confirm-ok', name: 'confirm-choice', value: 'ok', title: 'Received as described', checked: true }),
      RadioCard({ id: 'confirm-missing', name: 'confirm-choice', value: 'missing', title: 'Not received' }),
      RadioCard({ id: 'confirm-issue', name: 'confirm-choice', value: 'issue', title: 'Received with a problem' })
    ),
    Button({ label: 'Submit' }),
    note('Sample only. Nothing is saved.')
  );
}

/** Admin overview stub: counts from the sample API. */
export function adminExtra(counts) {
  if (!counts) return null;
  return h(
    'div',
    { class: 'stat-grid' },
    StatCard({ label: 'Sellers', value: String(counts.sellers), hint: 'Sample records' }),
    StatCard({ label: 'Open reports', value: String(counts.openReports), hint: 'Sample records', tone: counts.openReports ? 'danger' : 'ok' }),
    StatCard({ label: 'Posts', value: String(counts.posts), hint: 'Sample records' }),
    StatCard({ label: 'Confirmations', value: String(counts.confirmations), hint: 'Sample records' })
  );
}
