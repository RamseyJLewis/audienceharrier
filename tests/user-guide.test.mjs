import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {LIMITS,catalog,createDraft,signalNames} from '../demo/core.mjs';
import {examples} from '../demo/drafts.mjs';
import {analyzeDraft} from '../demo/audience-analysis.mjs';
const guide=await readFile(new URL('../docs/USER-GUIDE.md',import.meta.url),'utf8');
test('the user guide states the real limits and signals',()=>{
 assert.ok(guide.includes(LIMITS.conditions+' conditions, '+LIMITS.groups+' groups and '+LIMITS.depth+' levels'));
 assert.equal(Object.keys(catalog).length,5);
 for(const name of Object.values(signalNames).map(n=>n.replace(/^Synthetic | \(.*\)$/g,'').toLowerCase()))assert.ok(guide.includes(name),name);
 assert.equal(Math.max(...catalog.cartItems.values),5);
});
test('the review tasks can be completed as written',()=>{
 const broken=examples.find(e=>e.name==='Impossible audience');assert.ok(broken);
 assert.equal(analyzeDraft(createDraft(broken.name,broken.tree)).findings[0].severity,'problem');
 const c=(signal,operator,value)=>({kind:'condition',signal,operator,value});
 const task=createDraft('Task 2',{kind:'group',logic:'AND',children:[c('visitorType','equals','returning'),{kind:'group',logic:'OR',children:[c('deviceType','equals','mobile'),c('deviceType','equals','tablet')]},c('pageType','not_equals','checkout')]});
 assert.deepEqual(analyzeDraft(task).findings,[]);
});
