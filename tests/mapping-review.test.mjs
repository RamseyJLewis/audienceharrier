import test from 'node:test';
import assert from 'node:assert/strict';
import {createDraft} from '../demo/core.mjs';
import {reviewMapping} from '../demo/mapping-review.mjs';
const condition=(signal,operator,value)=>({kind:'condition',signal,operator,value});
const draft=(...children)=>createDraft('Mapping fixture',{kind:'group',logic:'AND',children});
test('documented visitor concept remains advisory; no API request is emitted',()=>{
 const review=reviewMapping(draft(condition('visitorType','equals','returning')));
 assert.equal(review.apiReady,false);assert.equal(review.scope,'documentation-only');assert.equal(review.conditions[0].status,'documented-concept');assert.equal(review.conditions[0].category,'Visitor Profile');assert.ok(!('targetRule' in review));
});
test('nested signal mapping remains site-contract-dependent, preserving numeric and negation cautions',()=>{
 const value=draft(condition('visitorType','not_equals','new'),{kind:'group',logic:'OR',children:[condition('deviceType','equals','tablet'),condition('pageType','equals','product'),condition('locale','equals','pt-BR'),condition('cartItems','at_least',2)]});
 const review=reviewMapping(value);
 assert.deepEqual(review.conditions.map(c=>c.path),['1','2.1','2.2','2.3','2.4']);assert.ok(review.conditions.every(c=>c.status==='requires-site-contract'));assert.match(review.conditions[0].note,/absent values/);assert.match(review.conditions[4].note,/numeric comparison/);assert.equal(review.apiReady,false);
 assert.throws(()=>reviewMapping({...value,vendorCompatibility:'verified'}));
});

test('same-parameter AND is explicitly flagged at the group boundary; OR-only alternatives are not',()=>{
 const range=draft({kind:'group',logic:'AND',children:[condition('cartItems','at_least',1),condition('cartItems','at_most',3)]});
 const r=reviewMapping(range);assert.equal(r.schema,'harrier-adobe-review/3');
 assert.deepEqual(r.groupRisks.map(({path,signal,code})=>({path,signal,code})),[{path:'1',signal:'cartItems',code:'same-parameter-and'}]);
 assert.match(r.groupRisks[0].note,/custom expressions/);assert.equal(r.apiReady,false);
 const choices=draft({kind:'group',logic:'OR',children:[condition('pageType','equals','product'),condition('pageType','equals','homepage')]});
 assert.equal(reviewMapping(choices).groupRisks.length,0);
 const nested=draft(condition('pageType','not_equals','checkout'),{kind:'group',logic:'OR',children:[condition('pageType','equals','product'),condition('pageType','equals','homepage')]});
 assert.deepEqual(reviewMapping(nested).groupRisks.map(x=>[x.path,x.signal]),[['root','pageType']]);
});

const risks=tree=>reviewMapping(createDraft('Risk fixture',tree)).groupRisks.map(r=>[r.path,r.signal,r.code]);
const group=(logic,...children)=>({kind:'group',logic,children});
test('OR across different signals is flagged because the documented category default is AND',()=>{
 assert.deepEqual(risks(group('OR',condition('visitorType','equals','returning'),condition('pageType','equals','checkout'))),[['root','pageType, visitorType','cross-signal-or']]);
 assert.deepEqual(risks(group('AND',condition('locale','equals','en-US'),group('OR',condition('visitorType','equals','returning'),condition('deviceType','equals','tablet')))),[['2','deviceType, visitorType','cross-signal-or']]);
 assert.deepEqual(risks(group('AND',condition('visitorType','equals','returning'),condition('pageType','equals','checkout'))),[]);
});
test('OR over one signal is flagged only when an operator other than equals is involved',()=>{
 assert.deepEqual(risks(group('OR',condition('pageType','equals','product'),condition('pageType','equals','homepage'))),[]);
 assert.deepEqual(risks(group('OR',condition('pageType','not_equals','product'),condition('pageType','not_equals','homepage'))),[['root','pageType','same-parameter-or-operators']]);
 assert.deepEqual(risks(group('OR',condition('cartItems','at_most',0),condition('cartItems','at_least',4))),[['root','cartItems','same-parameter-or-operators']]);
});
test('candidate evaluators are named only for custom parameters, and desktop has an explicit caution',()=>{
 const {conditions}=reviewMapping(draft(condition('cartItems','at_least',2),condition('visitorType','equals','new'),condition('deviceType','equals','desktop'),condition('deviceType','equals','tablet')));
 assert.deepEqual(conditions.map(c=>c.candidateEvaluator),['Is greater than or equal to',null,null,null]);
 assert.match(conditions[2].note,/no desktop option/);assert.doesNotMatch(conditions[3].note,/no desktop option/);
});
