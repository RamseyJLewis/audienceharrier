import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,createDraft,evaluateDraft} from '../demo/core.mjs';
import {examples} from '../demo/drafts.mjs';
import {buildWorksheet,planTestVisitors} from '../demo/worksheet.mjs';
import {TERMS_SCHEMA} from '../demo/site-terms.mjs';
const terms={schema:TERMS_SCHEMA,source:'entered-by-hand',terms:{pageType:{parameter:'page.template',values:{product:'PDP',homepage:'Home',checkout:'Checkout'}},locale:{parameter:'siteLocale',values:{'en-US':'us','en-GB':'uk','pt-BR':'br'}},cartItems:{parameter:'cartCount'}}};
const c=(signal,operator,value)=>({kind:'condition',signal,operator,value});
const g=(logic,...children)=>({kind:'group',logic,children});
const example=id=>{const e=examples.find(x=>x.id===id);return createDraft(e.name,e.tree);};
test('each condition gets two visitors that differ in one signal and in the result',()=>{
 for(const {name,tree,id} of examples.filter(e=>e.id!=='contradiction')){
  const draft=createDraft(name,tree),plan=planTestVisitors(draft);
  assert.deepEqual(plan.untested,[],id);
  for(const v of plan.visitors)assert.equal(evaluateDraft(draft,v.visitor),v.expect,id);
  const paths=new Set(plan.visitors.flatMap(v=>v.checks));
  for(const path of paths){
   const pair=plan.visitors.filter(v=>v.checks.includes(path));assert.equal(pair.length,2,id+' '+path);
   assert.notEqual(pair[0].expect,pair[1].expect);
   assert.equal(Object.keys(catalog).filter(s=>pair[0].visitor[s]!==pair[1].visitor[s]).length,1);
  }
 }
});
test('numeric tests sit on both sides of each boundary',()=>{
 const plan=planTestVisitors(example('cart-range'));
 assert.deepEqual(plan.visitors.map(v=>[v.visitor.cartItems,v.expect,v.checks]),[[1,'match',['1']],[0,'no-match',['1']],[3,'match',['2']],[4,'no-match',['2']]]);
});
test('conditions that share a signal are tested apart from each other',()=>{
 const draft=createDraft('Shared signal',g('OR',g('AND',c('pageType','equals','product'),c('visitorType','equals','new')),g('AND',c('pageType','not_equals','product'),c('visitorType','equals','returning'))));
 const plan=planTestVisitors(draft);assert.deepEqual(plan.untested,[]);
 // Dropping any single condition must change the result for a planned visitor.
 for(const [group,index] of [[0,0],[0,1],[1,0],[1,1]]){
  const tree=structuredClone(draft.tree);tree.children[group].children.splice(index,1);const built=createDraft('Missing rule',tree);
  assert.ok(plan.visitors.some(v=>evaluateDraft(built,v.visitor)!==v.expect),group+'.'+index);
 }
});
test('a wrong operator is caught by the planned visitors',()=>{
 // Build the audience incorrectly in each possible way for one condition.
 const right=example('engaged-or-returning'),plan=planTestVisitors(right);
 for(const [index,wrong] of [[1,c('cartItems','at_least',3)],[1,c('cartItems','at_least',1)],[1,c('cartItems','at_most',2)],[0,c('visitorType','not_equals','returning')]]){
  const children=structuredClone(right.tree.children);children[index]=wrong;
  const built=createDraft('Wrong',g('OR',...children));
  assert.ok(plan.visitors.some(v=>evaluateDraft(built,v.visitor)!==v.expect),JSON.stringify(wrong));
 }
 const swapped=createDraft('Wrong',g('AND',...right.tree.children));
 assert.ok(plan.visitors.some(v=>evaluateDraft(swapped,v.visitor)!==v.expect));
});
test('missing-signal rows are unknown, never predicted',()=>{
 const plan=planTestVisitors(example('exclude-checkout'));
 assert.deepEqual(plan.missing,[{visitor:{},missing:'pageType'}]);
 const text=buildWorksheet(example('exclude-checkout'));assert.match(text,/\| Page type \| \(not sent\) \| Unknown \|  \|/);assert.match(text,/Do not assume equivalent behavior/);
});
test('missing-signal rows are found for every signal, not only from the first match',()=>{
 const rule=(logic)=>createDraft('Missing',g(logic,c('pageType','equals','product'),c('visitorType','equals','returning')));
 // Reported in review: the OR case used to list only the page type.
 for(const logic of ['OR','AND']){
  const draft=rule(logic),plan=planTestVisitors(draft);
  assert.deepEqual(plan.missing.map(m=>m.missing),['pageType','visitorType'],logic);assert.deepEqual(plan.neverUnknown,[]);
  for(const m of plan.missing){assert.ok(!(m.missing in m.visitor));assert.equal(Object.keys(m.visitor).length,1);assert.equal(evaluateDraft(draft,m.visitor),'unknown');}
 }
});
test('a signal that can never cause unknown is named instead of left out silently',()=>{
 const draft=createDraft('Masked',g('AND',c('pageType','equals','product'),g('OR',c('cartItems','at_least',2),c('visitorType','equals','new'),c('visitorType','equals','returning'))));
 const plan=planTestVisitors(draft);
 assert.deepEqual(plan.neverUnknown,['cartItems']);assert.deepEqual(plan.missing.map(m=>m.missing),['pageType','visitorType']);
 assert.match(buildWorksheet(draft),/never makes the SignalHarrier result unknown.*Synthetic cart items/);
});
test('the missing-signal search agrees with an exhaustive check on every example',()=>{
 for(const {name,tree,id} of examples){
  const draft=createDraft(name,tree),plan=planTestVisitors(draft);
  for(const signal of plan.signals){
   const others=plan.signals.filter(s=>s!==signal).reduce((rows,s)=>rows.flatMap(row=>catalog[s].values.map(v=>({...row,[s]:v}))),[{}]);
   assert.equal(plan.missing.some(m=>m.missing===signal),others.some(v=>evaluateDraft(draft,v)==='unknown'),id+' '+signal);
   assert.notEqual(plan.missing.some(m=>m.missing===signal),plan.neverUnknown.includes(signal));
  }
 }
});
const signOff=/- \[ \] Every test visitor got its expected result/;
test('contradictory and match-everything audiences cannot be signed off',()=>{
 const never=example('contradiction'),always=createDraft('Always',g('OR',c('pageType','equals','product'),c('pageType','not_equals','product')));
 for(const [draft,constant,word] of [[never,'no-match','No match'],[always,'match','Match']]){
  const plan=planTestVisitors(draft),text=buildWorksheet(draft);
  assert.equal(plan.constant,constant);assert.equal(plan.readyForSignOff,false);assert.deepEqual(plan.untested,['1','2']);
  assert.deepEqual(plan.visitors.map(v=>[v.expect,v.checks]),[[constant,[]]]);
  assert.match(text,new RegExp('gives the same result: '+word+'\\.'));assert.match(text,/Do not sign off yet/);assert.doesNotMatch(text,signOff);assert.doesNotMatch(text,/These rules each have two visitors/);
 }
});
test('correlated rules are reported as untested without claiming every visitor is the same',()=>{
 // Each branch repeats the other in a different order, so neither can be isolated.
 const twin=createDraft('Twin',g('OR',g('AND',c('pageType','equals','product'),c('visitorType','equals','new')),g('AND',c('visitorType','equals','new'),c('pageType','equals','product'))));
 const plan=planTestVisitors(twin),text=buildWorksheet(twin);
 assert.deepEqual(plan.untested,['1.1','1.2','2.1','2.2']);assert.equal(plan.constant,null);assert.equal(plan.readyForSignOff,false);
 assert.deepEqual(plan.visitors.map(v=>v.expect),['match','no-match']);assert.match(text,/Whole audience only/);
 assert.doesNotMatch(text,/gives the same result/);assert.match(text,/Do not sign off yet/);assert.doesNotMatch(text,signOff);
 const partial=createDraft('Partial',g('AND',c('cartItems','at_least',3),c('cartItems','at_least',1))),partly=buildWorksheet(partial);
 assert.deepEqual(planTestVisitors(partial).untested,['2']);assert.match(partly,/different results: 1\./);assert.match(partly,/No pair of visitors tests these rules on their own: 2\./);assert.doesNotMatch(partly,signOff);
});
test('a fully testable audience keeps its sign-off list',()=>{
 for(const {name,tree,id} of examples.filter(e=>e.id!=='contradiction')){
  const draft=createDraft(name,tree);assert.equal(planTestVisitors(draft).readyForSignOff,true,id);
  const text=buildWorksheet(draft,terms);assert.match(text,signOff);assert.match(text,/practitioner confirmed every mapping and completed the Section 3 checks/);assert.match(text,/documented reason it cannot be reproduced/);assert.doesNotMatch(text,/Do not sign off/);
 }
});
test('the worksheet never presents itself as Adobe-ready',()=>{
 for(const {name,tree} of examples){
  const text=buildWorksheet(createDraft(name,tree));
  assert.match(text,/not an Adobe import file/);assert.match(text,/compatibility is unverified/);
  assert.doesNotMatch(text,/targetRule|undefined|\[object|null|NaN/);
 }
});
test('an audience name cannot add Markdown, links, HTML or table cells',()=>{
 const text=buildWorksheet(createDraft('<img src=x> [a](https://x.invalid) | **b** `c` @team',g('AND',c('pageType','equals','product'))));
 const heading=text.split('\n')[0];
 assert.equal(heading,'# Audience worksheet: \\<img src=x\\> \\[a\\]\\(https\\://x\\.invalid\\) \\| \\*\\*b\\*\\* \\`c\\` \\@team');
});
test('the largest audience plans quickly',()=>{
 const many=createDraft('Large',g('OR',c('pageType','equals','product'),c('deviceType','equals','mobile'),c('visitorType','equals','new'),c('locale','equals','en-US'),g('AND',c('cartItems','at_least',2),c('locale','equals','pt-BR'),c('deviceType','equals','tablet')),g('AND',c('cartItems','at_most',1),c('locale','equals','en-GB'),c('pageType','equals','checkout'),c('deviceType','equals','desktop'))));
 const start=performance.now();assert.deepEqual(planTestVisitors(many).untested,[]);assert.ok(performance.now()-start<3000);
});

test('missing fixtures are not instructions to omit built-in Target categories',()=>{
 const d=createDraft('Returning desktop visitors',g('AND',c('visitorType','equals','returning'),c('deviceType','equals','desktop')));
 const text=buildWorksheet(d);assert.match(text,/not instructions to omit a built-in Adobe Target category/);assert.match(text,/which cases can be reproduced/);assert.match(text,/documented reason it cannot be reproduced/);assert.match(text,/completed the Section 3 checks/);
});
