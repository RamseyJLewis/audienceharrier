import test from 'node:test';import assert from 'node:assert/strict';import {buildDraft,createDraft,parseDraft,evaluateDraft,fixtures,catalog} from '../demo/core.mjs';
const condition=(signal,operator,value)=>({kind:'condition',signal,operator,value});
const group=(logic,...children)=>({kind:'group',logic,children});
const r={signal:'pageType',operator:'equals',value:'product'};
test('flat draft compatibility wrapper emits versioned neutral AST with unverified vendor mapping',()=>{
 const d=buildDraft(' Sample ','AND',[r,{signal:'deviceType',operator:'not_equals',value:'desktop'}]);
 assert.equal(d.name,'Sample');assert.equal(d.tree.children.length,2);assert.equal(d.schema,'harrier-audience-draft/2');assert.equal(d.vendorCompatibility,'unverified');assert.equal(d.source,'synthetic-fixture');
 assert.deepEqual(parseDraft(JSON.parse(JSON.stringify(d))),d);
});
test('nested groups preserve precedence and allow type-specific numeric operators',()=>{
 const d=createDraft('Returning desktop or engaged mobile',group('OR',group('AND',condition('visitorType','equals','returning'),condition('deviceType','equals','desktop')),group('AND',condition('deviceType','equals','mobile'),condition('cartItems','at_least',2))));
 assert.equal(evaluateDraft(d,fixtures.returningDesktop),'match');assert.equal(evaluateDraft(d,fixtures.mobileNew),'no-match');assert.equal(evaluateDraft(d,fixtures.incomplete),'unknown');
 assert.equal(evaluateDraft(d,{deviceType:'mobile',cartItems:3,visitorType:'new'}),'match');
});
test('three-valued logic does not turn missing data into a match on not-equals',()=>{
 const missing=condition('visitorType','not_equals','returning'),mobile=condition('deviceType','equals','mobile'),desktop=condition('deviceType','equals','desktop');
 for(const [tree,expected] of [[group('AND',missing,mobile),'unknown'],[group('OR',missing,mobile),'match'],[group('AND',missing,desktop),'no-match'],[group('OR',missing,desktop),'unknown']])assert.equal(evaluateDraft(createDraft('x',tree),{deviceType:'mobile'}),expected);
});
test('invalid types, duplicate siblings, unsupported fields and out-of-range input are rejected',()=>{
 for(const args of [['','AND',[r]],['x','X',[r]],['x','OR',[r,r]],['x','AND',[{...r,value:'secret'}]],['x','AND',[{...r,signal:'constructor'}]],['x','AND',[]],['x','AND',Array(13).fill(r)],['x','AND',[{...r,cookie:'private'}]],['x','AND',[{signal:'cartItems',operator:'equals',value:'2'}]],['x','AND',[{signal:'locale',operator:'at_least',value:'en-US'}]]])assert.throws(()=>buildDraft(...args));
 assert.throws(()=>evaluateDraft(buildDraft('x','AND',[r]),{pageType:'product',profileId:'not-supported'}));assert.throws(()=>evaluateDraft(buildDraft('x','AND',[r]),{pageType:'private'}));
});
test('group depth, count, cycles, empty groups and unsafe accessors are rejected',()=>{
 const c=condition('pageType','equals','product');
 for(const x of [group('AND'),group('AND',group('AND',group('AND',group('AND',c)))),group('AND',...Array.from({length:6},(_,i)=>group('AND',condition('cartItems','equals',i))))])assert.throws(()=>createDraft('x',x));
 const cycle=group('AND',c);cycle.children.push(cycle);assert.throws(()=>createDraft('x',cycle));
 let read=false;const unsafe={kind:'condition',signal:'pageType',operator:'equals',get value(){read=true;return 'product';}};assert.throws(()=>createDraft('x',group('AND',unsafe)));assert.equal(read,false);
 const sparse=[];sparse.length=1;assert.throws(()=>createDraft('x',{kind:'group',logic:'AND',children:sparse}));
});
test('catalog values cannot be mutated and neutral draft rejects claimed vendor compatibility',()=>{
 assert.throws(()=>catalog.pageType.values.push('private'));const d=buildDraft('x','AND',[r]);assert.throws(()=>parseDraft({...d,vendorCompatibility:'verified'}));assert.throws(()=>parseDraft({...d,schema:'harrier-audience-draft/1'}));
});
test('names that could disguise an export are rejected while ordinary scripts and emoji are kept',()=>{
 for(const name of ['a\u202eb','a\u2066b','a\u200fb','a\u2028b','a\ufeffb','a\ud800','a\u0085b','a\u0000b'])assert.throws(()=>buildDraft(name,'AND',[r]),/audience name/);
 for(const name of ['Visiteurs récurrents','戻り顧客','عملاء عائدون','می‌خواهم','Family 👨‍👩‍👧'])assert.equal(buildDraft(name,'AND',[r]).name,name);
});
test('an empty nested group explains what to fix',()=>assert.throws(()=>createDraft('x',group('AND',condition('pageType','equals','product'),group('OR'))),/at least one condition or group/));
