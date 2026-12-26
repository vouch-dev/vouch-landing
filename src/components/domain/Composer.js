// Composer. Usage:
//   const composer = Composer({ lane, sellers, user, onPost })
//   container.append(composer.el); composer.open()
// Collapsed to one line "Ask about a seller…". On focus it expands with seller autocomplete,
// type chips (Question, Experience, Warning) and an "Add proof" row. Warnings need proof.
// Posted items go to local state only. On mobile the expanded composer is a bottom sheet.

import { h, uid } from '../ui/dom.js';
import { Textarea } from '../ui/Textarea.js';
import { Input } from '../ui/Input.js';
import { Button } from '../ui/Button.js';
import { IconButton } from '../ui/IconButton.js';
import { SegmentedControl } from '../ui/SegmentedControl.js';
import { Select } from '../ui/Select.js';
const POST_CATEGORIES = ['Fashion', 'Sneakers', 'Electronics', 'Beauty', 'Home', 'Handmade', 'Gifts'];
import { newLocalId } from '../../lib/communityStore.js';
import { createPost } from '../../lib/api.js';

/**
 * @typedef {Object} ComposerProps
 * @property {'discussion'|'verified'} [lane]
 * @property {import('../../lib/types.js').Seller[]} [sellers]
 * @property {import('../../lib/types.js').User | null} [user]
 * @property {(post: import('../../lib/types.js').Post) => void} [onPost]
 */

/**
 * @param {ComposerProps} props
 * @returns {{ el: HTMLElement, open: () => void, close: () => void }}
 */
