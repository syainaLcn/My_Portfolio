// Uploads everything in assets/ to Supabase Storage (bucket "portfolio-assets", folder "site/").
// Needs Node 18+. Run from the Portfolio folder, after running supabase-assets.sql:
//
//   SUPABASE_EMAIL="your-admin-email" SUPABASE_PASSWORD="your-admin-password" node tools/upload-assets.mjs
//   (add --dry to only list what would be uploaded)
//
// Safe to run again: existing files are overwritten (upsert). Uses the same admin login as poems-admin.html.
// Skipped on purpose: assets/BSIT_* (the HW1-HW4 mini websites). Supabase Storage shows .html as plain text,
// so those stay local and projects.html keeps linking to them.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const URL_ = 'https://xbdjigqrhsptepibvmgq.supabase.co';
const KEY = 'sb_publishable_1F9D8VbT7O7V6TN_Hx07gw_R0IrJIrA';
const BUCKET = 'portfolio-assets', ROOT = 'assets', DRY = process.argv.includes('--dry');
const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf',
  '.java': 'text/plain; charset=utf-8', '.class': 'application/octet-stream', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.isDirectory() && e.name.startsWith('BSIT_')) { console.log('skip (stays local):', path.join(dir, e.name)); continue; }
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p); else yield p;
  }
}
async function login() {
  const { SUPABASE_EMAIL: email, SUPABASE_PASSWORD: password } = process.env;
  if (!email || !password) throw new Error('Set SUPABASE_EMAIL and SUPABASE_PASSWORD first (your admin login).');
  const r = await fetch(`${URL_}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  if (!r.ok) throw new Error('Login failed: ' + (await r.text()).slice(0, 200));
  return (await r.json()).access_token;
}

const files = [];
for await (const f of walk(ROOT)) files.push(f);
console.log(`${files.length} files found in ${ROOT}/`);
if (DRY) { files.forEach(f => console.log('  would upload', f.split(path.sep).join('/'))); process.exit(0); }

const token = await login();
let ok = 0, failed = 0, i = 0;
async function worker() {
  while (i < files.length) {
    const f = files[i++], key = 'site/' + path.relative(ROOT, f).split(path.sep).map(encodeURIComponent).join('/');
    const size = (await stat(f)).size;
    if (size > 50 * 1048576) { console.log('too big for the free plan (50 MB):', f); failed++; continue; }
    const r = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${key}`, { method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' },
      body: await readFile(f) });
    if (r.ok) { ok++; console.log('uploaded', key); } else { failed++; console.log('FAILED  ', key, r.status, (await r.text()).slice(0, 120)); }
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
console.log(`\nDone: ${ok} uploaded, ${failed} failed.`);
process.exit(failed ? 1 : 0);
