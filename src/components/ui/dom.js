// Small DOM helper for the UI components. No dependencies.

/**
 * Create an element.
 * @param {string} tag
 * @param {Record<string, any>} [props]
 * @param {...any} children
 * @returns {HTMLElement}
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
    else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'text') el.textContent = value;
    else if (key === 'for') el.setAttribute('for', value);
    else if (key === 'aria' && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) if (v != null) el.setAttribute(`aria-${k}`, String(v));
    } else if (key in el && !key.startsWith('aria-') && !key.startsWith('data-')) {
      try {
        el[key] = value;
      } catch {
        el.setAttribute(key, value === true ? '' : value);
      }
    } else {
      el.setAttribute(key, value === true ? '' : String(value));
    }
  }
  append(el, children);
  return el;
}

/** Append children (strings, nodes, nested arrays) to a parent. */
export function append(parent, children) {
  for (const child of [children].flat(Infinity)) {
    if (child == null || child === false || child === true) continue;
    parent.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return parent;
}

/** Unique id for aria wiring (ssr-safe fallback). */
let counter = 0;
export function uid(prefix = 'ui') {
  counter += 1;
  return `${prefix}-${counter}`;
}
