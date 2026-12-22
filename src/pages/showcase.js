// Hidden /_components showcase. Built only when VITE_ENABLE_APP=true.
// Shows every UI component in every state, in light and dark themes.

import {
  h,
  uid,
  Button,
  IconButton,
  Input,
  Select,
  Textarea,
  Checkbox,
  RadioCard,
  FormField,
  SegmentedControl,
  Tabs,
  Badge,
  TierBadge,
  StatusDot,
  Card,
  Panel,
  StatCard,
  ProgressBar,
  Table,
  Stepper,
  Timeline,
  Drawer,
  Modal,
  Toast,
  showToast,
  Skeleton,
  EmptyState,
  ComingSoon,
  Avatar,
  SearchBox,
  Pagination,
  Banner,
} from '../components/ui/index.js';

const root = document.getElementById('showcase');

/* ---------- helpers ---------- */

function block(label, ...children) {
  return h('div', { class: 'demo-block' }, h('span', { class: 'demo-label' }, label), ...children);
}

function row(...children) {
  return h('div', { class: 'demo-row' }, ...children);
}

function col(...children) {
  return h('div', { class: 'demo-col' }, ...children);
}

/** Section with a light frame and a dark frame; render() is called once per theme. */
function section(id, title, note, render) {
  const make = (theme) =>
    h(
      'div',
      { class: 'ui-root theme-frame', 'data-theme': theme },
      h('span', { class: 'theme-frame__label' }, theme === 'light' ? 'Light theme' : 'Dark theme'),
      render(theme)
    );
  return h(
    'section',
    { class: 'section', id },
    h(
      'div',
      { class: 'section__head' },
      h('h2', { class: 'section__title' }, title),
      note ? h('p', { class: 'section__note' }, note) : null
    ),
    h('div', { class: 'theme-grid' }, make('light'), make('dark'))
  );
}

/* ---------- tokens ---------- */

const COLOR_TOKENS = [
  ['--bg', 'Background'],
  ['--surface', 'Surface'],
  ['--surface-2', 'Surface 2'],
  ['--ink', 'Ink'],
  ['--ink-2', 'Ink 2'],
  ['--muted', 'Muted'],
  ['--line', 'Line'],
  ['--line-strong', 'Line strong'],
  ['--accent', 'Accent'],
  ['--accent-solid', 'Accent solid'],
  ['--accent-soft', 'Accent soft'],
  ['--ok', 'OK'],
  ['--ok-bg', 'OK background'],
  ['--danger', 'Danger'],
  ['--danger-bg', 'Danger background'],
  ['--warn', 'Warn'],
  ['--warn-bg', 'Warn background'],
  ['--info', 'Info'],
  ['--info-bg', 'Info background'],
  ['--tier-gold-bg', 'Gold background'],
  ['--tier-gold-ink', 'Gold ink'],
  ['--tier-silver-bg', 'Silver background'],
  ['--tier-silver-ink', 'Silver ink'],
  ['--tier-bronze-bg', 'Bronze background'],
  ['--tier-bronze-ink', 'Bronze ink'],
  ['--tier-verified-bg', 'Verified background'],
  ['--tier-verified-ink', 'Verified ink'],
];

