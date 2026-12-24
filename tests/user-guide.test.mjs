import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {LIMITS,catalog,createDraft,signalNames} from '../demo/core.mjs';
import {buildWorksheet} from '../demo/worksheet.mjs';
import {emptyTerms} from '../demo/site-terms.mjs';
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
test('the facilitator notes state what the page really shows',async()=>{
 const notes=await readFile(new URL('../docs/PRIVATE-BETA.md',import.meta.url),'utf8');
 const c=(signal,operator,value)=>({kind:'condition',signal,operator,value}),devices=[c('deviceType','equals','mobile'),c('deviceType','equals','tablet')];
 const rest=[c('visitorType','equals','returning'),c('pageType','not_equals','checkout')];
 const matches=draft=>{const {matched,total}=analyzeDraft(draft).coverage;return 'Matches '+matched+' of '+total;};
 const broken=examples.find(e=>e.name==='Impossible audience'),impossible=createDraft(broken.name,broken.tree);
 const task=createDraft('Task 2',{kind:'group',logic:'AND',children:[...rest,{kind:'group',logic:'OR',children:devices}]});
 assert.ok(notes.includes('1. Impossible audience | "This audience can never match", and "'+matches(impossible)+'"'));
 assert.ok(notes.includes('not checkout | No problems, and "'+matches(task)+'"'));
 assert.match(buildWorksheet(task,emptyTerms()),/Do not sign off yet/);
 const mistake=analyzeDraft(createDraft('Mistake',{kind:'group',logic:'AND',children:[...rest,...devices]}));
 assert.match(mistake.findings[0].message,/contradict/);
});
