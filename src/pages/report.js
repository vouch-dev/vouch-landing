import { h, uid } from '../components/ui/dom.js';
import { Card } from '../components/ui/Card.js';
import { Button } from '../components/ui/Button.js';
import { Input } from '../components/ui/Input.js';
import { Textarea } from '../components/ui/Textarea.js';
import { showToast } from '../components/ui/Toast.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { canAccess, getCurrentUser, useSession } from '../lib/auth.js';
import { getSeller, matchPaymentIdentifier, countReportsByReporterToday, hasDuplicateReport, createReport, uploadEvidence } from '../lib/api.js';
import { pageHead, go, accessDenied, opsSkeleton } from './pagekit.js';

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

export function renderReportPage(params) {
  const title = 'Report a seller';
  if (!canAccess('signed_in')) return accessDenied(title, 'signed_in');
  const page = h('div', { class: 'page ops-page' });
  const forced = new URLSearchParams(window.location.search).get('state') || '';
  const handle = (params?.handle || '').trim();

  async function load() {
    page.replaceChildren(pageHead({ title, description: 'Four steps: payment proof, what happened, evidence, review.' }), opsSkeleton());
    try {
      const seller = await getSeller(handle);
      if (!seller) {
        page.replaceChildren(pageHead({ title }), EmptyState({ title: 'Seller not found', description: 'Check the handle and try again.', actionLabel: 'Back to lookup', onAction: () => go('/lookup') }));
        return;
      }
      page.replaceChildren(pageHead({ title, description: `Reporting @${seller.handle}` }), renderFlow(seller));
    } catch {
      page.replaceChildren(pageHead({ title }), h('p', { class: 'ops-muted' }, 'Could not load seller.'));
    }
  }

  load();
  return page;
}

function renderFlow(seller) {
  const user = getCurrentUser();
  const state = {
    step: 1,
    transactionId: '',
    happenedAt: '',
    amount: '',
    description: '',
    files: [],
    matched: null,
    checking: false,
    submitting: false,
  };

  const host = h('div', { class: 'ops-wrap' });

  function render() {
    host.replaceChildren(Card({
      title: `Step ${state.step} of 4`,
      description: stepTitle(state.step),
      children: [
        state.step === 1 ? stepPayment(seller, state, render) : null,
        state.step === 2 ? stepWhatHappened(state, render) : null,
        state.step === 3 ? stepEvidence(state, render) : null,
        state.step === 4 ? stepReview(seller, state, render) : null,
      ].filter(Boolean),
    }));
  }

  render();
  return host;
}

function stepTitle(step) {
  return ['Payment proof', 'What happened', 'Evidence', 'Review and submit'][step - 1];
}

function stepPayment(seller, state, render) {
  const next = async () => {
    const tx = state.transactionId.trim();
    if (!tx) { showToast('Transaction ID is required.', { tone: 'danger' }); return; }
    state.checking = true;
    render();
    const ok = await matchPaymentIdentifier(seller.id, tx);
    state.checking = false;
    state.matched = ok;
    if (!ok) {
      render();
      return;
    }
    state.step = 2;
    render();
  };
  return h('div', { class: 'ops-form' },
    h('p', { class: 'ops-text' }, "Enter the transaction ID that matches one of the seller's registered payment identifiers."),
    h('div', { class: 'ops-form__row' }, h('label', { class: 'field__label' }, 'Transaction ID'), Input({ id: 'report-tx', value: state.transactionId, placeholder: 'UPI ref or transaction ID', onInput: (e) => { state.transactionId = e.target.value; } })),
    h('div', { class: 'ops-form__row' }, h('label', { class: 'field__label' }, 'Date'), Input({ id: 'report-date', type: 'date', value: state.happenedAt, onInput: (e) => { state.happenedAt = e.target.value; } })),
    h('div', { class: 'ops-form__row' }, h('label', { class: 'field__label' }, 'Amount (Rs)'), Input({ id: 'report-amount', type: 'number', value: state.amount, onInput: (e) => { state.amount = e.target.value; } })),
    state.matched === false ?     h('p', { class: 'field__error', role: 'alert' }, "This transaction ID does not match the seller's registered payment identifiers. You can invite this seller instead.") : null,
    state.matched === false ? h('div', { class: 'ops-actions' }, h('a', { class: 'btn btn--ghost btn--sm', href: `/seller/${encodeURIComponent(seller.handle)}`, 'data-link': '' }, 'Invite this seller instead')) : null,
    h('div', { class: 'ops-actions' }, Button({ label: state.checking ? 'Checking...' : 'Next', variant: 'primary', disabled: state.checking, onClick: next }))
  );
}