function renderTokens(theme) {
  const frame = h('div', { 'data-theme': theme });

  const swatches = h(
    'div',
    { class: 'swatches' },
    ...COLOR_TOKENS.map(([token, name]) =>
      h(
        'div',
        { class: 'swatch' },
        h('div', { class: 'swatch__chip', style: { background: `var(${token})` } }),
        h('div', { class: 'swatch__meta' }, h('span', { class: 'swatch__name' }, name), h('span', { class: 'swatch__value' }, token))
      )
    )
  );

  const typeScale = [
    ['52px', '--text-3xl', 'Check the seller'],
    ['32px', '--text-2xl', 'Seller profile'],
    ['24px', '--text-xl', 'Community'],
    ['20px', '--text-lg', 'Recent deliveries'],
    ['17px', '--text-md', 'Body emphasis'],
    ['16px', '--text-base', 'Body text for reading.'],
    ['14px', '--text-sm', 'Controls and labels.'],
    ['13px', '--text-xs', 'Hints and meta text.'],
  ];
  const typeRows = typeScale.map(([size, token, sample]) =>
    h(
      'div',
      { class: 'type-row' },
      h('span', { class: 'type-row__label' }, size),
      h('p', { class: 'type-row__sample', style: { fontSize: `var(${token})`, margin: 0 } }, sample)
    )
  );

  const metrics = h(
    'div',
    { class: 'metric-row' },
    h('div', { class: 'metric-chip' }, h('span', {}, 'Spacing'), h('strong', {}, '4 · 8 · 12 · 16 · 24 · 32 · 48')),
    h('div', { class: 'metric-chip' }, h('span', {}, 'Radius control'), h('strong', {}, '14px')),
    h('div', { class: 'metric-chip' }, h('span', {}, 'Radius card / panel'), h('strong', {}, '18px / 22px')),
    h('div', { class: 'metric-chip' }, h('span', {}, 'Touch target'), h('strong', {}, '44px min')),
    h('div', { class: 'metric-chip' }, h('span', {}, 'Motion'), h('strong', {}, '200 · 250 · 350 ms')),
    h('div', { class: 'metric-chip' }, h('span', {}, 'Shadow'), h('strong', {}, 'shadow-panel')),
    h(
      'div',
      { class: 'metric-chip', style: { flexDirection: 'row', alignItems: 'center', gap: '10px' } },
      h('span', {}, 'Overlay sample'),
      h('div', { style: { width: '48px', height: '28px', borderRadius: '8px', background: 'var(--shadow-panel)' } })
    )
  );

  frame.append(
    block('Colour tokens', swatches),
    block('Type scale', col(...typeRows)),
    block('Spacing, radius, shadow, motion', metrics)
  );
  return frame;
}

/* ---------- sections ---------- */

function renderButton(theme) {
  return col(
    block(
      'Variants',
      row(
        Button({ label: 'Primary' }),
        Button({ label: 'Secondary', variant: 'secondary' }),
        Button({ label: 'Ghost', variant: 'ghost' }),
        Button({ label: 'Danger', variant: 'danger' })
      )
    ),
    block(
      'Disabled',
      row(
        Button({ label: 'Primary', disabled: true }),
        Button({ label: 'Secondary', variant: 'secondary', disabled: true }),
        Button({ label: 'Ghost', variant: 'ghost', disabled: true }),
        Button({ label: 'Danger', variant: 'danger', disabled: true })
      )
    ),
    block(
      'Loading',
      row(
        Button({ label: 'Saving', loading: true }),
        Button({ label: 'Saving', variant: 'secondary', loading: true })
      )
    ),
    block('Small and full width', row(Button({ label: 'Small', size: 'sm' }), Button({ label: 'Small secondary', variant: 'secondary', size: 'sm' }))),
    block('Full width', Button({ label: 'Full width', full: true }))
  );
}

function renderIconButton() {
  return col(
    block(
      'Variants',
      row(
        IconButton({ label: 'Menu', icon: '☰' }),
        IconButton({ label: 'Settings', icon: '⚙', variant: 'secondary' }),
        IconButton({ label: 'Delete', icon: '🗑', variant: 'danger' })
      )
    ),
    block(
      'States',
      row(
        IconButton({ label: 'Theme toggle', icon: '◐', pressed: true }),
        IconButton({ label: 'Disabled action', icon: '★', disabled: true })
      )
    )
  );
}

function renderInput(theme) {
  return col(
    block(
      'States',
      row(
        Input({ id: uid('in'), placeholder: 'you@example.com', label: 'Default input' }),
        Input({ id: uid('in'), value: 'buyer@example.test', label: 'With value' }),
        Input({ id: uid('in'), placeholder: 'Disabled', disabled: true, label: 'Disabled input' }),
        Input({ id: uid('in'), value: 'Read only', readOnly: true, label: 'Read only input' })
      )
    ),
    FormField({
      id: uid('in'),
      label: 'Email',
      hint: 'We send a sign-in link to this address.',
      children: Input({ id: uid('in'), type: 'email', placeholder: 'you@example.com', label: 'Email' }),
    }),
    FormField({
      id: uid('in'),
      label: 'Order reference',
      error: 'Enter the order reference from your receipt.',
      children: Input({ id: uid('in'), placeholder: 'V-0000', invalid: true, label: 'Order reference' }),
    })
  );
}

