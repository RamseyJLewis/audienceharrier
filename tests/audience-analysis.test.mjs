import test from 'node:test';
import assert from 'node:assert/strict';
import {createDraft,explainDraft,fixtures} from '../demo/core.mjs';
import {analyzeDraft,describeDraft,decidingConditions,summarizeOutcome} from '../demo/audience-analysis.mjs';
const c=(signal,operator,value)=>({kind:'condition',signal,operator,value});
const g=(logic,...children)=>({kind:'group',logic,children});
const draft=tree=>createDraft('Analysis fixture',tree);
const found=tree=>analyzeDraft(draft(tree)).findings.map(f=>[f.code,f.path,f.basis]);
test('contradictions are reported at the smallest enclosing rule',()=>{
 assert.deepEqual(found(g('AND',c('pageType','equals','product'),c('pageType','equals','homepage'))),[['never-matches','root','declared-domain']]);
 assert.deepEqual(found(g('AND',c('cartItems','at_least',4),c('cartItems','at_most',1))),[['never-matches','root','declared-domain']]);
 assert.deepEqual(found(g('OR',c('locale','equals','en-US'),g('AND',c('deviceType','equals','mobile'),c('deviceType','equals','tablet')))),[['never-matches','2','declared-domain']]);
});
test('excluding every listed value is impossible only within the catalog',()=>{
 const tree=g('AND',c('pageType','not_equals','product'),c('pageType','not_equals','homepage'),c('pageType','not_equals','checkout'));
 assert.deepEqual(found(tree),[['never-matches','root','catalog-only']]);
 assert.match(analyzeDraft(draft(tree)).findings[0].message,/listed synthetic values/);
});
test('rules that match everything are warnings, including OR over negations',()=>{
 assert.deepEqual(found(g('OR',c('pageType','not_equals','product'),c('pageType','not_equals','homepage'))),[['always-matches','root','declared-domain']]);
 assert.deepEqual(found(g('AND',c('cartItems','at_least',0),c('locale','equals','en-US'))),[['always-matches','1','declared-domain']]);
 assert.deepEqual(found(g('AND',c('cartItems','at_most',5),c('locale','equals','en-US'))),[['always-matches','1','catalog-only']]);
});
test('redundant rules are found, with the missing-data consequence stated',()=>{
 const covered=analyzeDraft(draft(g('AND',c('cartItems','at_least',3),c('cartItems','at_least',1)))).findings;
 assert.deepEqual(covered.map(f=>[f.code,f.path,f.changesMissingData]),[['no-effect','2',false]]);
 const absorbed=analyzeDraft(draft(g('OR',c('pageType','equals','product'),g('AND',c('pageType','equals','product'),c('locale','equals','en-US'))))).findings;
 assert.deepEqual(absorbed.map(f=>[f.code,f.path]),[['no-effect','2']]);
});
test('useful targeting has no findings, and coverage is labelled as combinations',()=>{
 const a=analyzeDraft(draft(g('OR',g('AND',c('visitorType','equals','returning'),c('deviceType','equals','desktop')),c('cartItems','at_least',2))));
 assert.deepEqual(a.findings,[]);assert.equal(a.scope,'synthetic-value-combinations');assert.match(a.domain,/whole numbers from zero up/);
 // 36 combinations: 24 have two or more items; of the other 12, 1 in 6 is returning on desktop.
 assert.deepEqual(a.coverage,{matched:26,total:36});assert.deepEqual(a.decisiveSignals,['deviceType','visitorType','cartItems']);
});
test('plain-language outline keeps nesting and paths',()=>{
 assert.deepEqual(describeDraft(draft(g('AND',c('visitorType','equals','returning'),g('OR',c('cartItems','at_least',2),c('deviceType','not_equals','mobile'))))),[
  {path:'root',depth:0,text:'All of these must be true:'},{path:'1',depth:1,text:'Visitor type is returning'},
  {path:'2',depth:1,text:'At least one of these must be true:'},{path:'2.1',depth:2,text:'Synthetic cart items (0–5) is at least 2'},{path:'2.2',depth:2,text:'Device type is not mobile'}]);
});
test('explanations name the deciding conditions, or the open questions when unknown',()=>{
 const d=draft(g('OR',g('AND',c('visitorType','equals','returning'),c('deviceType','equals','desktop')),g('AND',c('deviceType','equals','mobile'),c('cartItems','at_least',2))));
 const paths=Object.values(fixtures).map(f=>decidingConditions(explainDraft(d,f).tree).map(n=>n.path));
 assert.deepEqual(paths,[['1.1','1.2'],['1.1','1.2','2.2'],['2.2']]);
 assert.equal(summarizeOutcome(explainDraft(d,fixtures.incomplete).tree),'Not decided yet. Still unknown: Synthetic cart items (0–5) is at least 2 (value missing).');
});
test('the largest allowed audience is analyzed quickly and unsafe drafts are refused',()=>{
 const all=[c('pageType','equals','product'),c('pageType','equals','homepage'),c('deviceType','equals','mobile'),c('deviceType','equals','tablet'),c('visitorType','equals','new'),c('locale','equals','en-US'),c('locale','equals','en-GB'),c('cartItems','equals',1),c('cartItems','equals',2),c('cartItems','equals',3),c('cartItems','equals',4),c('cartItems','equals',5)];
 const start=performance.now();analyzeDraft(draft(g('OR',...all)));assert.ok(performance.now()-start<3000);
 assert.throws(()=>analyzeDraft({...draft(g('AND',all[0])),cookie:'x'}));
});