function stepWhatHappened(state, render) {
  return h('div', { class: 'ops-form' },
    h('div', { class: 'ops-form__row' }, h('label', { class: 'field__label' }, 'What happened'), Textarea({ id: 'report-desc', rows: 6, value: state.description, placeholder: 'Describe what happened, with dates.', onInput: (e) => { state.description = e.target.value; } })),
    h('div', { class: 'ops-actions' },
      Button({ label: 'Back', variant: 'secondary', onClick: () => { state.step = 1; render(); } }),
      Button({ label: 'Next', variant: 'primary', onClick: () => { if (!state.description.trim()) { showToast('Please describe what happened.', { tone: 'danger' }); return; } state.step = 3; render(); } })
    )
  );
}

function stepEvidence(state, render) {
  const onFiles = (event) => {
    const picked = Array.from(event.target.files || []);
    for (const f of picked) {
      if (state.files.length >= MAX_FILES) { showToast(`At most ${MAX_FILES} files.`, { tone: 'danger' }); break; }
      if (!ALLOWED.includes(f.type)) { showToast('Images and PDFs only.', { tone: 'danger' }); continue; }
      if (f.size > MAX_BYTES) { showToast('Files must be 5 MB or less.', { tone: 'danger' }); continue; }
      state.files.push(f);
    }
    render();
  };
  return h('div', { class: 'ops-form' },
    h('p', { class: 'ops-text' }, 'Upload up to 5 images or PDFs, 5 MB each. Files are private.'),
    h('input', { type: 'file', multiple: true, accept: ALLOWED.join(','), onChange: onFiles }),
    h('ul', {}, ...state.files.map((f, i) => h('li', {}, `${f.name} (${Math.round(f.size / 1024)} KB)`, Button({ label: 'Remove', variant: 'ghost', size: 'sm', onClick: () => { state.files.splice(i, 1); render(); } })))),
    h('div', { class: 'ops-actions' },
      Button({ label: 'Back', variant: 'secondary', onClick: () => { state.step = 2; render(); } }),
      Button({ label: 'Next', variant: 'primary', onClick: () => { state.step = 4; render(); } })
    )
  );
}

function stepReview(seller, state, render) {
  const user = getCurrentUser();
  const submit = async () => {
    if (state.submitting) return;
    if (!user) { showToast('Sign in to submit.', { tone: 'danger' }); return; }
    const todayCount = await countReportsByReporterToday(user.id).catch(() => 0);
    if (todayCount >= 3) { showToast('You have reached the daily report limit (3).', { tone: 'danger' }); return; }
    const dup = await hasDuplicateReport(seller.id, state.transactionId).catch(() => false);
    if (dup) { showToast('A report for this transaction already exists.', { tone: 'danger' }); return; }
    state.submitting = true;
    render();
    try {
      const report = await createReport({
        sellerId: seller.id,
        reporterId: user.id,
        transactionRef: state.transactionId.trim(),
        amount: state.amount ? Number(state.amount) : null,
        happenedAt: state.happenedAt || null,
        description: state.description.trim(),
      });
      for (const file of state.files) {
        await uploadEvidence(report.id, file);
      }
      showToast('Report submitted. The seller has 72 hours to reply.', { tone: 'ok' });
      go('/account/reports');
    } catch (err) {
      showToast(err?.message || 'Could not submit report.', { tone: 'danger' });
    } finally {
      state.submitting = false;
      render();
    }
  };
  return h('div', { class: 'ops-form' },
    h('p', { class: 'ops-text' }, `Seller: @${seller.handle}`),
    h('p', { class: 'ops-text' }, `Transaction: ${state.transactionId}`),
    h('p', { class: 'ops-text' }, `Description: ${state.description}`),
    h('p', { class: 'ops-text' }, `Evidence files: ${state.files.length}`),
    h('div', { class: 'ops-actions' },
      Button({ label: 'Back', variant: 'secondary', onClick: () => { state.step = 3; render(); } }),
      Button({ label: state.submitting ? 'Submitting...' : 'Submit report', variant: 'primary', disabled: state.submitting, onClick: submit })
    )
  );
}