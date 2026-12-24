import test from 'node:test';
import assert from 'node:assert/strict';
import {renderMarkdown} from '../demo/markdown.mjs';
import {buildWorksheet,buildWorksheetPage} from '../demo/worksheet.mjs';
import {createDraft} from '../demo/core.mjs';
import {examples} from '../demo/drafts.mjs';
import {TERMS_SCHEMA,parseTerms} from '../demo/site-terms.mjs';
import {buildGuide} from '../scripts/build-preview.mjs';
const html=source=>renderMarkdown(source).html,tags=text=>[...text.matchAll(/<\/?([a-z0-9]+)/g)].map(m=>m[1]);
test('the supported subset renders as structured HTML',()=>{
 assert.equal(html('# A **b** \\*c\\*'),'<h1 id="a-b-c">A <strong>b</strong> *c*</h1>');
 assert.equal(html('- a\n  - b\n- [ ] c'),'<ul><li>a<ul><li>b</li></ul></li><li><label><input type="checkbox"> <span>c</span></label></li></ul>');
 assert.equal(html('1. a\n2. `b*`'),'<ol><li>a</li><li><code>b*</code></li></ol>');
 assert.match(html('## T\n\n| x | y |\n|---|---|\n| a\\|b |  |'),/aria-label="T".*<th scope="col">x<\/th>.*<td>a\|b<\/td><td><\/td>/);
 assert.equal(html('[Go](#there)'),'<p><a href="#there">Go</a></p>');
});
test('text is escaped and unsupported Markdown is refused',()=>{
 assert.equal(html('a <img src=x> & "b"'),'<p>a &#60;img src=x&#62; &#38; &#34;b&#34;</p>');
 for(const bad of ['<b>x</b>','> quote','```','**open','`open','[x](https://example.invalid)','[x](javascript:alert(1))','| a |\n| b |','| a |\n|---|\n| b | c |','- a\n    - b','# A\n\n# B'])assert.throws(()=>html(bad),Error,bad);
});
test('hostile names stay text in the worksheet page',()=>{
 const terms=parseTerms({schema:TERMS_SCHEMA,source:'entered-by-hand',terms:{pageType:{parameter:'pageKind',values:{product:'</td><script>x</script>|**y**`z\\',homepage:'[a](javascript:b)'}}}});
 for(const name of ['<script>alert(1)</script>','</title><img src=x onerror=y>','**a** `b` | c \\','[x](javascript:y)','" onclick="z','&lt;b&gt;','- [ ] x','=','~~~'])for(const {tree} of examples){
  const page=buildWorksheetPage(createDraft(name,tree),terms);
  assert.deepEqual([...new Set(tags(page.slice(page.indexOf('<body>'))))].filter(t=>!['body','main','h1','h2','h3','p','strong','ul','li','label','input','span','div','table','thead','tbody','tr','th','td','html'].includes(t)),[]);
  assert.equal(page.match(/<title>/g).length,1);assert.doesNotMatch(page,/<[^>]*\son[a-z]+=|href=/i);
 }
});
test('the page says the same as the Markdown worksheet',()=>{
 for(const {name,tree} of examples){
  const draft=createDraft(name,tree),source=buildWorksheet(draft),page=buildWorksheetPage(draft);
  const words=text=>text.replace(/\s+/g,'');
  const read=words(page.slice(page.indexOf('<main>')+6,page.indexOf('</main>')).replace(/<[^>]+>/g,'').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(n)));
  const wrote=words(source.split('\n').filter(l=>!/^\|(---\|)+$/.test(l)).map(l=>l.replace(/^#+ |^ *- (\[ \] )?/,'').replace(/\*\*/g,'').replace(/(?<!\\)\|/g,'').replace(/\\(.)/g,'$1')).join(''));
  assert.equal(read,wrote,name);
  assert.match(page,/default-src 'none'/);assert.doesNotMatch(page,/<script|https?:/);
 }
});
test('the packaged guide is the reviewed user guide',async()=>{
 const guide=await buildGuide();
 assert.match(guide,/<title>SignalHarrier user guide \| Harrier CX<\/title>/);assert.match(guide,/id="review-tasks-for-testers"/);assert.doesNotMatch(guide,/<script|https?:/);
});
