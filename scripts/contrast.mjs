// WCAG contrast check for the design tokens in src/styles/tokens.css.
// Fails if a text pair is under 4.5:1, or a UI/focus pair is under 3:1.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');

function blockTokens(selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`${esc}\\s*\\{([^}]*)\\}`, 'm');
  const m = css.match(re);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split(';')) {
    const mm = line.match(/--([\w-]+)\s*:\s*(#[0-9a-fA-F]{6})/);
    if (mm) out[mm[1]] = mm[2];
  }
  return out;
}

const themes = {
  light: { ...blockTokens(':root'), ...blockTokens('[data-theme="light"]') },
  dark: { ...blockTokens('[data-theme="dark"]') },
};
// Merge shared non-block values not needed for colours; fill holes from the other theme if missing.
for (const theme of ['light', 'dark']) {
  themes[theme] = Object.fromEntries(
    Object.entries(themes[theme]).filter(([, v]) => /^#[0-9a-fA-F]{6}$/.test(v))
  );
}

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function ratio(a, b) {
  const la = lum(a);
  const lb = lum(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

// [foreground, background, minimum, label]
const PAIRS = [
  ['ink', 'bg', 4.5, 'body text on page'],
  ['ink', 'surface', 4.5, 'body text on surface'],
  ['ink', 'surface-2', 4.5, 'body text on surface-2'],
  ['ink-2', 'bg', 4.5, 'secondary text on page'],
  ['ink-2', 'surface', 4.5, 'secondary text on surface'],
  ['muted', 'bg', 4.5, 'muted text on page'],
  ['muted', 'surface', 4.5, 'muted text on surface'],
  ['muted', 'surface-2', 4.5, 'muted text on surface-2'],
  ['accent', 'bg', 4.5, 'accent text on page'],
  ['accent', 'surface', 4.5, 'accent text on surface'],
  ['accent', 'accent-soft', 4.5, 'accent badge text'],
  ['accent-on', 'accent-solid', 4.5, 'primary button text'],
  ['danger-on', 'danger-solid', 4.5, 'danger button text'],
  ['ok', 'surface', 4.5, 'ok text on surface'],
  ['ok', 'ok-bg', 4.5, 'ok banner text'],
  ['danger', 'surface', 4.5, 'danger text on surface'],
  ['danger', 'danger-bg', 4.5, 'danger banner text'],
  ['warn', 'surface', 4.5, 'warn text on surface'],
  ['warn', 'warn-bg', 4.5, 'warn banner text'],
  ['info', 'info-bg', 4.5, 'info banner text'],
  ['tier-gold-ink', 'tier-gold-bg', 4.5, 'gold tier chip'],
  ['tier-silver-ink', 'tier-silver-bg', 4.5, 'silver tier chip'],
  ['tier-bronze-ink', 'tier-bronze-bg', 4.5, 'bronze tier chip'],
  ['tier-verified-ink', 'tier-verified-bg', 4.5, 'verified tier chip'],
  ['tier-unverified-ink', 'tier-unverified-bg', 4.5, 'unverified tier chip'],
  ['focus', 'bg', 3, 'focus ring on page'],
  ['focus', 'surface', 3, 'focus ring on surface'],
];

// Extra solid tokens that are the same in both themes.
const SHARED = { 'danger-solid': '#B42318', 'danger-on': '#FFFFFF' };

let failed = 0;
for (const [name, tokens] of Object.entries(themes)) {
  for (const [fgKey, bgKey, min, label] of PAIRS) {
    const fg = tokens[fgKey] || SHARED[fgKey];
    const bg = tokens[bgKey] || SHARED[bgKey];
    if (!fg || !bg) {
      console.error(`Missing token for ${name}: ${fgKey} or ${bgKey} (${label})`);
      failed += 1;
      continue;
    }
    const r = ratio(fg, bg);
    const ok = r >= min;
    if (!ok) failed += 1;
    console.log(
      `${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(5)} ${label.padEnd(26)} ${fg} on ${bg}  ${r.toFixed(2)}:1 (min ${min})`
    );
  }
}

if (failed) {
  console.error(`\nContrast check failed: ${failed} pair(s) under the minimum.`);
  process.exit(1);
}
console.log('\nContrast check passed for light and dark themes.');
