import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createDraft} from '../demo/core.mjs';
import {MAX_DRAFT_BYTES,examples,readDraftFile} from '../demo/drafts.mjs';
const bytes=text=>new TextEncoder().encode(text).buffer;
const good=createDraft('Visiteurs récurrents',examples[4].tree);
test('an exported draft reopens unchanged, with or without a byte-order mark',()=>{
 const text=JSON.stringify(good,null,2);
 assert.deepEqual(readDraftFile(bytes(text)),good);assert.deepEqual(readDraftFile(bytes('\ufeff'+text)),good);
});
test('other files are refused without repeating their contents',()=>{
 const secret='person@example.invalid';
 const files=[secret,'{"name":"'+secret,'null','[]','"'+secret+'"',JSON.stringify({...good,email:secret}),JSON.stringify({...good,schema:'harrier-audience-draft/1'}),
  JSON.stringify({...good,vendorCompatibility:'verified'}),JSON.stringify(good).replace('"name"','"__proto__"'),
  JSON.stringify({...good,tree:{kind:'group',logic:'AND',children:[{kind:'condition',signal:'pageType',operator:'equals',value:secret}]}})];
 for(const text of files)assert.throws(()=>readDraftFile(bytes(text)),error=>!error.message.includes(secret)&&error.message.length>0,text);
});
test('empty, oversized, badly encoded and non-binary input is refused',()=>{
 assert.throws(()=>readDraftFile(new ArrayBuffer(0)),/empty/);
 assert.throws(()=>readDraftFile(new ArrayBuffer(MAX_DRAFT_BYTES+1)),/64 KB/);
 assert.throws(()=>readDraftFile(new Uint8Array([0x7b,0xff,0x7d]).buffer),/not valid JSON/);
 assert.throws(()=>readDraftFile(JSON.stringify(good)),/empty/);
 assert.throws(()=>readDraftFile(bytes('['.repeat(60_000))),/not valid JSON/);
});
test('examples are valid drafts and match the scenario library exactly',async()=>{
 const {scenarios}=JSON.parse(await readFile(new URL('../fixtures/signal-scenarios.json',import.meta.url),'utf8'));
 assert.deepEqual(examples.map(({id,name,tree})=>({id,name,tree})),scenarios.map(({id,name,tree})=>({id,name,tree})));
 for(const {name,tree} of examples)createDraft(name,tree);
});
