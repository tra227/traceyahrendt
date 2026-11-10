import { readdir, readFile, mkdir, copyFile, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const root = resolve(process.env.GALLERY_SOURCE_DIR || 'private-galleries');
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
  if (!photos.length) throw new Error(`No photos in gallery ${entry.name}`);
  const dest = join(output, entry.name);
  await mkdir(dest, {recursive:true});
  for (const photo of photos) await copyFile(join(dir, photo.name), join(dest, photo.name));
  const images = photos.map((p,i) => `<a href="${escape(encodeURIComponent(p.name))}"><img src="${escape(encodeURIComponent(p.name))}" alt="${escape(meta.title)} — photo ${i+1}" loading="lazy"></a>`).join('\n');
  await import('node:fs/promises').then(fs => fs.writeFile(join(dest, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>${escape(meta.title)} | Tracey Ahrendt</title><style>body{font:18px system-ui;margin:0;background:#faf8f5;color:#302c29}header,main{max-width:1200px;margin:auto;padding:24px}header{padding-top:48px}h1{font:normal 2.5rem Georgia}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:20px}img{display:block;width:100%;height:auto}a{color:inherit}</style><header><p>TRACEY AHRENDT · PHOTOGRAPHIC ARTIST</p><h1>${escape(meta.title)}</h1><p>Welcome to your private photo gallery. Select a photo to view full size.</p><p>Access expires after one hour. Close this window when finished.</p></header><main>${images}</main></html>`));
}
