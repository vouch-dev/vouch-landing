// OrderDrawer. Usage:
//   const drawer = OrderDrawer({ sellerId: 's-loomandlane', onAdd: (order) => {...} })
//   document.body.append(drawer.el); drawer.open()
// Side panel form to add a sample order. Validates fields and calls onAdd with a
// masked order. Nothing is sent to a server.

import { h, uid } from '../ui/dom.js';
import { Drawer } from '../ui/Drawer.js';
import { Input } from '../ui/Input.js';
import { Select } from '../ui/Select.js';
import { Button } from '../ui/Button.js';
import { maskPhone, formatRs } from '../../lib/format.js';
import { newOpsId } from '../../lib/opsStore.js';
import { createConfirmation } from '../../lib/api.js';

/** Mask a buyer contact for table display. */
export function maskContact(value) {
  const s = String(value || '').trim();
  if (!s) return 'S*** B***';
  if (s.includes('@')) {
    const [name, domain] = s.split('@');
    return `${(name[0] || 's').toLowerCase()}***@${domain}`;
  }
  if (/^[+\d\s-]+$/.test(s)) return maskPhone(s);
  const parts = s.split(/\s+/);
  return `${(parts[0][0] || 'S').toUpperCase()}*** ${(parts[1] ? parts[1][0] : 'B').toUpperCase()}***`;
}

function makeField(id, label, control, hint) {
  const errorId = `${id}-error`;
  const err = h('p', { class: 'field__error', id: errorId, role: 'alert', hidden: true });
  const wrap = h(
    'div',
    { class: 'field' },
    h('div', { class: 'field__top' }, h('label', { class: 'field__label', for: id }, label)),
    control,
    hint ? h('p', { class: 'field__hint' }, hint) : null,
    err
  );
  return {
    wrap,
    control,
    setError(message) {
      err.hidden = !message;
      err.textContent = message || '';
      control.classList.toggle('is-invalid', Boolean(message));
      if (message) {
        control.setAttribute('aria-invalid', 'true');
        control.setAttribute('aria-describedby', errorId);
      } else {
        control.removeAttribute('aria-invalid');
        control.removeAttribute('aria-describedby');
      }
    },
  };
}

/**
 * @param {{ sellerId: string, onAdd: (order: any) => void }} props
 */
export function OrderDrawer({ sellerId, onAdd }) {
  const ids = {
    ref: uid('order-ref'),
    tracking: uid('order-tracking'),
    courier: uid('order-courier'),
    amount: uid('order-amount'),
    contact: uid('order-contact'),
  };
  const refInput = Input({ id: ids.ref, placeholder: 'For example V-1012', label: 'Order ref' });
  const trackingInput = Input({ id: ids.tracking, placeholder: 'SAMPLE-TRK-1012', label: 'Tracking number' });
  const courierSelect = Select({
    id: ids.courier,
    label: 'Courier',
    options: [
      { value: 'Sample Express', label: 'Sample Express' },
      { value: 'Sample Post', label: 'Sample Post' },
      { value: 'Sample Courier', label: 'Sample Courier' },
    ],
    value: 'Sample Express',
  });
  const amountInput = Input({ id: ids.amount, type: 'number', placeholder: '1200', label: 'Amount in rupees' });
  amountInput.setAttribute('min', '1');
  amountInput.setAttribute('inputmode', 'numeric');
  const contactInput = Input({ id: ids.contact, placeholder: 'Sample buyer phone or email', label: 'Buyer contact' });

  const f = {
    ref: makeField(ids.ref, 'Order ref', refInput, 'Your own order reference. Sample format: V-1012.'),
    tracking: makeField(ids.tracking, 'Tracking number', trackingInput, 'Sample tracking refs only.'),
    courier: makeField(ids.courier, 'Courier', courierSelect),
    amount: makeField(ids.amount, 'Amount (Rs)', amountInput, 'Rupees, whole numbers.'),
    contact: makeField(ids.contact, 'Buyer contact', contactInput, 'Phone or email. Masked in the table. Use sample details only.'),
  };

  function validate() {
    let ok = true;
    const ref = refInput.value.trim();
    if (!ref) {
      f.ref.setError('Enter an order ref.');
      ok = false;
    } else if (!/^[A-Za-z0-9-]{3,20}$/.test(ref)) {
      f.ref.setError('Use 3 to 20 letters, numbers or dashes.');
      ok = false;
    } else f.ref.setError('');
    if (!trackingInput.value.trim()) {
      f.tracking.setError('Enter a sample tracking number.');
      ok = false;
    } else f.tracking.setError('');
    const amount = Number(amountInput.value);
    if (!amountInput.value || Number.isNaN(amount) || amount <= 0) {
      f.amount.setError('Enter an amount above zero.');
      ok = false;
    } else f.amount.setError('');
    const contact = contactInput.value.trim();
    if (contact.length < 4) {
      f.contact.setError('Enter a sample phone number or email.');
      ok = false;
    } else f.contact.setError('');
    return ok;
  }

  async function submit() {
    if (!validate()) return;
    const order = {
      id: newOpsId('o-local'),
      sellerId,
      orderRef: refInput.value.trim().toUpperCase(),
      trackingRef: trackingInput.value.trim().toUpperCase(),
      courier: courierSelect.value,
      amount: Number(amountInput.value),
      buyerMasked: maskContact(contactInput.value),
      status: 'in_transit',
      createdAt: new Date().toISOString(),
      local: true,
    };
    onAdd(order);
    try {
      const confirmation = await createConfirmation({
        sellerId,
        orderRef: order.orderRef,
        amount: order.amount,
        courier: order.courier,
        buyerContact: contactInput.value.trim(),
        trackingRef: order.trackingRef,
      });
      const link = `${window.location.origin}/confirm/${confirmation.token}`;
      window.alert(`Confirmation link (single use):\n${link}\n\nShare it with the buyer. It expires in 7 days.`);
    } catch (err) {
      window.alert(err?.message || 'Order saved locally; confirmation link could not be created.');
    }
    reset();
    drawer.close();
  }

  function reset() {
    refInput.value = '';
    trackingInput.value = '';
    courierSelect.value = 'Sample Express';
    amountInput.value = '';
    contactInput.value = '';
    Object.values(f).forEach((field) => field.setError(''));
  }

  let drawer;
  drawer = Drawer({
    title: 'Add order',
    description: 'Add a sample order so the buyer can confirm delivery. Nothing is saved.',
    content: [
      h(
        'p',
        { class: 'drawer-note' },
        'Only add orders you really sent. A confirmed delivery builds the seller record. Sample preview: the order stays in local state.'
      ),
      f.ref.wrap,
      f.tracking.wrap,
      f.courier.wrap,
      f.amount.wrap,
      f.contact.wrap,
    ],
    footer: [
      Button({ label: 'Cancel', variant: 'secondary', onClick: () => drawer.close() }),
      Button({ label: 'Add order', onClick: () => submit() }),
    ],
  });
  drawer.el.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      submit();
    }
  });

  return {
    el: drawer.el,
    open: () => drawer.open(),
    close: () => drawer.close(),
  };
}

export default OrderDrawer;