export function Composer({ lane = 'discussion', sellers = [], user = null, onPost } = {}) {
  const titleId = uid('composer-title');
  const listId = uid('seller-list');
  let open = false;
  let selectedSeller = null;
  let type = 'question';
  let proof = false;
  let activeSuggestion = -1;
  let filtered = [];

  const root = h('div', { class: 'composer' });

  /* Not signed in: disabled bar with a sign-in link. */
  if (!user) {
    root.append(
      h(
        'div',
        { class: 'composer__bar composer__bar--locked' },
        h('span', { class: 'composer__locked-text' }, 'Sign in to post'),
        h('a', { class: 'btn btn--secondary btn--sm', href: '/signin', 'data-link': '' }, 'Sign in')
      )
    );
    return { el: root, open: () => {}, close: () => {} };
  }

  /* Collapsed one-line trigger. */
  const trigger = h(
    'button',
    { class: 'composer__bar composer__trigger', type: 'button', onClick: () => openComposer() },
    h('span', { class: 'composer__avatar-dot', 'aria-hidden': 'true' }, (user.displayName || 'U').slice(0, 1)),
    h('span', { class: 'composer__placeholder' }, 'Ask about a seller…'),
    h('span', { class: 'composer__hint' }, 'Question, experience or warning')
  );

  /* Expanded panel (inline on desktop, bottom sheet on mobile). */
  const body = Textarea({
    id: uid('composer-body'),
    rows: 4,
    placeholder: 'Share a sample experience or ask a question about a seller…',
    label: 'Post body',
  });
  const sellerInput = Input({
    id: uid('composer-seller'),
    type: 'text',
    placeholder: 'Tag a seller (optional)',
    label: 'Tag a seller',
  });
  sellerInput.setAttribute('role', 'combobox');
  sellerInput.setAttribute('aria-expanded', 'false');
  sellerInput.setAttribute('aria-controls', listId);
  sellerInput.setAttribute('aria-autocomplete', 'list');
  sellerInput.setAttribute('autocomplete', 'off');

  const suggestionList = h('ul', {
    class: 'composer__suggestions',
    id: listId,
    role: 'listbox',
    'aria-label': 'Seller suggestions',
    hidden: true,
  });
  const selectedChip = h('div', { class: 'composer__selected-seller', hidden: true });

  const typeControl = h('div', { class: 'composer__types' });
  const typeSeg = SegmentedControl({
    name: 'post-type',
    ariaLabel: 'Post type',
    options: [
      { value: 'question', label: 'Question' },
      { value: 'experience', label: 'Experience' },
      { value: 'warning', label: 'Warning' },
    ],
    value: type,
    onChange: (next) => {
      type = next;
      syncValidation();
    },
  });
  typeControl.append(typeSeg);

  const categorySelect = Select({
    id: uid('composer-category'),
    label: 'Category',
    options: POST_CATEGORIES.map((c) => ({ value: c, label: c })),
    value: 'Fashion',
  });
  categorySelect.classList.add('select');
  categorySelect.setAttribute('aria-label', 'Category');

  const proofBtn = h(
    'button',
    { class: 'composer__proof-btn', type: 'button', 'aria-pressed': 'false', onClick: () => toggleProof() },
    h('span', { class: 'composer__proof-icon', 'aria-hidden': 'true' }, '＋'),
    'Add proof'
  );
  const proofNote = h('span', { class: 'composer__proof-note' }, 'Warnings need proof before posting.');

  const validationMsg = h('p', { class: 'composer__validation', role: 'status' });
  const postBtn = Button({ label: 'Post', onClick: () => submit() });
  const cancelBtn = Button({ label: 'Cancel', variant: 'secondary', onClick: () => closeComposer() });

  const sheet = h(
    'div',
    { class: 'composer__overlay', hidden: true, onClick: () => closeComposer() },
    h(
      'section',
      {
        class: 'composer__sheet',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': titleId,
        onClick: (event) => event.stopPropagation(),
      },
      h(
        'div',
        { class: 'composer__head' },
        h(
          'div',
          {},
          h('h2', { class: 'composer__title', id: titleId }, 'New post'),
          h('p', { class: 'composer__sub' }, 'Sample only. Nothing is saved.')
        ),
        IconButton({ label: 'Close composer', icon: '✕', variant: 'ghost', onClick: () => closeComposer() })
      ),
      h(
        'div',
        { class: 'composer__field' },
        h('label', { class: 'field__label', for: body.id }, 'Your post'),
        body
      ),
      h(
        'div',
        { class: 'composer__row' },
        h('div', { class: 'composer__field composer__field--grow' }, h('label', { class: 'field__label', for: sellerInput.id }, 'Seller (optional)'), sellerInput, selectedChip, suggestionList),
        h(
          'div',
          { class: 'composer__field' },
          h('label', { class: 'field__label', for: categorySelect.id }, 'Category'),
          categorySelect
        )
      ),
      h(
        'div',
        { class: 'composer__field' },
        h('span', { class: 'field__label' }, 'Type'),
        typeControl,
        h('div', { class: 'composer__proof-row' }, proofBtn, proofNote)
      ),
      validationMsg,
      h(
        'div',
        { class: 'composer__foot' },
        h('span', { class: 'composer__note' }, lane === 'verified' ? 'New posts go to the Discussion lane.' : 'Local state only. Nothing is saved.'),
        h('div', { class: 'composer__actions' }, cancelBtn, postBtn)
      )
    )
  );

  root.append(trigger, sheet);

  /* ---------- Seller autocomplete ---------- */
  function renderSuggestions() {
    const q = sellerInput.value.trim().toLowerCase().replace(/^@/, '');
    filtered = sellers.filter((s) => !q || s.handle.toLowerCase().includes(q) || s.category.toLowerCase().includes(q));
    activeSuggestion = -1;
    if (!q || !filtered.length) {
      suggestionList.hidden = true;
      suggestionList.replaceChildren();
      sellerInput.setAttribute('aria-expanded', 'false');
      return;
    }
    suggestionList.replaceChildren(
      ...filtered.map((s, idx) =>
        h(
          'li',
          {
            class: 'composer__suggestion',
            id: `${listId}-opt-${idx}`,
            role: 'option',
            'aria-selected': 'false',
            onMousedown: (event) => {
              event.preventDefault();
              selectSeller(s);
            },
          },
          h('span', { class: 'composer__suggestion-handle' }, `@${s.handle}`),
          h('span', { class: 'composer__suggestion-meta' }, `${s.category} · ${s.tier}`)
        )
      )
    );
    suggestionList.hidden = false;
    sellerInput.setAttribute('aria-expanded', 'true');
  }

  function highlightSuggestion(idx) {
    const items = [...suggestionList.querySelectorAll('.composer__suggestion')];
    items.forEach((li, i) => li.setAttribute('aria-selected', String(i === idx)));
    activeSuggestion = idx;
    if (idx >= 0 && items[idx]) {
      sellerInput.setAttribute('aria-activedescendant', items[idx].id);
      items[idx].scrollIntoView({ block: 'nearest' });
    } else {
      sellerInput.removeAttribute('aria-activedescendant');
    }
  }

  function selectSeller(seller) {
    selectedSeller = seller;
    sellerInput.value = `@${seller.handle}`;
    suggestionList.hidden = true;
    sellerInput.setAttribute('aria-expanded', 'false');
    selectedChip.hidden = false;
    selectedChip.replaceChildren(
      h('span', { class: 'composer__selected-name' }, `@${seller.handle}`),
      IconButton({ label: 'Remove seller tag', icon: '✕', variant: 'ghost', onClick: () => clearSeller() })
    );
  }

  function clearSeller() {
    selectedSeller = null;
    sellerInput.value = '';
    sellerInput.focus();
    selectedChip.hidden = true;
    selectedChip.replaceChildren();
  }

  sellerInput.addEventListener('input', () => {
    if (selectedSeller && sellerInput.value.trim() !== `@${selectedSeller.handle}`) {
      selectedSeller = null;
      selectedChip.hidden = true;
    }
    renderSuggestions();
  });
  sellerInput.addEventListener('keydown', (event) => {
    if (suggestionList.hidden) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      highlightSuggestion((activeSuggestion + 1) % filtered.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      highlightSuggestion(activeSuggestion <= 0 ? filtered.length - 1 : activeSuggestion - 1);
    } else if (event.key === 'Enter') {
      if (activeSuggestion >= 0 && filtered[activeSuggestion]) {
        event.preventDefault();
        selectSeller(filtered[activeSuggestion]);
      }
    } else if (event.key === 'Escape') {
      event.stopPropagation();
      suggestionList.hidden = true;
      sellerInput.setAttribute('aria-expanded', 'false');
      sellerInput.removeAttribute('aria-activedescendant');
    }
  });

  /* ---------- Proof + validation ---------- */
  function toggleProof() {
    proof = !proof;
    proofBtn.setAttribute('aria-pressed', String(proof));
    proofBtn.classList.toggle('is-on', proof);
    proofBtn.replaceChildren(
      h('span', { class: 'composer__proof-icon', 'aria-hidden': 'true' }, proof ? '✓' : '＋'),
      proof ? 'Proof attached (sample)' : 'Add proof'
    );
    syncValidation();
  }

  function canPost() {
    const hasBody = body.value.trim().length > 0;
    const needsProof = type === 'warning' && !proof;
    return hasBody && !needsProof;
  }

  function syncValidation() {
    const needsProof = type === 'warning' && !proof;
    proofNote.classList.toggle('is-warn', needsProof);
    proofNote.textContent = needsProof
      ? 'Warnings need proof before posting.'
      : 'Proof is optional, except for warnings.';
    validationMsg.textContent = needsProof && body.value.trim() ? 'Add a sample proof to post a warning.' : '';
    postBtn.disabled = !canPost();
  }
  body.addEventListener('input', syncValidation);

  /* ---------- Submit ---------- */
  async function submit() {
    if (!canPost()) return;
    const text = body.value.trim();
    postBtn.disabled = true;
    try {
      const created = await createPost({
        authorId: user.id,
        sellerId: selectedSeller ? selectedSeller.id : null,
        lane: 'discussion',
        category: categorySelect.value || 'Fashion',
        type,
        body: text,
      });
      const post = {
        ...created,
        author: user,
        seller: selectedSeller || null,
      };
      if (onPost) onPost(post);
      reset();
      closeComposer();
    } catch (err) {
      window.alert(err?.message || 'Could not post.');
    } finally {
      postBtn.disabled = !canPost();
    }
  }

  function reset() {
    body.value = '';
    selectedSeller = null;
    sellerInput.value = '';
    selectedChip.hidden = true;
    selectedChip.replaceChildren();
    suggestionList.hidden = true;
    type = 'question';
    for (const btn of typeSeg.querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.value === 'question'));
    }
    proof = false;
    proofBtn.setAttribute('aria-pressed', 'false');
    proofBtn.classList.remove('is-on');
    proofBtn.replaceChildren(h('span', { class: 'composer__proof-icon', 'aria-hidden': 'true' }, '＋'), 'Add proof');
    syncValidation();
  }

  /* ---------- Open / close ---------- */
  function onKeydown(event) {
    if (event.key === 'Escape') {
      if (!suggestionList.hidden) return;
      closeComposer();
    }
  }

  function openComposer() {
    if (open) return;
    open = true;
    root.classList.add('is-open');
    sheet.hidden = false;
    document.addEventListener('keydown', onKeydown);
    body.focus();
  }

  function closeComposer() {
    if (!open) return;
    open = false;
    root.classList.remove('is-open');
    sheet.hidden = true;
    document.removeEventListener('keydown', onKeydown);
    trigger.focus();
  }

  syncValidation();

  return { el: root, open: openComposer, close: closeComposer };
}

export default Composer;
