import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,createDraft,evaluateDraft,parseDraft} from '../demo/core.mjs';
import {reviewMapping} from '../demo/mapping-review.mjs';
const make=(signal,operator,value)=>createDraft('Synthetic contract',{kind:'group',logic:'AND',children:[{kind:'condition',signal,operator,value}]});
const expected=(op,actual,target)=>{
 switch(op){case 'equals':return actual===target;case 'not_equals':return actual!==target;case 'at_least':return actual>=target;case 'at_most':return actual<=target;default:throw Error('unsupported fixture operator');}
};
test('all 12 neutral signal/operator pairs retain missing-value and mapping restrictions',()=>{
 let pairs=0,comparisons=0;
 for(const [signal,definition] of Object.entries(catalog))for(const op of definition.operators){
  pairs++;
  for(const value of definition.values){
   const d=make(signal,op,value),review=reviewMapping(d);
   assert.equal(review.apiReady,false);assert.equal(review.scope,'documentation-only');
   assert.equal(review.conditions.length,1);assert.equal(review.conditions[0].signal,signal);assert.equal(review.conditions[0].operator,op);
   assert.equal(review.conditions[0].status,signal==='visitorType'&&op==='equals'?'documented-concept':'requires-site-contract');
   assert.equal(evaluateDraft(d,{}),'unknown');
   assert.deepEqual(parseDraft(JSON.parse(JSON.stringify(d))),d);
   for(const actual of definition.values){comparisons++;assert.equal(evaluateDraft(d,{[signal]:actual}),expected(op,actual,value)?'match':'no-match');}
  }
 }
 assert.equal(pairs,12);assert.equal(comparisons,206);
});
test('synthetic evaluation refuses arbitrary IDs, browser data, and unsupported values',()=>{
 const d=make('pageType','equals','product');
 for(const fixture of [
  {pageType:'product',url:'https://example.invalid/?email=fixture'},
  {pageType:'product',cookie:'fixture'}, {pageType:'product',ecid:'fixture'},
  {pageType:'product',dataLayer:{}},{pageType:'product',hiddenInput:'fixture'},
  {pageType:'unapproved-value'}, {cartItems:6}, {cartItems:'2'}
 ])assert.throws(()=>evaluateDraft(d,fixture));
 let invoked=false;const getter={get pageType(){invoked=true;return 'product';}};
 assert.throws(()=>evaluateDraft(d,getter));assert.equal(invoked,false);
});
