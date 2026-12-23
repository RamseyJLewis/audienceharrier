// Deliberate allowlist: package the synthetic preview, never legacy source.
import { mkdir, lstat, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const previewFiles = [["demo/index.html","index.html"],["demo/styles.css","styles.css"],["demo/app.mjs","app.mjs"],["demo/core.mjs","core.mjs"],["demo/mapping-review.mjs","mapping-review.mjs"],["demo/audience-analysis.mjs","audience-analysis.mjs"],["demo/capabilities.mjs","capabilities.mjs"],["demo/drafts.mjs","drafts.mjs"],["demo/worksheet.mjs","worksheet.mjs"],["demo/parameter-names.mjs","parameter-names.mjs"],["demo/site-terms.mjs","site-terms.mjs"],["demo/work-history.mjs","work-history.mjs"],["demo/harrier-mark.png","harrier-mark.png"],["demo/product-mark.png","product-mark.png"]];
export async function buildPreview(output = join(root, 'dist-preview')) {
  const entries = [];
  for (const [source, name] of previewFiles) {
    const path = join(root, source);
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Unsafe preview source: ' + source);
    const bytes = await readFile(path);
    entries.push({ name, bytes, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  // Refuse existing directories (including symlinks); no recursive deletion.
  await mkdir(output);
  for (const { name, bytes } of entries) {
    await writeFile(join(output, name), bytes, { flag: 'wx' });
  }
  await writeFile(join(output, 'preview-manifest.json'), JSON.stringify({
    product: 'SignalHarrier', kind: 'synthetic-preview', productionReady: false,
    files: entries.map(({ name, sha256, bytes }) => ({ name, sha256, size: bytes.length }))
  }, null, 2) + '\n', { flag: 'wx' });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildPreview();
  console.log('Synthetic preview built; not a release artifact.');
}