function renderSelect() {
  const options = [
    { value: 'fashion', label: 'Fashion' },
    { value: 'beauty', label: 'Beauty' },
    { value: 'home', label: 'Home' },
  ];
  const id1 = uid('sel');
  const id2 = uid('sel');
  return col(
    FormField({ id: id1, label: 'Category', children: Select({ id: id1, options, value: 'beauty', label: 'Category' }) }),
    FormField({
      id: id2,
      label: 'Category with error',
      error: 'Choose a category.',
      children: Select({ id: id2, options, placeholder: 'Choose one', invalid: true, label: 'Category with error' }),
    }),
    FormField({
      id: uid('sel'),
      label: 'Disabled',
      children: Select({ id: uid('sel'), options, value: 'fashion', disabled: true, label: 'Disabled category' }),
    })
  );
}

function renderTextarea() {
  const id = uid('ta');
  return col(
    FormField({
      id,
      label: 'What happened?',
      hint: 'Do not include full card numbers, UPI IDs or Aadhaar numbers.',
      children: Textarea({ id, rows: 3, placeholder: 'Sample text only. Nothing is saved.' }),
    })
  );
}

function renderCheckbox() {
  return col(
    Checkbox({ id: uid('cb'), label: 'Unchecked', description: 'No box ticked.' }),
    Checkbox({ id: uid('cb'), label: 'Checked', description: 'This one is ticked.', checked: true }),
    Checkbox({ id: uid('cb'), label: 'Disabled', disabled: true }),
    Checkbox({ id: uid('cb'), label: 'Invalid', invalid: true, description: 'This box is required.' })
  );
}

function renderRadioCard() {
  const name = uid('role');
  return col(
    RadioCard({ id: uid('rc'), name, value: 'buyer', title: 'Buyer', description: 'I want to check sellers before I pay.', checked: true }),
    RadioCard({ id: uid('rc'), name, value: 'seller', title: 'Seller', description: 'I want to build a public record.' }),
    RadioCard({ id: uid('rc'), name, value: 'other', title: 'Disabled option', description: 'Not available in this sample.', disabled: true })
  );
}

function renderFormField() {
  const a = uid('ff');
  const b = uid('ff');
  const c = uid('ff');
  return col(
    FormField({
      id: a,
      label: 'Display name',
      hint: 'Shown on your posts.',
      required: true,
      children: Input({ id: a, placeholder: 'Sample Buyer', label: 'Display name' }),
    }),
    FormField({
      id: b,
      label: 'Seller handle',
      optional: true,
      children: Input({ id: b, placeholder: '@sample-seller', label: 'Seller handle' }),
    }),
    FormField({
      id: c,
      label: 'Transaction ID',
      hint: 'Used only to match your report.',
      error: 'This field is required.',
      children: Input({ id: c, invalid: true, label: 'Transaction ID' }),
    })
  );
}

function renderSegmented() {
  const opts = [
    { value: 'discussion', label: 'Discussion' },
    { value: 'verified', label: 'Verified' },
  ];
  return col(
    block('Default', SegmentedControl({ name: uid('seg'), options: opts, value: 'discussion', ariaLabel: 'Feed lane' })),
    block('Selected', SegmentedControl({ name: uid('seg'), options: opts, value: 'verified', ariaLabel: 'Feed lane selected' })),
    block('Disabled', SegmentedControl({ name: uid('seg'), options: opts, value: 'discussion', disabled: true, ariaLabel: 'Feed lane disabled' }))
  );
}

