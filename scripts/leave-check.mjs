// Does the browser really ask before unsaved work is lost? Types with real key presses,
// reloads, and listens for the browser's own question over WebDriver BiDi.
// Usage: node scripts/leave-check.mjs chrome firefox
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { pause, withBrowser } from './webdriver.mjs';

async function connect(address) {
  const socket = new WebSocket(address), waiting = new Map(), prompts = [];
  await once(socket, 'open');
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'browsingContext.userPromptOpened') prompts.push(message.params);
    else if (waiting.has(message.id)) { waiting.get(message.id)(message); waiting.delete(message.id); }
  });
  let last = 0;
  const send = (method, params) => new Promise((resolve, reject) => {
    const id = ++last, timer = setTimeout(() => reject(Error('No answer: ' + method)), 30_000);
    waiting.set(id, message => { clearTimeout(timer); message.type === 'error' ? reject(Error(`${method}: ${message.error} ${message.message}`)) : resolve(message.result); });
    socket.send(JSON.stringify({ id, method, params }));
  });
  return { send, prompts, close: () => socket.close() };
}

async function check(browser) {
  // “ignore” leaves the question open, so this script can answer it like a person.
  await withBrowser(browser, { webSocketUrl: true, unhandledPromptBehavior: { beforeUnload: 'ignore' } }, async ({ url, command, at, run, click, send, wait, download, version, capabilities }) => {
    const { send: bidi, prompts, close } = await connect(capabilities.webSocketUrl);
    try {
      await bidi('session.subscribe', { events: ['browsingContext.userPromptOpened'] });
      const context = (await bidi('browsingContext.getTree', {})).contexts[0].context;
      // Reloads and returns the question the browser asked, or null if the page reloaded.
      const reload = async answer => {
        const before = prompts.length;
        const done = bidi('browsingContext.reload', { context, wait: 'complete' }).then(() => 'reloaded', () => 'stopped');
        let ended = null; done.then(value => { ended = value; });
        while (!ended && prompts.length === before) await pause(50);
        const asked = prompts[before] ?? null;
        if (asked) {
          await bidi('browsingContext.handleUserPrompt', { context, accept: answer === 'leave' });
          // Firefox reports a reload that was turned down as an error. Chrome never reports it.
          await (answer === 'leave' ? done : Promise.race([done, pause(1000)]));
        } else assert.equal(ended, 'reloaded', 'The page neither reloaded nor asked');
        // A page that reloaded is ready once its script has drawn the first rule and the browser has
        // painted twice, which also covers the scroll position it restores.
        if (!asked || answer === 'leave') {
          await wait(() => run('return document.readyState === "complete" && !!document.querySelector("#rules .rule")'), 'the reloaded page');
          await command('POST', at('/execute/async'), { script: 'const done = arguments[0]; requestAnimationFrame(() => requestAnimationFrame(done));', args: [] });
        }
        return asked?.type ?? null;
      };
      const name = () => run('return document.querySelector("#name").value');
      await command('POST', at('/url'), { url });
      const start = await name();
      await click('#preview');
      assert.equal(await reload(), null, 'nothing to lose, so no question');
      await send('#name', ' mine');
      assert.equal(await reload('stay'), 'beforeunload'); assert.equal(await name(), start + ' mine', 'staying keeps the work');
      await click('#preview'); await download('#export', 'signalharrier-draft.json');
      assert.equal(await reload('stay'), 'beforeunload', 'a download alone does not count as saved');
      await click('#confirmDraft');
      assert.equal(await reload(), null, 'a confirmed file ends the question'); assert.equal(await name(), start);
      // The same for site names.
      await click('#termsPanel summary'); await send('#term-cartItems', 'cartCount');
      assert.equal(await reload('stay'), 'beforeunload'); assert.equal(await run('return document.querySelector("#term-cartItems").value'), 'cartCount');
      assert.equal(await reload('leave'), 'beforeunload'); assert.equal(await run('return document.querySelector("#term-cartItems").value'), '', 'leaving loses it for good');
      console.log(`Leaving in ${browser} ${version}: asks only while rules or site names are unsaved.`);
    } finally { close(); }
  });
}
const browsers = process.argv.slice(2);
assert.ok(browsers.length, 'Name at least one browser: chrome or firefox');
await Promise.all(browsers.map(check));
