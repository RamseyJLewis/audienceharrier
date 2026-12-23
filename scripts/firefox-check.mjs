// The main journey in Firefox, using standard WebDriver commands only.
// Uses the runner's existing Firefox and geckodriver; no package install.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPreview } from './build-preview.mjs';

const MIME = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', mjs: 'text/javascript; charset=utf-8', png: 'image/png' };
const TAB = '\uE004', ENTER = '\uE007';
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close(); await once(probe, 'close');
  return port;
}

const tmp = await mkdtemp(join(tmpdir(), 'harrier-firefox-'));
const preview = join(tmp, 'preview'), downloads = join(tmp, 'downloads');
let server, driver, session, base;
async function command(method, path, body) {
  const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(60_000) });
  const { value } = await response.json();
  if (!response.ok) throw Error(`WebDriver ${method} ${path}: ${String(value?.message ?? response.status).slice(0, 600)}`);
  return value;
}
try {
  await buildPreview(preview); await mkdir(downloads);
  const files = new Set((await readdir(preview)).filter(name => name !== 'preview-manifest.json'));
  server = createServer(async (request, response) => {
    const name = request.url === '/' ? 'index.html' : request.url.slice(1);
    if (!files.has(name)) return response.writeHead(404).end();
    response.writeHead(200, { 'Content-Type': MIME[name.split('.').pop()], 'Cache-Control': 'no-store' }).end(await readFile(join(preview, name)));
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/`;

  const port = await freePort();
  base = 'http://127.0.0.1:' + port;
  const binary = process.env.GECKODRIVER_BIN || (process.env.GECKOWEBDRIVER ? join(process.env.GECKOWEBDRIVER, 'geckodriver') : 'geckodriver');
  driver = spawn(binary, ['--host', '127.0.0.1', '--port', String(port)], { stdio: 'ignore' });
  let failed = null; driver.once('error', error => { failed = error; });
  for (let i = 0; ; i++) {
    if (failed) throw failed;
    if (await command('GET', '/status').then(status => status.ready, () => false)) break;
    if (i > 100) throw Error('geckodriver did not start');
    await pause(100);
  }
  const created = await command('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': {
    args: ['-headless'],
    ...(process.env.FIREFOX_BIN ? { binary: process.env.FIREFOX_BIN } : {}),
    prefs: {
      'browser.download.folderList': 2, 'browser.download.dir': downloads, 'browser.helperApps.neverAsk.saveToDisk': 'application/json,text/markdown',
      // Sends ordinary page traffic other than the loopback preview to a closed port.
      // This is not network isolation: Firefox may have other background paths.
      'network.proxy.type': 1, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': 9, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': 9, 'network.proxy.no_proxies_on': '127.0.0.1',
    },
  } } } });
  session = '/session/' + created.sessionId;

  const run = (script, ...args) => command('POST', session + '/execute/sync', { script, args });
  const element = async selector => Object.values(await command('POST', session + '/element', { using: 'css selector', value: selector }))[0];
  const click = async selector => command('POST', `${session}/element/${await element(selector)}/click`, {});
  const choose = (id, value) => click(`#${id} option[value="${value}"]`);
  const text = selector => run('return document.querySelector(arguments[0]).textContent', selector);
  const count = selector => run('return document.querySelectorAll(arguments[0]).length', selector);
  const active = () => run('return document.activeElement.id');
  const press = async key => command('POST', session + '/actions', { actions: [{ type: 'key', id: 'keyboard', actions: [{ type: 'keyDown', value: key }, { type: 'keyUp', value: key }] }] });
  const send = async (selector, value) => command('POST', `${session}/element/${await element(selector)}/value`, { text: value });
  const until = async (selector, pattern) => {
    for (let i = 0; i < 80; i++) { if (pattern.test(await text(selector))) return; await pause(100); }
    throw Error(`Timed out: ${selector} ${pattern}`);
  };
  const download = async (selector, name) => {
    await click(selector);
    for (let i = 0; i < 80; i++) { const body = await readFile(join(downloads, name), 'utf8').catch(() => ''); if (body) return body; await pause(100); }
    throw Error('No download: ' + name);
  };

  await command('POST', session + '/url', { url });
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
  await command('POST', session + '/window/rect', { width: 600, height: 900 });
  const layout = await run('return { width: innerWidth, content: document.documentElement.scrollWidth }');
  assert.ok(layout.width <= 760, JSON.stringify(layout)); assert.ok(layout.content <= layout.width + 1, JSON.stringify(layout));
  const requested = await run('return performance.getEntriesByType("resource").map(entry => entry.name)');
  assert.ok(requested.every(name => name.startsWith(url) || name.startsWith('blob:' + url)), JSON.stringify(requested));

  if (process.env.BROWSER_EVIDENCE_DIR) {
    await mkdir(process.env.BROWSER_EVIDENCE_DIR);
    await writeFile(join(process.env.BROWSER_EVIDENCE_DIR, 'audience-firefox.png'), Buffer.from(await command('GET', session + '/screenshot'), 'base64'), { flag: 'wx' });
  }
  console.log(`Firefox ${created.capabilities.browserVersion}: keyboard validation, synthetic visitor, exports, contradiction, reopening, undo and narrow layout passed.`);
} finally {
  if (session) await command('DELETE', session).catch(() => {});
  driver?.kill();
  server?.close();
  await rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
