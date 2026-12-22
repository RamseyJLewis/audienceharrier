import test from 'node:test';
import assert from 'node:assert/strict';
import {createDraft,explainDraft,evaluateDraft,fixtures} from '../demo/core.mjs';
const c=(signal,operator,value)=>({kind:'condition',signal,operator,value});
const g=(logic,...children)=>({kind:'group',logic,children});
test('nested explanation includes outcomes, deterministic paths, observed fixture values and missing reasons',()=>{
 const d=createDraft('Synthetic',g('OR',g('AND',c('visitorType','equals','returning'),c('deviceType','equals','desktop')),g('AND',c('deviceType','equals','mobile'),c('cartItems','at_least',2))));
 const r=explainDraft(d,fixtures.incomplete);
 assert.equal(r.schema,'harrier-audience-eligibility/1');assert.equal(r.outcome,'unknown');
 assert.equal(r.tree.children[0].outcome,'no-match');assert.equal(r.tree.children[1].outcome,'unknown');
 const absent=r.tree.children[1].children[1];assert.equal(absent.path,'2.2');assert.equal(absent.observed,null);assert.equal(absent.expected,2);assert.match(absent.reason,/absent/);
 assert.equal(r.tree.children[1].children[0].observed,'mobile');assert.equal(r.tree.children[1].children[0].outcome,'match');
 for(const fixture of Object.values(fixtures))assert.equal(explainDraft(d,fixture).outcome,evaluateDraft(d,fixture));
});
test('negation of missing values stays unknown; trace rejects arbitrary data/accessors',()=>{
 const d=createDraft('Synthetic',g('AND',c('visitorType','not_equals','returning')));
 assert.equal(explainDraft(d,{}).tree.children[0].outcome,'unknown');
 assert.equal(explainDraft(d,{visitorType:'new'}).outcome,'match');
 assert.throws(()=>explainDraft(d,{visitorType:'new',ecid:'private'}));
 let invoked=false;assert.throws(()=>explainDraft(d,{get visitorType(){invoked=true;return 'new'}}));assert.equal(invoked,false);
});
