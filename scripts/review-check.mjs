// Opens the review copy from disk, the way a person does, and compares it with the
// packaged preview: every example has to give the same results in both.
// Usage: node scripts/review-check.mjs chrome firefox
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildReview } from './build-review.mjs';
import { withBrowser } from './webdriver.mjs';

const tmp = await mkdtemp(join(tmpdir(), 'harrier-review-')), folder = join(tmp, 'review'), commit = '0'.repeat(40);
async function check(browser) {
  await withBrowser(browser, {}, async ({ command, at, run, open, click, text, download, version, wait }) => {
    const local = async name => { await command('POST', at('/url'), { url: pathToFileURL(join(folder, name)).href }); };
    const results = async () => {
      const found = [];
      for (const value of await run('return [...document.querySelector("#example").options].map(o => o.value)')) {
        await run('document.querySelector("#example").value = arguments[0]', value); await click('#loadExample'); await click('#preview');
        found.push(await run('return ["output","outline","checks","coverage","eligibility","trace","mapping","testVisitors","status"].map(id => document.getElementById(id).textContent)'));
      }
      return found;
    };
    await open(); const packaged = await results(), worksheet = await download('#worksheetPage', 'signalharrier-worksheet.html');
    await local('index.html'); await wait(() => run('return !!document.querySelector("#rules .rule")'), 'the review copy to start');
    assert.match(await text('.bar'), /Review copy 0000000/);
    assert.ok(packaged.length >= 6); assert.deepEqual(await results(), packaged);
    assert.equal(await download('#worksheetPage', 'signalharrier-worksheet.html'), worksheet);
    assert.deepEqual(await run('return performance.getEntriesByType("resource").map(r => r.name).filter(n => !/^(data|blob):/.test(n))'), []);
    assert.ok(await run('return [...document.images].every(i => i.complete && i.naturalWidth > 0)')); assert.equal(await run('return getComputedStyle(document.body).backgroundColor'), 'rgb(16, 24, 32)');
    // Each page shows which commit it came from, also when it is opened alone.
    for (const name of ['START-HERE.html', 'index.html', 'guide.html', 'practitioner-worksheet.html']) {
      await local(name); assert.equal(await run('const p = document.querySelectorAll(".review-copy"); return p.length === 1 && p[0].checkVisibility() ? p[0].innerText : null'), `Review copy of commit ${commit}. Synthetic data only. Works offline. Not a release.`, name);
      assert.ok(await run('return document.documentElement.scrollWidth <= innerWidth + 1'), name);
    }
    // The pages find each other in the folder.
    await local('START-HERE.html'); assert.equal(await text('h1'), 'Hands-on checks');
    for (const [selector, title] of [['a[href^="./guide.html"]', /user guide$/], ['a[href="./practitioner-worksheet.html"]', /^Audience worksheet/], ['a[href="./index.html"]', /^SignalHarrier$/]]) {
      await local('START-HERE.html'); await click(selector); await wait(async () => title.test(await text('h1')), 'the link ' + selector);
    }
    console.log(`Review copy in ${browser} ${version}: opened from disk, ${packaged.length} examples and the worksheet match the packaged preview, every page shows its commit, and the links work.`);
  });
}
const browsers = process.argv.slice(2);
assert.ok(browsers.length, 'Name at least one browser: chrome or firefox');
try { await buildReview(folder, commit); await Promise.all(browsers.map(check)); } finally { await rm(tmp, { recursive: true, force: true }); }
