// A guide for a person who builds and tests the audience by hand. It is not an
// import file, and expected results come from the neutral engine, not from Adobe.
import {catalog,signalNames,parseDraft,compareValue,decide,evaluateDraft} from './core.mjs';
import {analyzeDraft,describeCondition,describeDraft} from './audience-analysis.mjs';
import {reviewMapping} from './mapping-review.mjs';
import {emptyTerms,parseTerms,siteTerm,termSignals} from './site-terms.mjs';

const conditionsOf=(node,path=[])=>node.kind==='condition'?[{...node,path:path.join('.')}]:node.children.flatMap((child,i)=>conditionsOf(child,[...path,i+1]));
// Result for a full visitor if one condition, found by its path, were forced.
function forcedResult(node,visitor,target,outcome,path=[]){
 if(node.kind==='group')return decide(node.logic,node.children.map((child,i)=>forcedResult(child,visitor,target,outcome,[...path,i+1])));
 if(path.join('.')===target)return outcome;
 return compareValue(node.operator,visitor[node.signal],node.value)?'match':'no-match';
}
// Test visitors: for each condition, two visitors that differ in one signal and get
// different results. In both, that condition alone decides the result, so another
// condition on the same signal cannot hide a mistake.
export function planTestVisitors(value){
 const draft=parseDraft(value),conditions=conditionsOf(draft.tree);
 const signals=Object.keys(catalog).filter(signal=>conditions.some(c=>c.signal===signal));
 const all=signals.reduce((rows,signal)=>rows.flatMap(row=>catalog[signal].values.map(v=>({...row,[signal]:v}))),[{}]);
 const keyOf=visitor=>signals.map(signal=>String(visitor[signal]??'')).join('|');
 const results=new Map(all.map(visitor=>[keyOf(visitor),evaluateDraft(draft,visitor)]));
 const visitors=[],indexes=new Map(),untested=[];
 const use=(visitor,expect,path)=>{
  const key=keyOf(visitor);
  if(!indexes.has(key)){indexes.set(key,visitors.length);visitors.push({visitor,expect,checks:[]});}
  const checks=visitors[indexes.get(key)].checks;if(!checks.includes(path))checks.push(path);
 };
 for(const condition of conditions){
  const {signal,operator,value:target,path}=condition,holds=v=>compareValue(operator,v,target);
  let best=null;
  for(const visitor of all){
   if(!holds(visitor[signal]))continue;
   for(const other of catalog[signal].values){
    if(holds(other))continue;
    const twin={...visitor,[signal]:other},a=results.get(keyOf(visitor)),b=results.get(keyOf(twin));
    if(a===b||forcedResult(draft.tree,visitor,path,'no-match')===a||forcedResult(draft.tree,twin,path,'match')===b)continue;
    // Prefer visitors already in the plan, then values next to a numeric boundary.
    const cost=(indexes.has(keyOf(visitor))?0:10)+(indexes.has(keyOf(twin))?0:10)+(typeof other==='number'?Math.abs(visitor[signal]-other)*20:0);
    if(!best||cost<best.cost)best={cost,visitor,twin,a,b};
   }
  }
  if(best){use(best.visitor,best.a,path);use(best.twin,best.b,path);}else untested.push(path);
 }
 // Drop one deciding signal at a time from a matching visitor.
 const base=visitors.find(v=>v.expect==='match')?.visitor,missing=[];
 if(base)for(const signal of signals){
  const visitor=Object.fromEntries(Object.entries(base).filter(([name])=>name!==signal));
  if(evaluateDraft(draft,visitor)==='unknown')missing.push({visitor,missing:signal});
 }
 return {schema:'harrier-test-visitors/1',source:'synthetic-fixture',signals,visitors,missing,untested};
}

