import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const builder = fileURLToPath(new URL('../scripts/build-galleries.mjs', import.meta.url));
test('gallery build keeps originals under protected path and removes stale files', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'gallery-build-'));
  try {
    const source = join(cwd,'assets/images/client-gallery','family');
    await mkdir(source,{recursive:true});
    await writeFile(join(source,'gallery.json'),JSON.stringify({title:'Family <test>'}));
    await writeFile(join(source,'photo.jpg'),'dummy-image');
    const empty = join(cwd,'assets/images/client-gallery/vento');
    await mkdir(empty,{recursive:true});
    await writeFile(join(empty,'gallery.json'),JSON.stringify({title:'Vento'}));
    execFileSync(process.execPath,[builder],{cwd});
    const page = await readFile(join(cwd,'public/client-area/family/index.html'),'utf8');
    assert.match(page,/Family &lt;test&gt;/);
    await assert.rejects(access(join(cwd,'public/client-area/vento')));
    assert.match(page,/noindex,nofollow,noarchive/);
    assert.match(page,/data-print-photo="photo.jpg"/);
    assert.match(page,/name="gallery" value="family"/);
    assert.match(page,/name="gallery-title" value="Family &lt;test&gt;"/);
    assert.match(page,/action="\/print-requests\/thank-you\/"/);
    assert.match(page,/src="\/js\/print-selections.js"/);
    assert.match(page,/name="notes"/);
    assert.equal(await readFile(join(cwd,'public/client-area/family/photo.jpg'),'utf8'),'dummy-image');
    await assert.rejects(access(join(cwd,'public/client-area/family/gallery.json')));
    await rm(join(cwd,'assets/images/client-gallery'),{recursive:true});
    execFileSync(process.execPath,[builder],{cwd});
    await assert.rejects(access(join(cwd,'public/client-area')));
  } finally { await rm(cwd,{recursive:true,force:true}); }
});
