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
import { signInWithMagicLink } from '../lib/auth.js';
import { submitConfirmation } from '../lib/api.js';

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
    note('Sample data only.')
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
    note(`Sample posts loaded: ${posts.length}.`)
  );
}

/** Sign in: send a magic link when Supabase is configured. */
export function signinExtra() {
  const id = 'signin-email';
  return h(
    'form',
    {
      class: 'stub-extra',
      onSubmit: async (event) => {
        event.preventDefault();
        const email = document.getElementById(id)?.value || '';
        const { error } = await signInWithMagicLink(email, 'buyer', false);
        if (error) {
          window.alert(error.message);
          return;
        }
        window.location.href = '/signin/check-email';
      },
    },
    FormField({ id, label: 'Email', hint: 'No password. We send a sign-in link.', children: Input({ id, type: 'email', placeholder: 'you@example.com', label: 'Email' }) }),
    Button({ label: 'Send magic link', type: 'submit' }),
    note('Uses Supabase magic-link auth when configured; otherwise nothing is sent.')
  );
}

/** Join: choose a role and send a magic link. */
export function joinExtra() {
  const emailId = 'join-email';
  return h(
    'form',
    {
      class: 'stub-extra',
      onSubmit: async (event) => {
        event.preventDefault();
        const role = document.querySelector('input[name="join-role"]:checked')?.value || 'buyer';
        const email = document.getElementById(emailId)?.value || '';
        const consent = document.getElementById('join-consent')?.checked;
        if (!consent) {
          window.alert('Please agree to the privacy notice and terms.');
          return;
        }
        const { error } = await signInWithMagicLink(email, role, true);
        if (error) {
          window.alert(error.message);
          return;
        }
        window.location.href = '/signin/check-email';
      },
    },
    h(
      'div',
      { class: 'demo-grid-2' },
      RadioCard({ id: 'join-buyer', name: 'join-role', value: 'buyer', title: 'Buyer', description: 'I want to check sellers before I pay.', checked: true }),
      RadioCard({ id: 'join-seller', name: 'join-role', value: 'seller', title: 'Seller', description: 'I want to build a public record.' })
    ),
    FormField({ id: emailId, label: 'Email', hint: 'We send a sign-in link.', children: Input({ id: emailId, type: 'email', placeholder: 'you@example.com', label: 'Email' }) }),
    h(
      'label',
      { class: 'field__hint', style: { display: 'flex', gap: '8px', alignItems: 'center' } },
      h('input', { type: 'checkbox', id: 'join-consent', required: true }),
      h('span', {}, 'I agree to the ', h('a', { href: '/privacy', 'data-link': '' }, 'privacy notice'), ' and ', h('a', { href: '/terms', 'data-link': '' }, 'terms'))
    ),
    Button({ label: 'Continue', type: 'submit' }),
    note('Uses Supabase magic-link auth when configured; otherwise nothing is sent.')
  );
}

/** Confirm delivery: three choices, single-use submit. */
export function confirmExtra(confirmation) {
  if (!confirmation) return null;
  const expired = confirmation.expiresAt && new Date(confirmation.expiresAt) < new Date();
  const alreadyDone = confirmation.status && confirmation.status !== 'pending';
  return h(
    'div',
    { class: 'stub-extra' },
    h('p', { class: 'stub-order' }, `${confirmation.orderRef} · ${formatRs(confirmation.amount)} · ${timeAgo(confirmation.createdAt)} ago`),
    confirmation.courier ? h('p', { class: 'stub-note' }, `Courier: ${confirmation.courier}`) : null,
    expired ? h('p', { class: 'stub-note' }, 'This confirmation link has expired.') : null,
    alreadyDone ? h('p', { class: 'stub-note' }, `Already submitted: ${confirmation.status}.`) : null,
    h(
      'div',
      { class: 'demo-col' },
      RadioCard({ id: 'confirm-ok', name: 'confirm-choice', value: 'ok', title: 'Received as described', checked: true }),
      RadioCard({ id: 'confirm-missing', name: 'confirm-choice', value: 'missing', title: 'Not received' }),
      RadioCard({ id: 'confirm-issue', name: 'confirm-choice', value: 'issue', title: 'Received with a problem' })
    ),
    Button({
      label: 'Submit',
      disabled: expired || alreadyDone,
      onClick: async () => {
        const choice = document.querySelector('input[name="confirm-choice"]:checked')?.value || 'ok';
        const result = await submitConfirmation(confirmation.token, choice);
        if (result?.ok) {
          window.alert(result.status === 'confirmed' ? 'Thank you. Delivery confirmed.' : 'Thank you. A dispute has been opened.');
        } else {
          window.alert('This confirmation was already submitted or has expired.');
        }
      },
    }),
    note('One confirmation per order. A negative answer opens a dispute.')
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

export function checkEmailExtra() {
  return h(
    'div',
    { class: 'stub-extra' },
    h('p', { class: 'stub-note' }, 'We sent a sign-in link to your email. Open it on this device to finish signing in.'),
    h('p', { class: 'stub-note' }, 'If nothing arrives in a few minutes, check spam or request a new link.'),
    h('a', { class: 'btn btn--ghost btn--sm', href: '/signin', 'data-link': '' }, 'Send another link')
  );
}
