import test from 'node:test';
import assert from 'node:assert/strict';
import {createDraft} from '../demo/core.mjs';
import {examples,readSavedFile} from '../demo/drafts.mjs';
import {TERMS_SCHEMA,emptyTerms,parseTerms,siteTerm} from '../demo/site-terms.mjs';
import {buildWorksheet} from '../demo/worksheet.mjs';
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
 for(const pair of [['Shop','shop'],['1','1.0'],['045','45']])assert.throws(()=>parseTerms(page({product:pair[0],homepage:pair[1]})),/could not tell them apart/);
 parseTerms(page({product:'1',homepage:'2'}));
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
 assert.match(buildWorksheet(example('nested-precedence')),/Still to enter\. Page type: parameter name\.\n- \[ \] Still to enter\. Locale: parameter name/);
 const text=buildWorksheet(example('exclude-checkout'),page({checkout:'Checkout'}));
 assert.match(text,/Still to enter\. Page type: site value for product/);assert.doesNotMatch(text,/site value for checkout/);assert.match(text,/product \(site value not entered\)/);
});
test('a site value cannot add Markdown, HTML or table cells',()=>{
 const text=buildWorksheet(example('exclude-checkout'),page({checkout:'<b>|`x`',product:'PDP'}));
 assert.ok(text.includes('\\<b\\>\\|\\`x\\`'));assert.ok(!text.includes('<b>|'));
});
