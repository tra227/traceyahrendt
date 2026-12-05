import { readdir, readFile, mkdir, copyFile, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const root = resolve(process.env.GALLERY_SOURCE_DIR || 'assets/images/client-gallery');
const output = resolve('public/client-area');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Remove stale galleries on rebuild, including galleries removed from the source.
await rm(output, { recursive: true, force: true });
let entries;
try { entries = await readdir(root, { withFileTypes: true }); }
catch (error) { if (error.code === 'ENOENT') process.exit(0); throw error; }
for (const entry of entries) {
  if (!entry.isDirectory() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name)) throw new Error('Gallery folders must use lowercase letters, numbers and hyphens.');
  const dir = join(root, entry.name);
  const meta = JSON.parse(await readFile(join(dir, 'gallery.json'), 'utf8'));
  if (typeof meta.title !== 'string' || !meta.title.trim()) throw new Error('Gallery title required.');
  const files = await readdir(dir, { withFileTypes: true });
  const photos = files.filter(f => f.isFile() && /\.(jpe?g|png|webp|avif)$/i.test(f.name)).sort((a,b) => a.name.localeCompare(b.name));
  if (!photos.length) {
    console.warn(`Skipping empty gallery: ${entry.name}`);
    continue;
  }
  const dest = join(output, entry.name);
  await mkdir(dest, {recursive:true});
  for (const photo of photos) await copyFile(join(dir, photo.name), join(dest, photo.name));
  const images = photos.map((p,i) => `<article><a href="${escape(encodeURIComponent(p.name))}" target="_blank" rel="noopener"><img src="${escape(encodeURIComponent(p.name))}" alt="${escape(meta.title)} — photo ${i+1}" loading="lazy"></a><label class="photo-choice"><input type="checkbox" data-print-photo="${escape(p.name)}"> Select for print <span>${escape(p.name)}</span></label></article>`).join('\n');
  await writeFile(join(dest, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>${escape(meta.title)} | Tracey Ahrendt</title><script src="/js/print-selections.js" defer></script><style>body{font:18px system-ui;margin:0;background:#faf8f5;color:#302c29}header,main{max-width:1200px;margin:auto;padding:24px}header{padding-top:48px}h1{font:normal 2.5rem Georgia}.photos{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:20px}img{display:block;width:100%;height:auto}a{color:inherit}.photo-choice{display:block;padding:16px 0;cursor:pointer}.photo-choice span{display:block;font-size:14px;overflow-wrap:anywhere;margin-top:8px}input[type=checkbox]{width:22px;height:22px;vertical-align:middle}article:has(input:checked){outline:3px solid #7a6148;outline-offset:4px}.request{max-width:600px;margin-top:48px}.request label{display:block;margin:20px 0 8px}.request input,.request textarea,button{box-sizing:border-box;width:100%;padding:14px;font:inherit}.request textarea{min-height:140px}button{margin:24px 0;background:#302c29;color:white;border:0;cursor:pointer}button:disabled{opacity:.5;cursor:default}</style><header><a href="/">Tracey Ahrendt · Home</a><h1>${escape(meta.title)}</h1><p>Select photos for print below. Open any photo to view full size in a new tab.</p><p>Access expires after one hour. Close this window when finished.</p></header><main><form id="print-selections" name="print-selections" method="POST" action="/print-requests/thank-you/" data-netlify="true" netlify-honeypot="bot-field"><input type="hidden" name="form-name" value="print-selections"><input type="hidden" name="gallery" value="${escape(entry.name)}"><input type="hidden" name="gallery-title" value="${escape(meta.title)}"><input type="hidden" name="selected-photos"><p hidden><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p><div class="photos">${images}</div><section class="request"><h2>Send your print selections</h2><p data-selection-status role="status" aria-live="polite">0 photos selected</p><noscript><p>Please enable JavaScript to select photos and send a print request.</p></noscript><label for="client-name">Your name</label><input id="client-name" name="name" autocomplete="name" required maxlength="200"><label for="client-email">Your email</label><input id="client-email" name="email" type="email" autocomplete="email" required maxlength="254"><label for="print-notes">Notes — sizes and quantities</label><textarea id="print-notes" name="notes" maxlength="5000" placeholder="For example: 001.jpg — two 5×7 prints; 003.jpg — one 8×10 print."></textarea><p>Tracey will follow up to confirm details and pricing. No payment is taken here.</p><button type="submit" disabled>Send print selections</button></section></form></main></html>`);
}
