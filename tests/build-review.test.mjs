import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildReview,joinModules,practitionerSample,reviewLabel} from '../scripts/build-review.mjs';
const files=map=>async name=>map[name];
test('joined modules keep their own names and run once, in order',async()=>{
 const code=await joinModules('a.mjs',files({
  'a.mjs':"import {one} from './b.mjs';\nimport {two} from './c.mjs';\nconst own='a';\nglobalThis.joined=[own,one(),two];",
  'b.mjs':"import {two} from './c.mjs';\nconst own='b';\nexport const one=()=>own+two;",
  'c.mjs':"const own='c';\nexport const two=own+(globalThis.runs=(globalThis.runs??0)+1);"}));
 new Function(code)();assert.deepEqual(globalThis.joined,['a','bc1','c1']);
});
test('code that cannot be joined safely is refused',async()=>{
 for(const code of ["export default 1;","import x from './b.mjs';","const x=await import('./b.mjs');","export {a};","const a='</script>';","export class A{}"])await assert.rejects(()=>joinModules('a.mjs',files({'a.mjs':code})),/Cannot join/,code);
 await assert.rejects(()=>joinModules('a.mjs',files({'a.mjs':"import {b} from './b.mjs';\nexport const a=1;",'b.mjs':"import {a} from './a.mjs';\nexport const b=1;"})),/import each other/);
});
test('the review copy names its commit, is not a release and allows only its own script and styles',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'harrier-review-')),out=join(temp,'review'),commit='a'.repeat(40);
 try{
  await assert.rejects(()=>buildReview(out,'main'),/full commit id/);await buildReview(out,commit);
  const names=['START-HERE.html','guide.html','index.html','practitioner-worksheet.html','review-manifest.json'];assert.deepEqual((await readdir(out)).sort(),names);
  const manifest=JSON.parse(await readFile(join(out,'review-manifest.json'),'utf8'));
  assert.deepEqual([manifest.commit,manifest.kind,manifest.productionReady,manifest.offline],[commit,'synthetic-review-copy',false,true]);
  for(const {name,sha256} of manifest.files)assert.equal(createHash('sha256').update(await readFile(join(out,name))).digest('hex'),sha256);
  // Each page can be passed on alone, so each carries the whole label and cannot use the network.
  const label=reviewLabel(commit);assert.equal(label.replace(/<[^>]+>/g,''),`Review copy of commit ${commit}. Synthetic data only. Works offline. Not a release.`);
  assert.deepEqual(manifest.files.map(file=>file.name).sort(),names.filter(name=>name.endsWith('.html')));
  for(const {name} of manifest.files){
   const html=await readFile(join(out,name),'utf8'),policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/i)[1];
   assert.equal(html.split(label).length,2,name);assert.match(policy,/^default-src 'none';/,name);assert.doesNotMatch(policy,/https?:|\*|connect-src (?!'none')/,name);
  }
  // Apart from its label, the sample is what the product writes.
  assert.equal((await readFile(join(out,'practitioner-worksheet.html'),'utf8')).replace(label+'\n',''),practitionerSample());
  const page=await readFile(join(out,'index.html'),'utf8'),hash=text=>"'sha256-"+createHash('sha256').update(text).digest('base64')+"'";
  assert.match(page,/Request Founder Access<\/strong> \(contact page: ramseyjlewis\.com\/contact\/\)/);assert.doesNotMatch(page,/href="https?:/);
  assert.match(page,/Review copy aaaaaaa/);assert.match(page,/default-src 'none'/);assert.match(page,/connect-src 'none'/);
  assert.ok(page.includes('script-src '+hash(page.match(/<script>([\s\S]*)<\/script>/)[1])+';'));assert.ok(page.includes('style-src '+hash(page.match(/<style>([\s\S]*?)<\/style>/)[1])+';'));
  assert.doesNotMatch(page.match(/content="(default-src[^"]*)"/)[1],/unsafe|https?:|\*/);
  const start=await readFile(join(out,'START-HERE.html'),'utf8');assert.ok(start.includes(commit));assert.ok(start.includes('./guide.html#review-tasks-for-testers'));
  assert.match(await readFile(join(out,'guide.html'),'utf8'),/id="review-tasks-for-testers"/);
  await assert.rejects(()=>buildReview(out,commit),{code:'EEXIST'});
 }finally{await rm(temp,{recursive:true,force:true});}
});
