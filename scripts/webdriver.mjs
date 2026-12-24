// Runs the built preview on loopback in Chrome, Firefox or Safari, or in Safari on a simulated
// iPhone, through standard WebDriver.
// Uses the installed browsers and drivers; no package install.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPreview } from './build-preview.mjs';

const MIME = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', mjs: 'text/javascript; charset=utf-8', png: 'image/png' };
export const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close(); await once(probe, 'close');
  return port;
}

const fromFolder = (folder, name) => folder ? join(folder, name) : name;
// Each browser sends ordinary page traffic other than the loopback preview to a closed
// port. This is not network isolation: a browser may have other background paths.
const BROWSERS = {
  firefox: {
    driver: () => process.env.GECKODRIVER_BIN || fromFolder(process.env.GECKOWEBDRIVER, 'geckodriver'),
    args: port => ['--host', '127.0.0.1', '--port', String(port)],
    options: downloads => ({ 'moz:firefoxOptions': {
      args: ['-headless'],
      ...(process.env.FIREFOX_BIN ? { binary: process.env.FIREFOX_BIN } : {}),
      prefs: {
        // Drivers switch the leave question off by default.
        'dom.disable_beforeunload': false,
        // The downloads panel takes focus from the page, which hides where focus is on the page.
        'browser.download.alwaysOpenPanel': false,
        'browser.download.folderList': 2, 'browser.download.dir': downloads, 'browser.helperApps.neverAsk.saveToDisk': 'application/json,text/markdown,text/html',
        'network.proxy.type': 1, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': 9, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': 9, 'network.proxy.no_proxies_on': '127.0.0.1',
      },
    } }),
  },
  chrome: {
    driver: () => process.env.CHROMEDRIVER_BIN || fromFolder(process.env.CHROMEWEBDRIVER, 'chromedriver'),
    args: port => ['--port=' + port, '--allowed-ips=127.0.0.1'],
    options: downloads => ({ 'goog:chromeOptions': {
      args: ['--headless=new', '--no-first-run', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-extensions', '--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=127.0.0.1'],
      ...(process.env.CHROME_BIN ? { binary: process.env.CHROME_BIN } : {}),
      prefs: { 'download.default_directory': downloads, 'download.prompt_for_download': false },
    } }),
  },
  // Safari always saves to the user's Downloads folder, so run it on a fresh CI machine only.
  safari: { driver: () => 'safaridriver', args: port => ['--port', String(port)], options: () => ({}), downloads: join(homedir(), 'Downloads') },
  // The simulator runs the real iOS Safari, but it is not a phone: no touch screen and no Files app.
  iphone: { name: 'safari', driver: () => 'safaridriver', args: port => ['--port', String(port)], options: () => ({ platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceType': 'iPhone', ...(process.env.SIMULATOR_UDID ? { 'safari:deviceUDID': process.env.SIMULATOR_UDID } : {}) }) },
};

export async function withBrowser(browser, capabilities, checks) {
  const { name: browserName = browser, driver: binary, args, options, downloads: fixedDownloads } = BROWSERS[browser];
  const tmp = await mkdtemp(join(tmpdir(), `harrier-${browser}-`));
  const preview = join(tmp, 'preview'), ownDownloads = join(tmp, 'downloads'), downloads = fixedDownloads ?? ownDownloads;
  let server, driver, session, base;
  async function command(method, path, body, limit = 60_000) {
    const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(limit) });
    const { value } = await response.json();
    if (!response.ok) throw Error(`WebDriver ${method} ${path}: ${String(value?.message ?? response.status).slice(0, 600)}`);
    return value;
  }
  try {
    await buildPreview(preview); await mkdir(ownDownloads);
    const files = new Set((await readdir(preview)).filter(name => name !== 'preview-manifest.json'));
    const extra = new Map(); // Pages a check wants to open, such as a worksheet it made.
    server = createServer(async (request, response) => {
      const name = request.url === '/' ? 'index.html' : request.url.slice(1);
      if (extra.has(name)) return response.writeHead(200, { 'Content-Type': MIME.html, 'Cache-Control': 'no-store' }).end(extra.get(name));
      if (!files.has(name)) return response.writeHead(404).end();
      response.writeHead(200, { 'Content-Type': MIME[name.split('.').pop()], 'Cache-Control': 'no-store' }).end(await readFile(join(preview, name)));
    }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}/`;

    const port = await freePort();
    base = 'http://127.0.0.1:' + port;
    driver = spawn(binary(), args(port), { stdio: 'ignore' });
    let failed = null; driver.once('error', error => { failed = error; });
    for (let i = 0; ; i++) {
      if (failed) throw failed;
      if (await command('GET', '/status').then(status => status.ready, () => false)) break;
      if (i > 240) throw Error(`The ${browser} driver did not start`); // At least a minute: a Mac that just started a simulator is slow.
      await pause(250);
    }
    const created = await command('POST', '/session', { capabilities: { alwaysMatch: { browserName, ...options(downloads), ...capabilities } } }, 240_000); // A simulator has to start first.
    session = '/session/' + created.sessionId;

    const run = (script, ...args) => command('POST', session + '/execute/sync', { script, args });
    const element = async selector => Object.values(await command('POST', session + '/element', { using: 'css selector', value: selector }))[0];
    const click = async selector => command('POST', `${session}/element/${await element(selector)}/click`, {});
    const text = selector => run('return document.querySelector(arguments[0]).textContent', selector);
    // Drivers can answer before the page has reacted, so wait for the state.
    const wait = async (check, message) => {
      for (let i = 0; i < 80; i++) { if (await check()) return; await pause(100); }
      throw Error('Timed out: ' + message);
    };
    const visit = name => command('POST', session + '/url', { url: url + name });
    await checks({
      wait, visit,
      // Safari's driver can report the page as loaded before app.mjs has run. The script draws the first rule.
      open: async () => { await visit(''); await wait(() => run('return !!document.querySelector("#rules .rule")'), 'the page script'); },
      serve: (name, html) => { extra.set(name, html); return visit(name); },
      url, downloads, command, run, click, text,
      version: created.capabilities.browserVersion, capabilities: created.capabilities, at: path => session + path,
      choose: (id, value) => click(`#${id} option[value="${value}"]`),
      count: selector => run('return document.querySelectorAll(arguments[0]).length', selector),
      active: () => run('return document.activeElement.id'),
      press: async (...keys) => command('POST', session + '/actions', { actions: [{ type: 'key', id: 'keyboard', actions: [...keys.map(value => ({ type: 'keyDown', value })), ...keys.toReversed().map(value => ({ type: 'keyUp', value }))] }] }),
      // Real key presses, which also count as the user activation browsers ask for.
      send: async (selector, value) => command('POST', `${session}/element/${await element(selector)}/value`, { text: value }),
      until: (selector, pattern) => wait(async () => pattern.test(await text(selector)), `${selector} ${pattern}`),
      download: async (selector, name) => {
        await rm(join(downloads, name), { force: true });
        await click(selector);
        for (let i = 0; i < 80; i++) { const body = await readFile(join(downloads, name), 'utf8').catch(() => ''); if (body) return body; await pause(100); }
        throw Error('No download: ' + name);
      },
    });
  } finally {
    if (session) await command('DELETE', session).catch(() => {});
    driver?.kill();
    server?.close();
    await rm(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
