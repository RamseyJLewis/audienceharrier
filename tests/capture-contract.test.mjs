import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {CONTRACT_SCHEMA,LIMITS,parseContract,openCapture} from '../proposed/capture-contract.mjs';
import {evaluateDraft,createDraft} from '../demo/core.mjs';
import {capabilities,statusLabels} from '../demo/capabilities.mjs';
import {previewFiles} from '../scripts/build-preview.mjs';
const NOW=1_800_000_000_000,DAY=86_400_000,origin='https://shop.synthetic.invalid';
const contract=(change={})=>({schema:CONTRACT_SCHEMA,environment:'synthetic',origin,approvedAt:NOW-DAY,expiresAt:NOW+DAY,
 signals:{pageType:{parameter:'page.template',values:{PDP:'product',Home:'homepage'}},cartItems:{parameter:'cartCount'}},...change});
const request=(change={})=>({origin,documentId:'doc-1',topLevel:true,userGesture:true,consent:'granted',...change});
const page=(change={})=>({origin,documentId:'doc-1',topLevel:true,consent:'granted',...change});
const clock=()=>{const c={w:NOW,m:0,wall:()=>c.w,monotonic:()=>c.m};return c;};
const open=(c=clock())=>openCapture(contract(),request(),c);
test('contracts accept only current, synthetic, exact-origin, catalog-only definitions',()=>{
 assert.equal(parseContract(contract(),NOW).rules.size,2);
 for(const change of [{environment:'production'},{schema:'harrier-capture-contract/1'},{origin:'https://www.adobe.com'},{origin:'https://shop.synthetic.invalid.example.com'},
  {origin:origin+'/path'},{origin:'http://shop.synthetic.invalid'},{origin:'https://*.invalid'},{origin:'https://user@shop.synthetic.invalid'},{origin:origin+':8443'},{origin:'null'},
  {expiresAt:NOW},{approvedAt:NOW+1},{expiresAt:NOW+LIMITS.contractDays*DAY},{expiresAt:NaN},
  {signals:{}},{signals:{email:{parameter:'x'}}},{extra:true}])assert.throws(()=>parseContract(contract(change),NOW),Error,JSON.stringify(change));
});
test('identifier-like, duplicate and malformed parameters are refused',()=>{
 for(const parameter of ['userId','user_id','customer.email','mbox3rdPartyId','mboxPC','profile.tier','sessionToken','ECID','page url','','__proto__','a'.repeat(65)])
  assert.throws(()=>parseContract(contract({signals:{cartItems:{parameter}}}),NOW),Error,parameter);
 assert.throws(()=>parseContract(contract({signals:{pageType:{parameter:'p',values:{a:'product'}},locale:{parameter:'p',values:{a:'en-US'}}}}),NOW),/only one signal/);
 for(const values of [{},{PDP:'account'},{'':'product'},Object.fromEntries(Array.from({length:13},(_,i)=>['v'+i,'product']))])
  assert.throws(()=>parseContract(contract({signals:{pageType:{parameter:'p',values}}}),NOW));
});
test('capture needs the exact origin, top-level page, user gesture and consent',()=>{
 for(const [change,code] of [[{origin:'https://other.invalid'},'origin-mismatch'],[{topLevel:false},'not-top-level'],[{userGesture:'yes'},'no-user-gesture'],
  [{consent:'unknown'},'no-consent'],[{documentId:''},'request-invalid'],[{tabTitle:'x'},'request-invalid']])
  assert.deepEqual(openCapture(contract(),request(change),clock()),{ok:false,code});
 assert.equal(openCapture(contract({environment:'production'}),request(),clock()).code,'contract-invalid');
});
test('only mapped catalog values survive, and they work in the rule engine',()=>{
 const session=open();assert.deepEqual(session.parameters,['page.template','cartCount']);
 const preview=session.capture({'page.template':'PDP',cartCount:2},page());
 assert.deepEqual(preview,{ok:true,signals:{pageType:'product',cartItems:2},omitted:{}});
 const released=session.release(true,page());assert.equal(released.ok,true);assert.equal(released.source,'synthetic-contract');
 const draft=createDraft('Product with items',{kind:'group',logic:'AND',children:[{kind:'condition',signal:'pageType',operator:'equals',value:'product'},{kind:'condition',signal:'cartItems',operator:'at_least',value:1}]});
 assert.equal(evaluateDraft(draft,released.signals),'match');
});
test('unlisted values become unknown and never appear in any output',()=>{
 const secret='person@example.invalid';
 for(const cartCount of [6,'2',1.5,null,secret]){
  const result=open().capture({'page.template':secret,cartCount},page());
  assert.deepEqual(result,{ok:true,signals:{},omitted:{pageType:'not-in-contract',cartItems:'not-in-contract'}});
  assert.ok(!JSON.stringify(result).includes(secret));
 }
 assert.deepEqual(open().capture({},page()).omitted,{pageType:'missing',cartItems:'missing'});
 assert.equal(open().capture({'page.template':'pdp'},page()).omitted.pageType,'not-in-contract');
});
test('over-collection, getters and hostile objects end the session without running page code',()=>{
 let ran=false;
 const hostile=new Proxy({}, {ownKeys(){throw Error('person@example.invalid');}});
 for(const raw of [{'page.template':'PDP',cookie:'x'},{get cartCount(){ran=true;return 1;}},Object.create({cartCount:1}),[],null,'PDP',hostile]){
  const session=open(),result=session.capture(raw,page());
  assert.deepEqual(result,{ok:false,code:'unexpected-or-unsafe-field'});
  assert.equal(session.capture({},page()).code,'session-closed');
 }
 assert.equal(ran,false);
});
test('sessions are single use and end on navigation, timeout, expiry, refusal or discard',()=>{
 const start=()=>{const c=clock(),s=open(c);return {c,s};};
 let {c,s}=start();assert.equal(s.capture({},page({documentId:'doc-2'})).code,'page-changed');assert.equal(s.capture({},page()).code,'session-closed');
 ({c,s}=start());c.m=LIMITS.sessionMs;assert.equal(s.capture({},page()).code,'session-expired');
 ({c,s}=start());s.capture({cartCount:1},page());c.w=NOW+DAY;assert.equal(s.release(true,page()).code,'contract-expired');
 ({c,s}=start());s.capture({cartCount:1},page());assert.equal(s.release(true,page({documentId:'doc-2'})).code,'page-changed');assert.equal(s.release(true,page()).code,'session-closed');
 ({c,s}=start());s.capture({cartCount:1},page());assert.equal(s.release('yes',page()).code,'not-confirmed');
 ({c,s}=start());s.capture({cartCount:1},page());assert.equal(s.capture({cartCount:2},page()).code,'out-of-order');assert.equal(s.release(true,page()).code,'session-closed');
 ({c,s}=start());assert.equal(s.release(true,page()).code,'out-of-order');
 ({c,s}=start());s.capture({cartCount:1},page());s.release(true,page());assert.equal(s.release(true,page()).code,'session-closed');
 ({c,s}=start());s.capture({cartCount:1},page());s.discard();assert.equal(s.release(true,page()).code,'session-closed');
});
test('a clock that rolls back, fails or is not a number ends the session at either step',()=>{
 // Reported in review: both steps used to succeed after the clocks ran backwards.
 const faults={
  'both clocks far back':c=>{c.w=0;c.m=-1_000_000;},
  'wall clock back, still inside the contract':c=>{c.w-=1;},
  'monotonic clock back':c=>{c.m-=1;},
  'wall clock not a number':c=>{c.w=NaN;},
  'wall clock infinite':c=>{c.w=-Infinity;},
  'monotonic clock not a number':c=>{c.m=NaN;},
  'monotonic clock infinite':c=>{c.m=-Infinity;},
  'monotonic clock as text':c=>{c.m='5';},
  'wall clock throws':c=>{c.wall=()=>{throw Error('x');};},
  'monotonic clock throws':c=>{c.monotonic=()=>{throw Error('x');};}
 };
 for(const [name,breakClock] of Object.entries(faults)){
  let c=clock(),s=open(c);breakClock(c);
  assert.deepEqual(s.capture({cartCount:1},page()),{ok:false,code:'clock-invalid'},name);
  c=clock();s=open(c);assert.equal(s.capture({cartCount:1},page()).ok,true);breakClock(c);
  assert.deepEqual(s.release(true,page()),{ok:false,code:'clock-invalid'},name);
  assert.equal(s.release(true,page()).code,'session-closed',name);
 }
 // The baseline moves forward: going back to the opening time after capture is a rollback.
 const c=clock(),s=open(c);c.m=500;c.w+=500;s.capture({cartCount:1},page());c.m=100;
 assert.equal(s.release(true,page()).code,'clock-invalid');
 for(const broken of [{wall:()=>NaN,monotonic:()=>0},{wall:()=>NOW,monotonic:()=>NaN},{wall:()=>NOW,monotonic:()=>{throw Error('x');}},{}])
  assert.equal(openCapture(contract(),request(),broken).code,'clock-invalid');
});
test('origin, document, top-level status and consent are rechecked at capture and release',()=>{
 const changes=[[{origin:'https://other.invalid'},'origin-mismatch'],[{documentId:'doc-2'},'page-changed'],[{topLevel:false},'not-top-level'],
  [{consent:'revoked'},'consent-withdrawn'],[{consent:undefined},'consent-withdrawn'],[{extra:1},'context-invalid']];
 for(const [change,code] of changes){
  let s=open();assert.equal(s.capture({cartCount:1},page(change)).code,code);assert.equal(s.capture({},page()).code,'session-closed');
  s=open();assert.equal(s.capture({cartCount:1},page()).ok,true);
  assert.equal(s.release(true,page(change)).code,code);assert.equal(s.release(true,page()).code,'session-closed');
 }
 for(const missing of [undefined,null,'doc-1',{documentId:'doc-1'}])assert.equal(open().capture({cartCount:1},missing).code,'context-invalid');
});
test('the proposed policy uses no browser, storage or network API and is not packaged',async()=>{
 const code=(await readFile(new URL('../proposed/capture-contract.mjs',import.meta.url),'utf8')).replace(/^\s*\/\/.*$/gm,'');
 assert.doesNotMatch(code,/\b(document|window|globalThis|navigator|location|chrome|browser|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|eval|Function|console|Date)\b\s*[.(]/);
 assert.deepEqual([...code.matchAll(/from '([^']+)'/g)].map(m=>m[1]),['../demo/core.mjs','../demo/parameter-names.mjs']);
 assert.ok(previewFiles.every(([source])=>source.startsWith('demo/')));
});
test('every verified capability names existing tests, and vendor work is never called verified',async()=>{
 for(const {name,status,evidence} of capabilities){
  assert.ok(Object.hasOwn(statusLabels,status),name);
  assert.equal(evidence.length>0,status!=='not-built',name);
  for(const file of evidence)await access(new URL('../'+file,import.meta.url));
  if(/Adobe|at\.js|capture|extension/i.test(name))assert.notEqual(status,'verified',name);
 }
});
