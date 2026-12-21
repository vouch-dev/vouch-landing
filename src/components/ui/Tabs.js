// Tabs. Usage:
//   const tabs = Tabs({ tabs: [{ value: 'a', label: 'Overview' }], value: 'a', idBase: 'acct', panels: true, onChange })
// Renders the tab list only. With panels: true, each tab gets aria-controls="<idBase>-panel-<i>"
// so the caller can render matching panels:
//   <div role="tabpanel" id="acct-panel-0" aria-labelledby="acct-tab-0"> ... </div>
// Arrow keys move between tabs.

import { h, uid } from './dom.js';

/**
 * @typedef {Object} TabItem
 * @property {string} value
 * @property {string} label
 * @property {boolean} [disabled]
 *
 * @typedef {Object} TabsProps
 * @property {TabItem[]} tabs
 * @property {string} value
 * @property {string} [ariaLabel]
 * @property {string} [idBase]   Prefix for tab and panel ids. Defaults to a generated id.
 * @property {boolean} [panels]  Set aria-controls on each tab. Only use when panels exist.
 * @property {(value: string) => void} [onChange]
 */

/**
 * @param {TabsProps} props
 * @returns {HTMLDivElement}
 */
export function Tabs({ tabs = [], value, ariaLabel = 'Tabs', idBase, panels = false, onChange } = {}) {
  const base = idBase || uid('tabs');
  const buttons = [];
  const root = h('div', { class: 'tabs', role: 'tablist', 'aria-label': ariaLabel });

  function select(next, focus = false) {
    for (const btn of buttons) {
      const on = btn.dataset.value === next;
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
      if (on && focus) btn.focus();
    }
    if (onChange) onChange(next);
  }

  tabs.forEach((tab, idx) => {
    const enabled = tabs.filter((t) => !t.disabled);
    const btn = h(
      'button',
      {
        class: 'tabs__tab',
        type: 'button',
        role: 'tab',
        id: `${base}-tab-${idx}`,
        'aria-controls': panels ? `${base}-panel-${idx}` : null,
        'aria-selected': String(tab.value === value),
        dataset: { value: tab.value },
        tabindex: tab.value === value ? 0 : -1,
        disabled: tab.disabled,
        onClick: () => select(tab.value),
        onKeydown: (event) => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const currentIdx = enabled.findIndex((t) => t.value === tab.value);
          let nextIdx = currentIdx;
          if (event.key === 'ArrowRight') nextIdx = (currentIdx + 1) % enabled.length;
          if (event.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + enabled.length) % enabled.length;
          if (event.key === 'Home') nextIdx = 0;
          if (event.key === 'End') nextIdx = enabled.length - 1;
          select(enabled[nextIdx].value, true);
        },
      },
      tab.label
    );
    buttons.push(btn);
    root.append(btn);
  });

  return root;
}

export default Tabs;
