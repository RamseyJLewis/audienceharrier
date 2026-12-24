// The main journey in Firefox, Safari on a Mac, or Safari on a simulated iPhone, using
// standard WebDriver commands only.
// Usage: node scripts/cross-browser-check.mjs firefox|safari|iphone
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { withBrowser } from './webdriver.mjs';

const browser = process.argv[2];
assert.ok(['firefox', 'safari', 'iphone'].includes(browser), 'Choose firefox, safari or iphone');
const TAB = '\uE004', OPTION = '\uE00A', ENTER = '\uE007';
await withBrowser(browser, {}, async ({ url, downloads, command, at, run, open, serve, wait, click, choose, text, count, active, press, send, until, download, version }) => {
  const screenshots = new Map(), capture = async name => screenshots.set(name, Buffer.from(await command('GET', at('/screenshot')), 'base64'));
  // Safari's driver cannot pick an option inside a list, so set the value as the list would.
  const pick = browser === 'firefox' ? choose
    : (id, value) => run('const s = document.getElementById(arguments[0]); s.value = arguments[1]; s.dispatchEvent(new Event("change", { bubbles: true })); if (s.value !== arguments[1]) throw Error("No such option")', id, value);
  // iOS asks before each download, which WebDriver cannot answer. There, read the file the
  // page hands over instead. Whether it reaches the Files app needs a real phone.
  const save = browser !== 'iphone' ? download : async (selector, name) => {
    await run(`const make = URL.createObjectURL, go = HTMLAnchorElement.prototype.click; let blob;
      URL.createObjectURL = value => { blob = value; return make.call(URL, value); };
      HTMLAnchorElement.prototype.click = function () { window.handedOver = { name: this.download, text: null }; blob.text().then(text => { window.handedOver.text = text; }); };
      try { document.querySelector(arguments[0]).click(); } finally { URL.createObjectURL = make; HTMLAnchorElement.prototype.click = go; }`, selector);
    await wait(() => run('return window.handedOver?.text != null'), name);
    const file = await run('return window.handedOver'); assert.equal(file.name, name); return file.text;
  };
  // Safari cannot read a file that WebDriver chose, so hand the page the same contents.
  // Choosing a real file in Safari stays a manual check.
  const reopen = async (name, body) => browser === 'firefox' ? send('#openDraft', join(downloads, name))
    : run('const data = new DataTransfer(), input = document.querySelector("#openDraft"); data.items.add(new File([arguments[1]], arguments[0], { type: "application/json" })); input.files = data.files; input.dispatchEvent(new Event("change", { bubbles: true }))', name, body);
  const fits = async state => {
    const layout = await run('return { width: innerWidth, content: document.documentElement.scrollWidth }');
    assert.ok(layout.content <= layout.width + 1, state + ': ' + JSON.stringify(layout)); return layout.width;
  };

  await open();
  await pick('signal-2', 'visitorType'); await pick('value-2', 'returning');
  if (browser === 'iphone') {
    // Temporary: find out what a tap reaches.
    await run('window.seen=[];for(const t of ["touchstart","touchend","mousedown","click"])document.addEventListener(t,e=>seen.push([t,e.target.id||e.target.tagName,Math.round(e.clientY??-1),Math.round(scrollY)]),true)');
    const state = () => run('const r=document.querySelector("#preview").getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return JSON.stringify({seen,rect:[r.x,r.y,r.width,r.height].map(Math.round),view:[innerWidth,innerHeight,visualViewport.height,visualViewport.scale],scrollY,hit:h?.id||h?.tagName,status:document.querySelector("#status").textContent,name:document.querySelector("#eligibility").textContent.slice(0,60)})');
    console.log('before', await state());
    await click('#preview'); for (const ms of [0, 1000, 4000]) { await new Promise(r => setTimeout(r, ms)); console.log('after', ms, await state()); }
    if (!(await text('#eligibility'))) { await click('#preview'); await new Promise(r => setTimeout(r, 3000)); console.log('second tap', await state()); }
    if (!(await text('#eligibility'))) { await run('document.querySelector("#preview").click()'); console.log('script click', await state()); }
  }
  else {
    // Keyboard only: move through the first controls, then validate. Safari's Tab key skips
    // buttons unless a setting is on, and Option+Tab reaches them.
    await run('document.querySelector("#example").focus()');
    await (browser === 'safari' ? press(OPTION, TAB) : press(TAB)); await wait(async () => await active() === 'loadExample', 'Tab to reach the next button');
    await run('document.querySelector("#preview").focus()'); await press(ENTER);
  }
  await until('#eligibility', /returningDesktop: match/); assert.match(await text('#eligibility'), /incomplete: unknown/);
  await pick('visitor-visitorType', 'new'); assert.match(await text('#visitorResult'), /^No match\./);

  const saved = await save('#export', 'signalharrier-draft.json');
  assert.equal(JSON.parse(saved).vendorCompatibility, 'unverified');
  await click('#confirmDraft'); assert.equal(await run('return document.querySelector("#confirmDraft").hidden'), true);
  assert.match(await save('#worksheet', 'signalharrier-worksheet.md'), /not an Adobe import file/);
  const worksheet = await save('#worksheetPage', 'signalharrier-worksheet.html');

  // An example with a contradiction, then the saved draft reopened.
  await run('const s=document.querySelector("#example");s.value=[...s.options].find(o=>o.textContent==="Impossible audience").value');
  await click('#loadExample'); await click('#preview'); assert.match(await text('#checks'), /can never match/);
  await reopen('signalharrier-draft.json', saved); await until('#loadStatus', /Draft opened/);
  await click('#preview'); assert.deepEqual(JSON.parse(await text('#output')), JSON.parse(saved));
  await click('#undo'); assert.equal(await text('#undo'), 'Return to loaded rules'); assert.ok(await count('#rules [data-kind="condition"]') > 1);

  // Loading over two unsaved versions asks first, and keeping the work changes nothing.
  const rename = name => run('const n=document.querySelector("#name");n.value=arguments[0];n.dispatchEvent(new Event("input",{bubbles:true}))', name);
  await rename('Edited one'); await click('#undo'); await rename('Edited two');
  await click('#loadExample'); assert.equal(await run('return document.querySelector("#discard").open'), true);
  await wait(async () => await active() === 'discardKeep', 'focus to move into the question'); await capture('question');
  await click('#discardKeep'); await until('#loadStatus', /Nothing was loaded/);
  assert.equal(await run('return document.querySelector("#name").value'), 'Edited two');

  // Desktop windows have a minimum width, so this is not a phone or zoom check. Check the stacked layout just below its 760px breakpoint.
  if (browser !== 'iphone') await command('POST', at('/window/rect'), { width: 600, height: 900 });
  const width = await fits('page'); assert.ok(width <= (browser === 'iphone' ? 480 : 760), 'width ' + width); await capture('page');
  const requested = await run('return performance.getEntriesByType("resource").map(entry => entry.name)');
  assert.ok(requested.every(name => name.startsWith(url) || name.startsWith('blob:' + url)), JSON.stringify(requested));

  // The worksheet as its own page, as a colleague would open it.
  await serve('worksheet.html', worksheet); await fits('worksheet');
  assert.equal(await run('return performance.getEntriesByType("resource").length'), 0); assert.ok(await count('th') > 0); await capture('worksheet');

  if (process.env.BROWSER_EVIDENCE_DIR) {
    await mkdir(process.env.BROWSER_EVIDENCE_DIR, { recursive: true });
    for (const [name, bytes] of screenshots) await writeFile(join(process.env.BROWSER_EVIDENCE_DIR, `audience-${browser}-${name}.png`), bytes, { flag: 'wx' });
  }
  console.log(`${browser} ${version}: ${browser === 'iphone' ? '' : 'keyboard validation, '}synthetic visitor, ${browser === 'iphone' ? 'file contents' : 'exports'}, contradiction, reopening, undo, discard question, worksheet and narrow layout passed.${browser === 'firefox' ? '' : ' Not checked: choosing a real file and printing' + (browser === 'iphone' ? ', saving a file and touch.' : '.')}`);
});
