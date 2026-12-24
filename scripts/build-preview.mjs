// Deliberate allowlist: package the synthetic preview, never legacy source.
import { mkdir, lstat, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMarkdown } from '../demo/markdown.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const previewFiles = [["demo/index.html","index.html"],["demo/styles.css","styles.css"],["demo/app.mjs","app.mjs"],["demo/core.mjs","core.mjs"],["demo/mapping-review.mjs","mapping-review.mjs"],["demo/audience-analysis.mjs","audience-analysis.mjs"],["demo/capabilities.mjs","capabilities.mjs"],["demo/drafts.mjs","drafts.mjs"],["demo/worksheet.mjs","worksheet.mjs"],["demo/parameter-names.mjs","parameter-names.mjs"],["demo/site-terms.mjs","site-terms.mjs"],["demo/work-history.mjs","work-history.mjs"],["demo/markdown.mjs","markdown.mjs"],["demo/harrier-mark.png","harrier-mark.png"],["demo/product-mark.png","product-mark.png"]];
// The guide testers read is the reviewed Markdown file, so the two cannot drift apart.
export async function buildGuide() {
  const { title, html } = renderMarkdown(await readFile(join(root, 'docs/USER-GUIDE.md'), 'utf8'));
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'"><title>${title} | Harrier CX</title><link rel="icon" type="image/png" href="./product-mark.png"><link rel="stylesheet" href="./styles.css"></head>
<body><header><div class="bar"><div class="brand"><img class="hx-brand-mark" src="./harrier-mark.png" width="34" height="34" alt="">HARRIER CX</div><span>SignalHarrier · Development preview</span></div></header><main class="guide">
${html}
<p><a href="./index.html">Open SignalHarrier</a></p>
</main><footer>Harrier CX — Independent tools for digital experience teams.</footer></body></html>
`;
}
export async function buildPreview(output = join(root, 'dist-preview')) {
  const entries = [];
  for (const [source, name] of previewFiles) {
    const path = join(root, source);
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Unsafe preview source: ' + source);
    const bytes = await readFile(path);
    entries.push({ name, bytes, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  const guide = Buffer.from(await buildGuide());
  entries.push({ name: 'guide.html', bytes: guide, sha256: createHash('sha256').update(guide).digest('hex') });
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
