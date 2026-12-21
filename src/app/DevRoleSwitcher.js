// Dev role switcher. Shown only when VITE_ENABLE_APP=true.
// Switches the current dev role (visitor, buyer, seller, admin) through the auth stub.
// Usage: document.body.append(createDevRoleSwitcher())

import { h } from '../components/ui/dom.js';
import { getDevRole, setDevRole } from '../lib/auth.js';

const ROLES = ['visitor', 'buyer', 'seller', 'admin'];

export function createDevRoleSwitcher(onChange) {
  const select = h('select', {
    'aria-label': 'Dev role',
    style:
      'min-height:32px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);',
    onChange: () => {
      setDevRole(select.value);
      if (onChange) onChange(select.value);
    },
  });
  for (const role of ROLES) {
    select.append(h('option', { value: role, selected: role === getDevRole() }, role));
  }

  return h(
    'label',
    {
      style:
        'position:fixed;left:16px;bottom:16px;z-index:60;display:flex;gap:8px;align-items:center;' +
        'background:var(--surface);color:var(--ink);border:1px solid var(--line);' +
        'border-radius:12px;padding:8px 12px;font-size:13px;box-shadow:var(--shadow-panel);font-family:var(--font-sans);',
    },
    h('span', {}, 'Dev role'),
    select
  );
}

export default createDevRoleSwitcher;