function renderTabs() {
  const tabSet = (startValue, disabledIndex) => {
    const idBase = uid('tp');
    const mount = h('div', {});
    let pendingFocus = false;
    const draw = (value) => {
      const tabs = [
        { value: 'overview', label: 'Overview' },
        { value: 'orders', label: 'Orders' },
        { value: 'disputes', label: 'Disputes', disabled: disabledIndex === 2 },
      ];
      const list = Tabs({
        tabs,
        value,
        ariaLabel: 'Account sections',
        idBase,
        panels: true,
        onChange: (next) => {
          pendingFocus = true;
          mount.replaceChildren();
          draw(next);
        },
      });
      const panels = tabs.map((tab, idx) =>
        h(
          'div',
          {
            class: 'card',
            role: 'tabpanel',
            id: `${idBase}-panel-${idx}`,
            'aria-labelledby': `${idBase}-tab-${idx}`,
            hidden: tab.value !== value,
            style: { marginTop: '10px', fontSize: 'var(--text-sm)', color: 'var(--muted)' },
          },
          `Sample ${tab.value} panel. Nothing is saved.`
        )
      );
      mount.append(list, ...panels);
      if (pendingFocus) {
        pendingFocus = false;
        const active = list.querySelector('[aria-selected="true"]');
        if (active) active.focus();
      }
    };
    draw(startValue);
    return mount;
  };
  return col(
    block('Overview selected', tabSet('overview')),
    block('Orders selected', tabSet('orders')),
    block('With a disabled tab', tabSet('overview', 2))
  );
}

function renderBadges() {
  return col(
    block(
      'Tones',
      row(
        Badge({ label: 'Neutral', tone: 'neutral' }),
        Badge({ label: 'Accent', tone: 'accent' }),
        Badge({ label: 'Ok', tone: 'ok' }),
        Badge({ label: 'Danger', tone: 'danger' }),
        Badge({ label: 'Warn', tone: 'warn' })
      )
    ),
    block(
      'With dot',
      row(
        Badge({ label: 'Verified purchase', tone: 'ok', dot: true }),
        Badge({ label: 'Under review', tone: 'danger', dot: true })
      )
    ),
    block(
      'Tiers',
      row(
        TierBadge({ tier: 'unverified' }),
        TierBadge({ tier: 'verified' }),
        TierBadge({ tier: 'bronze' }),
        TierBadge({ tier: 'silver' }),
        TierBadge({ tier: 'gold' })
      )
    )
  );
}

function renderStatusDot() {
  return col(
    block(
      'Statuses',
      row(
        StatusDot({ status: 'ok', label: 'Active' }),
        StatusDot({ status: 'danger', label: 'Dispute open', pulse: true }),
        StatusDot({ status: 'warn', label: 'Needs a reply' }),
        StatusDot({ status: 'accent', label: 'In review' }),
        StatusDot({ status: 'muted', label: 'Unverified' })
      )
    )
  );
}

function renderCards() {
  return col(
    row(
      Card({
        title: 'Card',
        description: 'Default container with a title and description.',
        children: h('p', { style: { margin: 0, color: 'var(--muted)' } }, 'Sample content. Nothing is saved.'),
        footer: [Button({ label: 'Secondary', variant: 'secondary', size: 'sm' }), Button({ label: 'Primary', size: 'sm' })],
      }),
      Card({
        title: 'Hoverable card',
        description: 'Lifts slightly on hover.',
        hover: true,
        children: h('p', { style: { margin: 0, color: 'var(--muted)' } }, 'Sample content.'),
      })
    ),
    Panel({
      title: 'Panel',
      description: 'Larger container, radius 22.',
      action: Badge({ label: 'Sample', tone: 'neutral' }),
      children: h('p', { style: { margin: 0, color: 'var(--muted)' } }, 'Sample content. Nothing is saved.'),
    })
  );
}

function renderStatCards() {
  return row(
    StatCard({ label: 'Deliveries', value: '214', hint: 'Confirmed' }),
    StatCard({ label: 'Independent', value: '86%', hint: 'Buyers' }),
    StatCard({ label: 'Dispute rate', value: '1.4%', hint: 'Last 90 days' }),
    StatCard({ label: 'Open disputes', value: '1', hint: 'Needs a reply', tone: 'danger' }),
    StatCard({ label: 'Tier', value: 'Gold', hint: 'Next review in 12 days', tone: 'ok' })
  );
}

