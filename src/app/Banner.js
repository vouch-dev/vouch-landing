// Preview banner. Shown only when VITE_ENABLE_APP=true.
// Usage: document.body.prepend(createPreviewBanner())

export function createPreviewBanner() {
  const el = document.createElement('div');
  el.className = 'preview-banner';
  el.setAttribute('role', 'status');
  el.textContent = 'Framework preview. Nothing is saved.';
  el.style.cssText =
    'position:sticky;top:0;z-index:50;background:var(--accent);color:var(--accent-on);' +
    'font-size:14px;font-weight:600;text-align:center;padding:10px 16px;';
  return el;
}
