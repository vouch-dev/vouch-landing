// Dev role switcher. Shown only when VITE_ENABLE_APP=true.
// Usage: document.body.append(createDevRoleSwitcher(onChange))

const ROLES = ['visitor', 'buyer', 'seller', 'admin'];

export function createDevRoleSwitcher(onChange) {
  const wrap = document.createElement('label');
  wrap.style.cssText =
    'position:fixed;left:16px;bottom:16px;z-index:60;display:flex;gap:8px;align-items:center;' +
    'background:var(--surface);color:var(--ink);border:1px solid var(--line);' +
    'border-radius:12px;padding:8px 12px;font-size:13px;box-shadow:var(--shadow-panel);';

  const text = document.createElement('span');
  text.textContent = 'Dev role';

  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Dev role');
  select.style.cssText = 'min-height:32px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);';
  for (const role of ROLES) {
    const opt = document.createElement('option');
    opt.value = role;
    opt.textContent = role;
    select.append(opt);
  }

  let saved = 'visitor';
  try {
    saved = localStorage.getItem('vouch-dev-role') || 'visitor';
  } catch {}
  if (!ROLES.includes(saved)) saved = 'visitor';
  select.value = saved;

  select.addEventListener('change', () => {
    try {
      localStorage.setItem('vouch-dev-role', select.value);
    } catch {}
    if (onChange) onChange(select.value);
  });

  wrap.append(text, select);
  return wrap;
}

export function getDevRole() {
  try {
    const role = localStorage.getItem('vouch-dev-role');
    return ROLES.includes(role) ? role : 'visitor';
  } catch {
    return 'visitor';
  }
}
