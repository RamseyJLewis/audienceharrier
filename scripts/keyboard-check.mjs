// Tester task 2 from the user guide with nothing but the keyboard, starting from a fresh
// page. Every step is a real key press, so a control that Tab cannot reach fails the check.
// Usage: node scripts/keyboard-check.mjs chrome firefox
import assert from 'node:assert/strict';
import { withBrowser } from './webdriver.mjs';

const TAB = '\uE004', SHIFT = '\uE008', ENTER = '\uE007';
// What a person can tell about the focused control: its name, where it is, and whether focus shows.
const DESCRIBE = `const e = document.activeElement, r = e.getBoundingClientRect(), s = getComputedStyle(e);
  const rule = e.closest('.rule, .rule-group');
  return { id: e.id, name: e.getAttribute('aria-label') ?? (e.labels?.[0] ?? e).textContent.trim(),
    rule: rule?.getAttribute('aria-label') ?? rule?.querySelector(':scope > legend').textContent ?? '', body: e === document.body,
    visible: r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
    ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 };`;

async function check(browser) {
  await withBrowser(browser, {}, async ({ run, open, press, until, downloads, text, version, wait }) => {
    let presses = 0;
    const focused = async () => {
      let now; await wait(async () => (now = await run(DESCRIBE)).visible || now.body, 'the focused control to scroll into view');
      assert.ok(!now.body, 'Focus was lost'); assert.ok(now.ring, 'No visible focus: ' + now.name);
      return now;
    };
    const key = async (...keys) => { presses++; await press(...keys); };
    // Goes forward only, so the order on the page has to be the order of the task.
    const tabTo = async (name, rule = '') => {
      const passed = [];
      for (let i = 0; i < 45; i++) {
        await key(TAB); const now = await focused();
        if (now.name === name && (!rule || now.rule === rule)) return now;
        passed.push(now.name);
      }
      throw Error(`Tab does not reach “${name}” ${rule}. Passed: ${passed.join(', ')}`);
    };
    // Typing in a closed list selects the option that starts with those letters.
    const pick = async (value, letters) => {
      for (const letter of letters) await key(letter);
      await wait(async () => await run('return document.activeElement.selectedOptions[0].textContent') === value, 'typing to select ' + value);
    };
    const expectFocus = async (name, rule) => { const now = await focused(); assert.deepEqual([now.name, now.rule], [name, rule]); };

    await open();
    await tabTo('Audience name');
    await tabTo('Signal', 'Condition 1'); await pick('Visitor type', 'vis');
    await tabTo('Value', 'Condition 1'); await pick('returning', 'ret');
    // A new rule takes focus, so nobody has to search for it or tab backwards.
    await tabTo('Add condition', 'Root group'); await key(ENTER); await expectFocus('Signal', 'Condition 2');
    await pick('Page type', 'pag'); await tabTo('Operator', 'Condition 2'); await pick('Does not equal', 'doe'); await tabTo('Value', 'Condition 2'); await pick('checkout', 'che');
    await tabTo('Add group', 'Root group'); await key(ENTER); await expectFocus('Match logic', 'Group 3');
    await pick('Any condition (OR)', 'any');
    await tabTo('Signal', 'Condition 3.1'); await pick('Device type', 'dev'); await tabTo('Value', 'Condition 3.1'); await pick('mobile', 'mob');
    await tabTo('Add condition', 'Group 3'); await key(ENTER); await expectFocus('Signal', 'Condition 3.2');
    await pick('Device type', 'dev'); await tabTo('Value', 'Condition 3.2'); await pick('tablet', 'tab');
    await tabTo('Validate & preview'); await key(ENTER); await until('#status', /Validated/);
    assert.match(await text('#coverage'), /Matches 4 of 18/); assert.match(await text('#checks'), /No contradictions/);
    await tabTo('Visitor type'); await pick('returning', 'ret'); await until('#visitorResult', /^Unknown/);
    await tabTo('Export draft JSON'); await key(ENTER); await until('#exportStatus', /export prepared/);
    await tabTo('I have the draft file'); await key(ENTER); await focused();
    await tabTo('Download build worksheet'); await key(ENTER); await until('#exportStatus', /Worksheet page prepared/);
    console.log(`Keyboard only in ${browser} ${version}: built, checked, exported and handed over an audience in ${presses} key presses, with focus always visible.`);
  });
}
const browsers = process.argv.slice(2);
assert.ok(browsers.length, 'Name at least one browser: chrome or firefox');
await Promise.all(browsers.map(check));
