import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorkHistory} from '../demo/work-history.mjs';
const A={name:'A'},B={name:'B'},B2={name:'B edited'},C={name:'C'},NAMES={terms:'x'};
test('a second load reports the unsaved version it would lose',()=>{
 const h=createWorkHistory();h.markSaved('rules',B);
 assert.equal(h.lostByLoading('rules',A),null);h.keep('rules',A);
 assert.equal(h.lostByLoading('rules',B),null,'an untouched example can be replaced');
 assert.deepEqual(h.lostByLoading('rules',B2),A);assert.deepEqual(h.slot('rules').state,A,'asking changes nothing');
 h.keep('rules',B2);assert.deepEqual(h.slot('rules').state,B2);
});
test('untouched examples never push out unsaved work',()=>{
 const h=createWorkHistory();h.markSaved('rules',B);h.markSaved('rules',C);
 h.keep('rules',A);h.keep('rules',B);h.keep('rules',C);
 assert.deepEqual(h.swap('rules',C),A);assert.equal(h.slot('rules').showingLoaded,false);assert.deepEqual(h.swap('rules',A),C);
});
test('rules and site names have separate histories',()=>{
 const h=createWorkHistory();h.keep('rules',A);
 assert.equal(h.lostByLoading('site names',NAMES),null);h.keep('site names',NAMES);
 assert.deepEqual(h.slot('rules').state,A);assert.deepEqual(h.slot('site names').state,NAMES);
});
test('a prepared download stays unsaved until it is confirmed',()=>{
 const h=createWorkHistory();h.prepare('rules',A);
 assert.equal(h.hasUnsaved({rules:A}),true);assert.equal(h.awaitsConfirmation('rules',A),true);
 assert.equal(h.awaitsConfirmation('rules',B),false,'edited since the export');
 h.confirm('rules');assert.equal(h.hasUnsaved({rules:A}),false);assert.equal(h.hasUnsaved({rules:B}),true);assert.equal(h.awaitsConfirmation('rules',A),false);
 h.confirm('site names');assert.equal(h.isSaved('site names',NAMES),false);
});
test('the hidden version counts as unsaved work',()=>{
 const h=createWorkHistory();h.markSaved('rules',B);h.keep('rules',A);assert.equal(h.hasUnsaved({rules:B}),true);
 h.markSaved('rules',A);assert.equal(h.hasUnsaved({rules:B}),false);
});
