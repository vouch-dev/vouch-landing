// Dev-only state switcher for the preview. Adds ?state= to the URL so every page
// can show loading, empty, error and not-allowed states. Shown only when VITE_ENABLE_APP=true.

import { h } from '../components/ui/dom.js';

const STATES = [
  { value: '', label: 'Ready' },
  { value: 'loading', label: 'Loading' },
  { value: 'empty', label: 'Empty' },
  { value: 'error', label: 'Error' },
  { value: 'not-allowed', label: 'Not allowed' },
];

/**
 * @param {{ onChange: () => void }} props
 * @returns {HTMLLabelElement & { sync: () => void }}
 */
export function createStateSwitcher({ onChange } = {}) {
  const select = h('select', {
    'aria-label': 'Preview page state',
    style:
      'min-height:44px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);',
    onChange: (event) => {
      const url = new URL(window.location.href);
      if (event.target.value) url.searchParams.set('state', event.target.value);
      else url.searchParams.delete('state');
      window.history.replaceState(null, '', url.pathname + url.search);
      if (onChange) onChange();
    },
  });
  for (const state of STATES) {
    select.append(h('option', { value: state.value }, state.label));
  }

  const el = h(
    'label',
    {
      style:
        'position:fixed;left:16px;bottom:88px;z-index:60;display:flex;gap:8px;align-items:center;' +
        'background:var(--surface);color:var(--ink);border:1px solid var(--line);' +
        'border-radius:12px;padding:8px 12px;font-size:13px;box-shadow:var(--shadow-panel);font-family:var(--font-sans);',
    },
    h('span', {}, 'Page state'),
    select
  );

  /** Keep the dropdown in step with the URL after navigation. */
  el.sync = () => {
    select.value = new URLSearchParams(window.location.search).get('state') || '';
  };
  el.sync();
  return el;
}
