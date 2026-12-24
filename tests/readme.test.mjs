import test from 'node:test';
import assert from 'node:assert/strict';
import {access,readFile,readdir} from 'node:fs/promises';
import {LIMITS,createDraft} from '../demo/core.mjs';
import {TERMS_SCHEMA} from '../demo/site-terms.mjs';
import {examples} from '../demo/drafts.mjs';
import {previewFiles} from '../scripts/build-preview.mjs';
const root=new URL('../',import.meta.url),read=path=>readFile(new URL(path,root),'utf8');
const readme=await read('README.md'),page=await read('demo/index.html');
const present=path=>access(new URL(path,root)).then(()=>true,()=>false);
test('README and page share the product copy',()=>{
 for(const line of ['Make audience rules understandable.','ndependent tools for digital experience teams.']){assert.ok(readme.includes(line),line);assert.ok(page.includes(line),line);}
 for(const [name,text] of [['README',readme],['page',page]])assert.doesNotMatch(text,/Harrier CX Systems/,name+' uses the public brand');
});
test('README technology claims match the code',async()=>{
 assert.ok(readme.includes('`'+createDraft('Any',examples[0].tree).schema+'`'));assert.ok(readme.includes('`'+TERMS_SCHEMA+'`'));
 assert.ok(readme.includes(LIMITS.depth+' group levels, '+LIMITS.groups+' groups and '+LIMITS.conditions+' conditions'));
 const workflow=await read('.github/workflows/preview-ci.yml');
 for(const script of ['browser-check','cross-browser-check','leave-check','keyboard-check','review-check'])for(const [where,text] of [['README',readme],['CI',workflow]])assert.ok(text.includes('node scripts/'+script+'.mjs'),where+' runs '+script);
 assert.equal(workflow.match(/node-version: '(\d+)'/)[1],readme.match(/Node\.js (\d+)/)[1]);
 // “No runtime package, storage or network”: packaged code imports only its own files.
 for(const [source] of previewFiles.filter(([s])=>s.endsWith('.mjs'))){
  const code=await read(source);
  for(const [,target] of code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g))assert.match(target,/^\.\/[a-z-]+\.mjs$/,source);
  assert.doesNotMatch(code,/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB)\b|document\.cookie/,source);
 }
 if(await present('package.json'))assert.equal(JSON.parse(await read('package.json')).dependencies,undefined);
});
test('README links and legacy file names resolve',async()=>{
 for(const [,target] of readme.matchAll(/\]\((?!https?:)([^)#]+)[^)]*\)/g))assert.ok(await present(target),target);
 const names=await readdir(root);for(const legacy of ['V-1.js','V-2']){assert.ok(readme.includes('`'+legacy+'`'));assert.ok(names.includes(legacy));}
 assert.ok(previewFiles.every(([source])=>!source.startsWith('V-')));
});
