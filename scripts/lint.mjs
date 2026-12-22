// Project lint checks with no dependencies.
// 1. JavaScript syntax check for every .js and .mjs file outside node_modules/dist.
// 2. package.json must be valid JSON.
// 3. No tracked .env files, except .env.example.
// 4. No secret-like VITE_ variables in tracked files (Vite inlines them into public JS).
// 5. Every HTML page has a <title> and a lang attribute.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const root = process.cwd();
const skipDirs = new Set(['node_modules', 'dist', '.git', '.freebuff']);
const errors = [];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (skipDirs.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const files = walk(root);
const rel = (f) => relative(root, f).split('\\').join('/');

// 1. JS syntax
const jsFiles = files.filter((f) => ['.js', '.mjs'].includes(extname(f)));
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Syntax error in ${rel(file)}\n${String(err.stderr || err.message).trim()}`);
  }
}

// 2. package.json
try {
  JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
} catch (err) {
  errors.push(`package.json is not valid JSON: ${err.message}`);
}

// 3. Tracked .env files
let tracked = [];
try {
  tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);
} catch {
  // Not a git checkout (for example a zip export): skip git-only checks.
}
for (const file of tracked) {
  const base = file.split('/').pop();
  if ((base === '.env' || base.startsWith('.env.')) && base !== '.env.example') {
    errors.push(`Tracked env file is not allowed: ${file}`);
  }
}

// 4. Secret-like VITE_ variables
const secretVar = /VITE_[A-Z0-9_]*(KEY|SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE)\s*=/i;
for (const file of files) {
  if (extname(file) === '.png' || extname(file) === '.jpg') continue;
  const text = readFileSync(file, 'utf8');
  if (secretVar.test(text)) {
    errors.push(`Secret-like VITE_ variable found in ${rel(file)}`);
  }
}

// 5. HTML pages
const htmlFiles = files.filter((f) => extname(f) === '.html');
for (const file of htmlFiles) {
  const text = readFileSync(file, 'utf8');
  if (!/<title>[^<]+<\/title>/i.test(text)) errors.push(`Missing <title> in ${rel(file)}`);
  if (!/<html[^>]*\blang=/i.test(text)) errors.push(`Missing lang attribute in ${rel(file)}`);
}

if (errors.length) {
  console.error('Lint failed:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `Lint passed: ${jsFiles.length} JS files checked, ${htmlFiles.length} HTML pages checked, ${files.filter((f) => !['.png', '.jpg'].includes(extname(f))).length} text files scanned.`
);
