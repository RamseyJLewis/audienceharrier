import test from 'node:test';
import assert from 'node:assert/strict';
import {createDraft} from '../demo/core.mjs';
import {examples,readSavedFile} from '../demo/drafts.mjs';
import {TERMS_SCHEMA,emptyTerms,parseTerms,siteTerm} from '../demo/site-terms.mjs';
import {buildWorksheet,reviewWorksheet} from '../demo/worksheet.mjs';
const make=terms=>({schema:TERMS_SCHEMA,source:'entered-by-hand',terms});
const page=(values,parameter='page.template')=>make({pageType:{parameter,values}});
const full=make({pageType:{parameter:'page.template',values:{product:'PDP',homepage:'Home',checkout:'Checkout'}},locale:{parameter:'siteLocale',values:{'en-US':'us_en','en-GB':'uk_en','pt-BR':'br_pt'}},cartItems:{parameter:'cartCount'}});
const example=id=>{const e=examples.find(x=>x.id===id);return createDraft(e.name,e.tree);};
test('site names round-trip, may be partial, and stay separate from drafts',()=>{
 assert.deepEqual(parseTerms(JSON.parse(JSON.stringify(full))),full);assert.deepEqual(emptyTerms().terms,{});
 assert.deepEqual(parseTerms(page({product:'PDP'})),page({product:'PDP'}));
 const bytes=v=>new TextEncoder().encode(JSON.stringify(v)).buffer;
 assert.equal(readSavedFile(bytes(full)).kind,'terms');assert.equal(readSavedFile(bytes(example('cart-range'))).kind,'draft');
 assert.throws(()=>readSavedFile(bytes({...example('cart-range'),terms:full.terms})));
});
test('personal data, identifiers and unclear values are refused without being repeated',()=>{
 const refused=[page({product:'person@example.invalid'}),page({product:'https://x.invalid'}),page({product:'+1 (555) 010-9999'}),page({product:'PDP'},'userId'),page({product:'PDP'},'profile.tier'),
  page({product:'a\u202eb'}),page({product:''}),page({product:' PDP'}),page({product:'x'.repeat(65)}),page({product:7}),page({account:'x'}),make({visitorType:{parameter:'p',values:{}}}),
  make({cartItems:{parameter:'cartCount',values:{}}}),make({pageType:{parameter:'same',values:{}},cartItems:{parameter:'Same'}}),{...full,source:'captured'},{...full,extra:1}];
 for(const value of refused)assert.throws(()=>parseTerms(value),e=>!/example\.invalid|x\.invalid|9999/.test(e.message),JSON.stringify(value));
});
test('values Target might treat as equal cannot stand for different things',()=>{
 for(const pair of [['Shop','shop'],['1','1.0'],['045','45']])assert.throws(()=>parseTerms(page({product:pair[0],homepage:pair[1]})),/too alike to tell apart/);
 parseTerms(page({product:'1',homepage:'2'}));
});
test('look-alike values are refused in every encoding reported in review',()=>{
 const pairs={'accent encoding':['caf\u00e9','cafe\u0301'],'full width':['\uff50\uff52\uff4f\uff44\uff55\uff43\uff54','product'],'full-width digits':['\uff11\uff12','12'],'case and accent':['CAF\u00c9','cafe\u0301'],
  'sharp s':['stra\u00dfe','STRASSE'],'ligature':['\ufb01lter','filter'],'inner spacing':['Product  page','Product page'],'no-break space':['Product\u00a0page','Product page'],'hidden joiner':['pro\u200dduct','product'],'soft hyphen':['pro\u00adduct','product'],'exponent':['1e2','100']};
 for(const [name,[a,b]] of Object.entries(pairs))assert.throws(()=>parseTerms(page({product:a,homepage:b})),/too alike/,name);
 // Different words stay allowed, and a value is kept exactly as typed.
 assert.equal(parseTerms(page({product:'cafe\u0301',homepage:'cafe'})).terms.pageType.values.product,'cafe\u0301');
 assert.throws(()=>parseTerms(page({product:'\u200d'})),/plain characters/);
 assert.throws(()=>parseTerms(page({product:'person\uff20example.invalid'})),/address/);
});
test('a person name cannot be detected, so the worksheet asks a person to check',()=>{
 const text=buildWorksheet(example('exclude-checkout'),page({checkout:'Checkout',product:'Jane Example'}));
 assert.match(text,/- \[ \] A person read every site name and value above.*obvious patterns only/);
});
test('sign-off stays blocked while a needed site name is missing',()=>{
 const signOff=/- \[ \] Every test visitor got its expected result/,draft=example('nested-precedence');
 const partial=structuredClone(full);delete partial.terms.pageType.values.homepage;
 const unnamed=structuredClone(full);delete unnamed.terms.locale;
 for(const [name,value,count] of [['empty',emptyTerms(),2],['one test value missing',partial,1],['one parameter missing',unnamed,1]]){
  const review=reviewWorksheet(draft,value),text=buildWorksheet(draft,value);
  assert.equal(review.plan.readyForSignOff,true,name);assert.equal(review.readyForSignOff,false,name);assert.equal(review.gaps.length,count,name);
  assert.match(text,/Do not sign off yet[\s\S]*Some site names are missing/,name);assert.doesNotMatch(text,signOff,name);
 }
 assert.equal(reviewWorksheet(draft,full).readyForSignOff,true);assert.match(buildWorksheet(draft,full),signOff);
 // Built-in categories need no names.
 assert.equal(reviewWorksheet(example('returning-desktop')).readyForSignOff,true);
});
test('values needed only by missing-signal rows count as gaps',()=>{
 for(const e of examples){
  const draft=createDraft(e.name,e.tree),{plan}=reviewWorksheet(draft);
  for(const row of plan.missing)for(const [signal,value] of Object.entries(row.visitor)){
   if(!full.terms[signal]?.values)continue;
   const value2=structuredClone(full);delete value2.terms[signal].values[value];
   const {gaps,readyForSignOff}=reviewWorksheet(draft,value2);
   assert.ok(gaps.some(g=>g.endsWith('site value for '+value)),e.id+' '+value);assert.equal(readyForSignOff,false);
  }
 }
});
test('lookup distinguishes missing parameters, missing values and numbers',()=>{
 assert.deepEqual(siteTerm(full,'pageType','product'),{parameter:'page.template',value:'PDP'});
 assert.deepEqual(siteTerm(page({}),'pageType','product'),{parameter:'page.template',value:null});
 assert.equal(siteTerm(emptyTerms(),'pageType','product'),null);assert.deepEqual(siteTerm(full,'cartItems',0),{parameter:'cartCount',value:'0'});
});
test('the worksheet uses entered names and says they are unchecked',()=>{
 const text=buildWorksheet(example('nested-precedence'),full);
 assert.match(text,/\| 1 \| Page type is product \| Custom parameter \| Equals \| page\\\.template \| PDP \|/);
 assert.match(text,/Page type \(page\\\.template\)/);assert.match(text,/product \(send PDP\)/);assert.match(text,/has not checked them/);
 assert.match(text,/\| 2\.1 \|.*Built-in category \| Built-in category/);assert.doesNotMatch(text,/Still to enter|Not entered|undefined|null/);
});
test('the worksheet lists every name still missing, including values only test visitors need',()=>{
 assert.match(buildWorksheet(example('nested-precedence')),/Still to enter\. Page type: parameter name and values\.\n- \[ \] Still to enter\. Locale: parameter name and values/);
 const text=buildWorksheet(example('exclude-checkout'),page({checkout:'Checkout'}));
 assert.match(text,/Still to enter\. Page type: site value for product/);assert.doesNotMatch(text,/site value for checkout/);assert.match(text,/product \(site value not entered\)/);
});
test('a site value cannot add Markdown, HTML or table cells',()=>{
 const text=buildWorksheet(example('exclude-checkout'),page({checkout:'<b>|`x`',product:'PDP'}));
 assert.ok(text.includes('\\<b\\>\\|\\`x\\`'));assert.ok(!text.includes('<b>|'));
});
