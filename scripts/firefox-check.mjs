// The main journey in Firefox, using standard WebDriver commands only.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { withBrowser } from './webdriver.mjs';

const TAB = '\uE004', ENTER = '\uE007';
await withBrowser('firefox', {}, async ({ url, downloads, command, at, run, click, choose, text, count, active, press, send, until, download, version }) => {
  await command('POST', at('/url'), { url });
  // Keyboard only: move through the first controls, then validate.
  await run('document.querySelector("#example").focus()');
  await press(TAB); assert.equal(await active(), 'loadExample');
  await choose('signal-2', 'visitorType'); await choose('value-2', 'returning');
  await run('document.querySelector("#preview").focus()'); await press(ENTER);
  assert.match(await text('#eligibility'), /returningDesktop: match/); assert.match(await text('#eligibility'), /incomplete: unknown/);
  await choose('visitor-visitorType', 'new'); assert.match(await text('#visitorResult'), /^No match\./);

  const saved = await download('#export', 'signalharrier-draft.json');
  assert.equal(JSON.parse(saved).vendorCompatibility, 'unverified');
  await click('#confirmDraft'); assert.equal(await run('return document.querySelector("#confirmDraft").hidden'), true);
  assert.match(await download('#worksheet', 'signalharrier-worksheet.md'), /not an Adobe import file/);

  // An example with a contradiction, then the saved draft reopened from disk.
  await run('const s=document.querySelector("#example");s.value=[...s.options].find(o=>o.textContent==="Impossible audience").value');
  await click('#loadExample'); await click('#preview'); assert.match(await text('#checks'), /can never match/);
  await send('#openDraft', join(downloads, 'signalharrier-draft.json')); await until('#loadStatus', /Draft opened/);
  await click('#preview'); assert.deepEqual(JSON.parse(await text('#output')), JSON.parse(saved));
  await click('#undo'); assert.equal(await text('#undo'), 'Return to loaded rules'); assert.ok(await count('#rules [data-kind="condition"]') > 1);

  // Firefox windows have a minimum width, so this is not a phone or zoom check. Check the stacked layout just below its 760px breakpoint.
  await command('POST', at('/window/rect'), { width: 600, height: 900 });
  const layout = await run('return { width: innerWidth, content: document.documentElement.scrollWidth }');
  assert.ok(layout.width <= 760, JSON.stringify(layout)); assert.ok(layout.content <= layout.width + 1, JSON.stringify(layout));
  const requested = await run('return performance.getEntriesByType("resource").map(entry => entry.name)');
  assert.ok(requested.every(name => name.startsWith(url) || name.startsWith('blob:' + url)), JSON.stringify(requested));

  if (process.env.BROWSER_EVIDENCE_DIR) {
    await mkdir(process.env.BROWSER_EVIDENCE_DIR);
    await writeFile(join(process.env.BROWSER_EVIDENCE_DIR, 'audience-firefox.png'), Buffer.from(await command('GET', at('/screenshot')), 'base64'), { flag: 'wx' });
  }
  console.log(`Firefox ${version}: keyboard validation, synthetic visitor, exports, contradiction, reopening, undo and narrow layout passed.`);
});