function renderProgress() {
  return col(
    ProgressBar({ value: 0, label: 'Empty', showValue: true }),
    ProgressBar({ value: 45, label: 'Progress to Silver', showValue: true }),
    ProgressBar({ value: 100, label: 'Complete', showValue: true, tone: 'ok' }),
    ProgressBar({ value: 72, label: 'Gold progress', showValue: true, tone: 'gold' })
  );
}

function renderTable() {
  const columns = [
    { key: 'ref', label: 'Order' },
    { key: 'buyer', label: 'Buyer' },
    { key: 'amount', label: 'Amount', align: 'right' },
    { key: 'status', label: 'Status', render: (r) => StatusDot({ status: r.status, label: r.statusLabel }) },
  ];
  const rows = [
    { ref: 'V-1001', buyer: 'S*** B***', amount: '₹2,400', status: 'ok', statusLabel: 'Delivered' },
    { ref: 'V-1002', buyer: 'A*** K***', amount: '₹1,150', status: 'accent', statusLabel: 'In transit' },
    { ref: 'V-1003', buyer: 'M*** R***', amount: '₹4,200', status: 'danger', statusLabel: 'Dispute open' },
  ];
  return col(
    block('Rows', Table({ columns, rows, caption: 'Sample orders' })),
    block('Dense', Table({ columns, rows: rows.slice(0, 2), dense: true, caption: 'Sample orders (dense)' })),
    block('Empty', Table({ columns, rows: [], emptyText: 'No orders yet.' }))
  );
}

function renderStepper() {
  const steps = [{ label: 'Payment' }, { label: 'What happened' }, { label: 'Evidence' }, { label: 'Review' }];
  return col(
    block('Step 1 of 4', Stepper({ steps, current: 0 })),
    block('Step 3 of 4', Stepper({ steps, current: 2 })),
    block('All done', Stepper({ steps, current: 4 }))
  );
}

function renderTimeline() {
  return Timeline({
    items: [
      { title: 'Report filed', meta: '12 Dec', description: 'The buyer shared a sample transaction ID.', state: 'done' },
      { title: 'Notice sent to seller', meta: '12 Dec', description: 'The seller has 72 hours to reply.', state: 'done' },
      { title: 'Awaiting seller reply', meta: 'Due in 41h', description: 'Nothing is public while a case is open.', state: 'current' },
      { title: 'Review', meta: 'Pending', state: 'todo' },
      { title: 'Outcome', meta: 'Pending', state: 'todo' },
    ],
  });
}

function renderDrawer(theme) {
  const id = uid('dr-order');
  const drawer = Drawer({
    title: 'Add order',
    description: 'UI only. Nothing is saved.',
    content: [
      FormField({ id, label: 'Order reference', children: Input({ id, placeholder: 'V-0000', label: 'Order reference' }) }),
      FormField({ id: uid('dr'), label: 'Courier', children: Select({ id: uid('dr'), options: [{ value: 'sample', label: 'Sample courier' }], placeholder: 'Choose one', label: 'Courier' }) }),
      FormField({ id: uid('dr'), label: 'Buyer contact (masked)', hint: 'Use a masked value like +91 ***** 12345.', children: Input({ id: uid('dr'), placeholder: '+91 ***** 12345', label: 'Buyer contact' }) }),
    ],
    footer: [
      Button({ label: 'Cancel', variant: 'secondary', onClick: () => drawer.close() }),
      Button({ label: 'Save (sample)', onClick: () => drawer.close() }),
    ],
  });
  return h(
    'div',
    {},
    row(Button({ label: 'Open drawer', variant: 'secondary', onClick: () => drawer.open() })),
    drawer.el,
    h('p', { style: { margin: '10px 0 0', fontSize: 'var(--text-xs)', color: 'var(--muted)' } }, `Theme: ${theme}. Esc or the backdrop closes it.`)
  );
}

