import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {catalog,createDraft,evaluateDraft,explainDraft} from '../demo/core.mjs';
import {analyzeDraft,decidingConditions} from '../demo/audience-analysis.mjs';
const library=JSON.parse(await readFile(new URL('../fixtures/signal-scenarios.json',import.meta.url),'utf8'));

// Independent oracle: Kleene logic as numbers (0 fails, 0.5 unknown, 1 matches),
// with its own operator table. It shares no evaluation code with the engine.
const NAMES=new Map([[0,'no-match'],[0.5,'unknown'],[1,'match']]);
function score(node,visitor){
 if(node.kind==='group'){const s=node.children.map(child=>score(child,visitor));return node.logic==='AND'?Math.min(...s):Math.max(...s);}
 const seen=visitor[node.signal];if(seen===undefined)return 0.5;
 switch(node.operator){
  case 'equals':return Number(seen===node.value);
  case 'not_equals':return Number(seen!==node.value);
  case 'at_least':return Number(!(seen<node.value));
  case 'at_most':return Number(!(seen>node.value));
  default:throw Error('Unknown operator '+node.operator);
 }
}
const oracle=(tree,visitor)=>NAMES.get(score(tree,visitor));

// Small seeded generator (mulberry32) keeps failures reproducible.
function generator(seed){
 return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}
const random=generator(20261223),pick=list=>list[Math.floor(random()*list.length)];
function randomTree(depth=1){
 const children=Array.from({length:1+Math.floor(random()*3)},()=>{
  if(depth<3&&random()<0.3)return randomTree(depth+1);
  const signal=pick(Object.keys(catalog));
  return {kind:'condition',signal,operator:pick(catalog[signal].operators),value:pick(catalog[signal].values)};
 });
 return {kind:'group',logic:pick(['AND','OR']),children};
}
const randomVisitor=()=>Object.fromEntries(Object.keys(catalog).filter(()=>random()<0.6).map(signal=>[signal,pick(catalog[signal].values)]));
function randomDraft(){
 // Random trees can exceed limits or repeat siblings; the validator refuses those.
 for(;;){try{return createDraft('Random',randomTree());}catch{/* try another tree */}}
}
const completions=visitor=>Object.keys(catalog).filter(signal=>!(signal in visitor))
 .reduce((rows,signal)=>rows.flatMap(row=>catalog[signal].values.map(value=>({...row,[signal]:value}))),[visitor]);

test('every hand-written scenario step gives its expected result, in engine and oracle',()=>{
 assert.equal(library.schema,'harrier-signal-scenarios/1');assert.equal(library.source,'synthetic-fixture');
 assert.equal(new Set(library.scenarios.map(s=>s.id)).size,library.scenarios.length);
 for(const {id,name,tree,steps} of library.scenarios){
  const draft=createDraft(name,tree);
  for(const {note,signals,expect} of steps){
   assert.equal(evaluateDraft(draft,signals),expect,id+': '+note);
   assert.equal(oracle(tree,signals),expect,'oracle '+id+': '+note);
  }
 }
});
test('scenarios exercise every signal, operator and outcome',()=>{
 const used={signals:new Set(),operators:new Set(),outcomes:new Set()};
 const visit=node=>node.kind==='group'?node.children.forEach(visit):(used.signals.add(node.signal),used.operators.add(node.operator));
 for(const s of library.scenarios){visit(s.tree);s.steps.forEach(step=>used.outcomes.add(step.expect));}
 assert.equal(used.signals.size,5);assert.equal(used.operators.size,4);assert.equal(used.outcomes.size,3);
});
test('prohibited, malformed and out-of-catalog signals are refused, never coerced',()=>{
 const draft=createDraft('Any product page',library.scenarios[1].tree);
 for(const {reason,signals} of library.rejectedSignals)assert.throws(()=>evaluateDraft(draft,signals),Error,reason);
});
test('the contradiction scenario is caught by audience checks',()=>{
 const {name,tree}=library.scenarios.find(s=>s.id==='contradiction');
 assert.equal(analyzeDraft(createDraft(name,tree)).findings[0].code,'never-matches');
});
test('engine agrees with the oracle on seeded random rules, and its explanation is sufficient',()=>{
 const seen={match:0,'no-match':0,unknown:0};
 for(let i=0;i<4000;i++){
  const draft=randomDraft(),visitor=randomVisitor(),result=explainDraft(draft,visitor);
  assert.equal(result.outcome,oracle(draft.tree,visitor),JSON.stringify({draft,visitor}));
  seen[result.outcome]++;
  // Keeping only the signals named by the explanation must give the same result.
  if(result.outcome!=='unknown'){
   const kept=Object.fromEntries(decidingConditions(result.tree).map(n=>[n.signal,n.observed]));
   assert.equal(evaluateDraft(draft,kept),result.outcome,JSON.stringify({draft,visitor,kept}));
  }
 }
 assert.ok(Object.values(seen).every(count=>count>400),JSON.stringify(seen));
});
test('a definite result never changes when missing signals are filled in',()=>{
 for(let i=0;i<300;i++){
  const draft=randomDraft(),visitor=randomVisitor(),outcome=evaluateDraft(draft,visitor);
  if(outcome!=='unknown')for(const full of completions(visitor))assert.equal(oracle(draft.tree,full),outcome,JSON.stringify({draft,visitor,full}));
 }
});
test('audience-check findings agree with the oracle on random rules',()=>{
 const everyone=completions({});let findings=0;
 for(let i=0;i<300;i++){
  const draft=randomDraft(),analysis=analyzeDraft(draft);
  const matched=everyone.filter(visitor=>oracle(draft.tree,visitor)==='match').length;
  assert.equal(analysis.coverage.matched/analysis.coverage.total,matched/everyone.length,JSON.stringify(draft));
  const root=analysis.findings.find(f=>f.path==='root')?.code;
  assert.equal(root,matched===0?'never-matches':matched===everyone.length?'always-matches':undefined,JSON.stringify(draft));
  for(const {code,path} of analysis.findings.filter(f=>f.code==='no-effect')){
   findings++;const steps=path.split('.').map(n=>n-1),reduced=structuredClone(draft.tree);
   steps.slice(0,-1).reduce((node,step)=>node.children[step],reduced).children.splice(steps.at(-1),1);
   assert.ok(everyone.every(visitor=>oracle(reduced,visitor)===oracle(draft.tree,visitor)),JSON.stringify({code,path,draft}));
  }
 }
 assert.ok(findings>20,'random rules should include redundant ones: '+findings);
});
