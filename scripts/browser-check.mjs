import assert from 'node:assert/strict';
import {runBrowserChecks} from './browser-harness.mjs';
await runBrowserChecks(async b=>{
 assert.ok(await b.evaluate('return document.images.length > 0 && [...document.images].every(i=>i.complete && i.naturalWidth>0 && i.getAttribute("alt")==="")'));
 assert.ok(await b.evaluate('return document.querySelector("link[rel=icon]")?.getAttribute("href")?.endsWith(".png") === true'));
 assert.equal(await b.evaluate('return getComputedStyle(document.body).backgroundColor'),'rgb(16, 24, 32)');
 assert.equal(await b.evaluate('return getComputedStyle(document.querySelector(".primary")).backgroundColor'),'rgb(169, 215, 191)');
 assert.equal(await b.evaluate('return getComputedStyle(document.querySelector(".primary")).color'),'rgb(16, 24, 32)');
 assert.equal(await b.disabled('#export'),true);
 assert.equal(await b.count('#capabilities li'),9);assert.match(await b.read('#capabilities'),/Adobe Target export or uploadNot built/);
 await b.set('#name','Synthetic <img src=x>');
 await b.set('#signal-2','visitorType');await b.set('#value-2','returning');
 await b.focus('#preview');await b.keyboard('\uE007');
 assert.match(await b.read('#eligibility'),/returningDesktop: match/);assert.match(await b.read('#eligibility'),/incomplete: unknown/);assert.match(await b.read('#trace'),/Visitor type equals returning — unknown \(observed: absent\)/);
 assert.equal(await b.disabled('#export'),false);
 assert.match(await b.read('#visitorResult'),/^Unknown\. Not decided yet\. Still unknown/);
 await b.set('#visitor-visitorType','returning');assert.match(await b.read('#visitorResult'),/^Match\. .*was returning/);
 await b.set('#visitor-visitorType','new');assert.match(await b.read('#visitorResult'),/^No match\. .*was new/);assert.equal(await b.disabled('#export'),false);
 const addGroup=await b.evaluate('const e=Array.from(document.querySelectorAll("#rules button")).find(x=>x.textContent==="Add group");e.click();return true;');assert.ok(addGroup);
 assert.equal(await b.disabled('#export'),true);assert.equal(await b.read('#trace'),'');assert.match(await b.read('#visitorResult'),/Validate the audience first/);assert.equal(await b.count('[data-kind="group"]'),2);
 assert.deepEqual(await b.evaluate('return [...document.querySelectorAll("#rules legend, #rules .rule")].map(e=>e.getAttribute("aria-label")??e.textContent)'),['Root group','Condition 1','Group 2','Condition 2.1']);
 await b.set('#logic-3','OR');await b.set('#signal-4','cartItems');await b.set('#operator-4','at_least');await b.set('#value-4',2);
 await b.click('#preview');assert.equal(await b.disabled('#export'),false);
 const draft=JSON.parse(await b.download('#export','signalharrier-draft.json'));
 assert.equal(draft.schema,'harrier-audience-draft/2');assert.equal(draft.vendorCompatibility,'unverified');assert.equal(draft.tree.children[1].logic,'OR');assert.equal(draft.tree.children[1].children[0].value,2);assert.equal(await b.count('#output img'),0);assert.match(await b.read('#mapping'),/Custom parameter/);assert.match(await b.read('#trace'),/2\.1 · Synthetic cart items/);await b.click('#traceSummary');assert.equal(await b.evaluate('return document.querySelector("#traceSummary").parentElement.open'),true);await b.screenshot('audience-desktop');await b.evaluate('document.querySelector("#traceSummary").scrollIntoView({block:"center"})');await b.screenshot('audience-detail');
 await b.viewport(390,844,true);await b.layout(390);await b.screenshot('audience-mobile');
 await b.evaluate('Array.from(document.querySelectorAll("#rules button")).find(x=>x.textContent==="Remove group").click()');assert.equal(await b.disabled('#export'),true);
 // Focus moves to a usable control when the focused rule is removed.
 assert.match(await b.evaluate('return document.activeElement.id'),/^signal-/);
 // A contradiction is explained but the neutral draft stays exportable.
 await b.evaluate('Array.from(document.querySelectorAll("#rules button")).find(x=>x.textContent==="Add condition").click()');
 const added=await b.evaluate('const e=[...document.querySelectorAll("#rules select[id^=signal-]")].at(-1);return e.id.split("-")[1];');
 await b.set('#signal-'+added,'visitorType');await b.set('#value-'+added,'new');await b.click('#preview');
 assert.match(await b.read('#checks'),/Problem: This audience can never match/);assert.match(await b.read('#coverage'),/Matches 0 of 2.*whole numbers from zero up/);assert.match(await b.read('#status'),/can never match/);
 assert.match(await b.read('#outline'),/Visitor type is new/);assert.match(await b.read('#eligibility'),/Does not match because these fail/);
 await b.layout(390);await b.evaluate('document.querySelector("#outline").scrollIntoView()');await b.screenshot('audience-contradiction-mobile');
 await b.set('#name','');await b.click('#preview');assert.equal(await b.evaluate('return document.activeElement.id+document.querySelector("#name").getAttribute("aria-invalid")'),'nametrue');assert.equal(await b.disabled('#export'),true);assert.match(await b.read('#status'),/audience name/);
 console.log('Audience: keyboard validation, nested typed rule, unknown eligibility, invalidation, local download, synthetic visitor, contradiction checks, focus recovery and mobile layout.');
});
