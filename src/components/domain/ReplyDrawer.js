// ReplyDrawer. Usage:
//   const drawer = ReplyDrawer({ onSubmit: (text, report) => {...} })
//   document.body.append(drawer.el); drawer.openFor(report)
// Side panel for a seller to reply to a dispute report. Text only, sample data.

import { h, uid } from '../ui/dom.js';
import { Drawer } from '../ui/Drawer.js';
import { Textarea } from '../ui/Textarea.js';
import { Button } from '../ui/Button.js';
import { formatRs, formatDateTime } from '../../lib/format.js';

/**
 * @param {{ onSubmit: (text: string, report: any) => void }} props
 */
export function ReplyDrawer({ onSubmit }) {
  let current = null;
  const textId = uid('reply-text');
  const errorId = uid('reply-error');
  const meta = h('div', { class: 'reply-context' });
  const textarea = Textarea({
    id: textId,
    rows: 5,
    placeholder: 'Explain what happened and what you did to fix it.',
    label: 'Your reply',
  });
  const counter = h('p', { class: 'field__hint reply-counter' }, '0 / 600 characters');
  const error = h('p', { class: 'field__error', id: errorId, role: 'alert', hidden: true });
  const submitBtn = Button({ label: 'Send reply', disabled: true });

  function sync() {
    const n = textarea.value.trim().length;
    counter.textContent = `${n} / 600 characters`;
  }
  textarea.setAttribute('maxlength', '600');
  textarea.addEventListener('input', () => {
    sync();
    submitBtn.disabled = textarea.value.trim().length === 0;
    error.hidden = true;
    textarea.classList.remove('is-invalid');
  });

  function submit() {
    const text = textarea.value.trim();
    if (!text) {
      error.hidden = false;
      error.textContent = 'Write a short reply before sending.';
      textarea.classList.add('is-invalid');
      textarea.focus();
      return;
    }
    if (current && onSubmit) onSubmit(text, current);
    textarea.value = '';
    sync();
    submitBtn.disabled = true;
    drawer.close();
  }

  let drawer;
  drawer = Drawer({
    title: 'Reply to the report',
    description: 'Your reply is shown to the buyer and to staff. Keep to the facts.',
    content: [
      meta,
      h(
        'div',
        { class: 'field' },
        h('div', { class: 'field__top' }, h('label', { class: 'field__label', for: textId }, 'Your reply')),
        textarea,
        counter,
        error
      ),
      h('p', { class: 'drawer-note' }, 'Do not add phone numbers, UPI IDs or full ID numbers. Sample only: the reply stays in local state.'),
    ],
    footer: [
      Button({ label: 'Cancel', variant: 'secondary', onClick: () => drawer.close() }),
      submitBtn,
    ],
  });
  submitBtn.addEventListener('click', submit);

  function openFor(report) {
    current = report;
    meta.replaceChildren(
      h('strong', { class: 'reply-context__title' }, `Report ${report.id} · Order ${report.orderRef}`),
      h('span', { class: 'reply-context__meta' }, `${report.category} · ${formatRs(report.amount)} · filed ${formatDateTime(report.createdAt)}`)
    );
    textarea.value = '';
    sync();
    submitBtn.disabled = true;
    error.hidden = true;
    drawer.open();
  }

  return { el: drawer.el, openFor };
}

export default ReplyDrawer;