function renderModal(theme) {
  const modal = Modal({
    title: 'Coming soon',
    description: 'Submitting a report is not live yet. Nothing is saved.',
    content: h('p', { style: { margin: 0, color: 'var(--muted)' } }, 'This dialog shows the standard actions.'),
    actions: [
      Button({ label: 'Close', variant: 'secondary', onClick: () => modal.close() }),
      Button({ label: 'Understood', onClick: () => modal.close() }),
    ],
  });
  return h(
    'div',
    {},
    row(
      Button({
        label: 'Open modal',
        variant: 'secondary',
        onClick: () => {
          modal.el.setAttribute('data-theme', theme);
          modal.open();
        },
      })
    ),
    h('p', { style: { margin: '10px 0 0', fontSize: 'var(--text-xs)', color: 'var(--muted)' } }, 'Uses a native dialog. Esc closes it.')
  );
}

function renderToasts() {
  const stack = h('div', { class: 'demo-col' });
  const tones = [
    ['neutral', 'Neutral message'],
    ['ok', 'Saved (sample only)'],
    ['danger', 'That did not work. Try again.'],
  ];
  for (const [tone, message] of tones) {
    const toast = Toast({ message, tone });
    toast.el.style.boxShadow = 'none';
    stack.append(toast.el);
  }
  return col(
    block('Tones', stack),
    block(
      'Live toast',
      row(Button({ label: 'Show toast', variant: 'secondary', onClick: () => showToast('Sample toast. Nothing is saved.', { tone: 'ok' }) }))
    )
  );
}

function renderSkeleton() {
  return col(
    block('Text lines', Skeleton({ lines: 3 })),
    block('Single bar', Skeleton({ width: 180, height: 20 })),
    block('Circle avatar', Skeleton({ height: 40, circle: true }))
  );
}

function renderEmpty() {
  return col(
    EmptyState({
      title: 'No record yet',
      description: 'No seller matches this handle. Check the spelling, or ask in the community.',
      actionLabel: 'Try a sample',
    }),
    EmptyState({ title: 'No orders yet', description: 'Orders you add will show up here.' })
  );
}

function renderComingSoon() {
  return ComingSoon({ title: 'Reports are not live yet', description: 'This is the real layout with sample data. Actions stay off until the feature flag is on.' });
}

function renderAvatars() {
  return row(
    Avatar({ name: 'Sample Buyer', size: 'sm' }),
    Avatar({ name: 'Sample Seller', size: 'md' }),
    Avatar({ name: 'Asha Sample', size: 'lg' }),
    Avatar({ name: 'Rohan Example', size: 'md' }),
    Avatar({ name: '', size: 'md' })
  );
}

function renderSearchBox() {
  const id = uid('search');
  return col(
    block('Default', SearchBox({ id, label: 'Check a seller', placeholder: '@handle' })),
    block('With value', SearchBox({ id: uid('search'), label: 'Check a seller with value', placeholder: '@handle', value: '@sample-seller', buttonLabel: 'Check' }))
  );
}

function renderPagination() {
  const mount = h('div', { class: 'demo-col' });
  function draw(page, pages) {
    mount.append(
      block(
        `Page ${page} of ${pages}`,
        Pagination({
          page,
          pages,
          onChange: (next) => {
            if (next < 1 || next > pages) return;
            mount.replaceChildren();
            draw(page, 1);
            draw(next, pages);
            draw(pages, pages);
          },
        })
      )
    );
  }
  mount.append(
    block('First page', Pagination({ page: 1, pages: 1 })),
    block('Middle page', Pagination({ page: 4, pages: 12 })),
    block('Last page', Pagination({ page: 12, pages: 12 }))
  );
  return mount;
}

function renderBanner() {
  return col(
    Banner({ message: 'Neutral notice with sample text.', tone: 'info' }),
    Banner({ message: 'All checks passed.', tone: 'ok' }),
    Banner({ message: '1 dispute needs a reply, due in 41h.', tone: 'warn', actionLabel: 'Reply' }),
    Banner({ message: 'Something went wrong. Try again.', tone: 'danger', dismissible: true })
  );
}

