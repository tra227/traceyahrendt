import { readdir, readFile, mkdir, copyFile, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { galleryPage } from './gallery-page.mjs';
const root = resolve(process.env.GALLERY_SOURCE_DIR || 'assets/images/client-gallery');
const output = resolve('public/client-area');
// Remove stale galleries on rebuild, including galleries removed from the source.
await rm(output, { recursive: true, force: true });
let entries;
try { entries = await readdir(root, { withFileTypes: true }); }
catch (error) { if (error.code === 'ENOENT') process.exit(0); throw error; }
for (const entry of entries) {
  if (!entry.isDirectory() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name)) throw new Error('Gallery folders must use lowercase letters, numbers and hyphens.');
  const dir = join(root, entry.name);
  let title = entry.name.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
  // Optional override for older galleries; new galleries only need photos.
  try {
    const meta = JSON.parse(await readFile(join(dir, 'gallery.json'), 'utf8'));
    if (typeof meta.title !== 'string' || !meta.title.trim()) throw new Error('Gallery title required.');
    title = meta.title;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const files = await readdir(dir, { withFileTypes: true });
  const photos = files.filter(f => f.isFile() && /\.(jpe?g|png|webp|avif)$/i.test(f.name)).sort((a,b) => a.name.localeCompare(b.name));
  if (!photos.length) {
    console.warn(`Skipping empty gallery: ${entry.name}`);
    continue;
  }
  const dest = join(output, entry.name);
  await mkdir(dest, {recursive:true});
  for (const photo of photos) await copyFile(join(dir, photo.name), join(dest, photo.name));
  await writeFile(join(dest, 'index.html'), galleryPage(entry.name, title, photos));
}
