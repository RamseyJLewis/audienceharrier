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
 const r=reviewMapping(range);assert.equal(r.schema,'harrier-adobe-review/2');
 assert.deepEqual(r.groupRisks.map(({path,signal,code})=>({path,signal,code})),[{path:'1',signal:'cartItems',code:'same-parameter-and'}]);
 assert.match(r.groupRisks[0].note,/custom expressions/);assert.equal(r.apiReady,false);
 const choices=draft({kind:'group',logic:'OR',children:[condition('pageType','equals','product'),condition('pageType','equals','homepage')]});
 assert.equal(reviewMapping(choices).groupRisks.length,0);
 const nested=draft(condition('pageType','not_equals','checkout'),{kind:'group',logic:'OR',children:[condition('pageType','equals','product'),condition('pageType','equals','homepage')]});
 assert.deepEqual(reviewMapping(nested).groupRisks.map(x=>[x.path,x.signal]),[['root','pageType']]);
});