/* ---------- page ---------- */

const SECTIONS = [
  ['tokens', 'Tokens', 'Colours, type scale, spacing, radius, shadow and motion.', renderTokens, true],
  ['button', 'Button', 'Primary, secondary, ghost and danger. Default, disabled and loading.', renderButton],
  ['icon-button', 'IconButton', 'Always has an accessible label.', renderIconButton],
  ['input', 'Input', 'Default, value, disabled, read only and invalid with FormField.', renderInput],
  ['select', 'Select', 'Default, invalid and disabled.', renderSelect],
  ['textarea', 'Textarea', 'With label, hint and safe placeholder text.', renderTextarea],
  ['checkbox', 'Checkbox', 'Unchecked, checked, disabled and invalid.', renderCheckbox],
  ['radio-card', 'RadioCard', 'One checked, one unchecked and one disabled.', renderRadioCard],
  ['form-field', 'FormField', 'Label, hint, required, optional and error wiring.', renderFormField],
  ['segmented', 'SegmentedControl', 'Sliding pill. Arrow keys move between options.', renderSegmented],
  ['tabs', 'Tabs', 'Selected and disabled tabs. Arrow keys move between tabs.', renderTabs],
  ['badges', 'Badge and TierBadge', 'All tones and all five trust tiers.', renderBadges],
  ['status-dot', 'StatusDot', 'All statuses, plus the pulse state.', renderStatusDot],
  ['card', 'Card and Panel', 'Default card, hoverable card and panel.', renderCards],
  ['stat-card', 'StatCard', 'Neutral, ok and danger tones.', renderStatCards],
  ['progress', 'ProgressBar', 'Empty, partial, complete and gold tone.', renderProgress],
  ['table', 'Table', 'Rows, dense and empty states.', renderTable],
  ['stepper', 'Stepper', 'Current, done and complete.', renderStepper],
  ['timeline', 'Timeline', 'Done, current, todo and danger states.', renderTimeline],
  ['drawer', 'Drawer', 'Side panel with focus return and Esc to close.', renderDrawer],
  ['modal', 'Modal', 'Native dialog with Esc to close.', renderModal],
  ['toast', 'Toast', 'Tones and a live toast trigger.', renderToasts],
  ['skeleton', 'Skeleton', 'Loading states for text and media.', renderSkeleton],
  ['empty-state', 'EmptyState', 'With and without an action.', renderEmpty],
  ['coming-soon', 'ComingSoon', 'Used when a feature flag is off.', renderComingSoon],
  ['avatar', 'Avatar', 'Initials with a fixed pastel colour per name. Sizes sm, md, lg.', renderAvatars],
  ['search-box', 'SearchBox', 'Default and with a value.', renderSearchBox],
  ['pagination', 'Pagination', 'Single page, many pages and last page.', renderPagination],
  ['banner', 'Banner', 'All tones, an action and a dismissible banner.', renderBanner],
];

const toc = h(
  'nav',
  { class: 'toc', 'aria-label': 'Components' },
  ...SECTIONS.map(([id, title]) => h('a', { href: `#${id}` }, title))
);

root.append(toc);
for (const [id, title, note, render, themePanels] of SECTIONS) {
  if (themePanels) {
    // Tokens: each frame renders its own theme swatches inside the scoped frame.
    const make = (theme) =>
      h('div', { class: 'ui-root theme-frame', 'data-theme': theme },
        h('span', { class: 'theme-frame__label' }, theme === 'light' ? 'Light theme' : 'Dark theme'),
        renderTokens(theme));
    root.append(
      h('section', { class: 'section', id },
        h('div', { class: 'section__head' }, h('h2', { class: 'section__title' }, title), h('p', { class: 'section__note' }, note)),
        h('div', { class: 'theme-grid' }, make('light'), make('dark')))
    );
  } else {
    root.append(section(id, title, note, render));
  }
}