// The audience name is free text, so nothing in it may act as Markdown or HTML.
const plain=text=>String(text).replace(/[\\`*_{}[\]()<>#+!|~&:.@-]/g,'\\$&');
const table=(head,rows)=>['| '+head.join(' | ')+' |','|'+head.map(()=>'---').join('|')+'|',...rows.map(row=>'| '+row.join(' | ')+' |')];
const results={match:'Match','no-match':'No match'};
export function buildWorksheet(value,termsValue=emptyTerms()){
 const draft=parseDraft(value),terms=parseTerms(termsValue),plan=planTestVisitors(draft),analysis=analyzeDraft(draft),review=reviewMapping(draft);
 const rules=new Map(conditionsOf(draft.tree).map(c=>[c.path,c]));
 const show=visitor=>plan.signals.map(signal=>{
  if(!Object.hasOwn(visitor,signal))return '(not sent)';
  const term=siteTerm(terms,signal,visitor[signal]),text=term?.value;
  if(term&&text==null)return String(visitor[signal])+' (site value not entered)';
  return String(visitor[signal])+(text&&text!==String(visitor[signal])?' (send '+plain(text)+')':'');
 });
 const heads=plan.signals.map(signal=>signalNames[signal]+(terms.terms[signal]?' ('+plain(terms.terms[signal].parameter)+')':''));
 // Values used by the rule or by a test visitor that still have no site value.
 const gaps=plan.signals.filter(signal=>termSignals.includes(signal)).flatMap(signal=>{
  if(!terms.terms[signal])return [signalNames[signal]+': parameter name'];
  const needed=new Set([...conditionsOf(draft.tree).filter(c=>c.signal===signal).map(c=>c.value),...plan.visitors.map(v=>v.visitor[signal])]);
  return [...needed].filter(v=>siteTerm(terms,signal,v)?.value==null).map(v=>signalNames[signal]+': site value for '+v);
 });
 const yours=c=>{
  if(!termSignals.includes(c.signal))return ['Built-in category','Built-in category'];
  const term=siteTerm(terms,c.signal,c.value);
  return [term?plain(term.parameter):'Not entered',term?.value!=null?plain(term.value):'Not entered'];
 };
 const lines=[
  '# Audience worksheet: '+plain(draft.name),'',
  '**This is a guide for building the audience by hand. It is not an Adobe import file.** Adobe Target compatibility is unverified. Expected results come from the SignalHarrier rule engine on synthetic values.','',
  '## 1. The rule','',
  ...describeDraft(draft).map(({path,depth,text})=>'  '.repeat(depth)+'- '+(path==='root'?'':path+': ')+text),'',
  '## 2. Problems to fix first','',
  ...(analysis.findings.length?analysis.findings.map(f=>'- **'+(f.severity==='problem'?'Problem':'Warning')+'.** '+f.message):['No contradictions or redundant rules found.']),'',
  '## 3. Where each condition might go in Adobe Target','',
  ...table(['Rule','Condition','Candidate category','Candidate evaluator','Your parameter','Your value','Status'],review.conditions.map(c=>[c.path,describeCondition(rules.get(c.path)),c.category,c.candidateEvaluator??'Not identified',...yours(rules.get(c.path)),c.status==='documented-concept'?'Concept documented':'Needs a site contract'])),'',
  'Your parameter names and values were typed in by hand. SignalHarrier has not checked them against your site or Adobe Target.','',
  'Confirm before building:','',
  ...gaps.map(gap=>'- [ ] Still to enter. '+gap+'.'),
  ...review.conditions.map(c=>'- [ ] Rule '+c.path+': '+c.note),
  ...review.groupRisks.map(r=>'- [ ] '+(r.path==='root'?'Whole audience':'Group '+r.path)+' ('+r.signal.split(', ').map(s=>signalNames[s]).join(', ')+'): '+r.note),'',
  '## 4. Test visitors','',
  'Use a test environment and made-up values only. Each rule has two visitors that differ in one signal and should get different results.',''];
 if(plan.visitors.length)lines.push(...table(['#',...heads,'Expected','Tests rule','Seen in Target'],plan.visitors.map((v,i)=>[i+1,...show(v.visitor),results[v.expect],v.checks.join(', '),''])),'');
 else lines.push('No test visitor can show a difference, because every visitor gets the same result.','');
 if(plan.untested.length&&plan.visitors.length)lines.push('No visitor can show the effect of rule '+plan.untested.join(', ')+'. See the problems in section 2.','');
 if(plan.missing.length)lines.push('### Missing signals','','The reviewed Adobe pages do not say what happens here. Record what you see. Do not assume it.','',
  ...table(['Not sent',...heads,'SignalHarrier','Seen in Target'],plan.missing.map(m=>[signalNames[m.missing],...show(m.visitor),'Unknown',''])),'');
 lines.push('## 5. Sign-off','','- [ ] Every test visitor got its expected result.','- [ ] Results for missing signals are recorded and acceptable.','- [ ] No personal data, identifiers or production visitors were used.','');
 return lines.join('\n');
}
