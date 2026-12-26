// A guide for a person who builds and tests the audience by hand. It is not an
// import file, and expected results come from the neutral engine, not from Adobe.
import {catalog,signalNames,parseDraft,compareValue,decide,evaluateDraft} from './core.mjs';
import {analyzeDraft,describeCondition,describeDraft} from './audience-analysis.mjs';
import {reviewMapping} from './mapping-review.mjs';
import {renderMarkdown} from './markdown.mjs';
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
 // Without isolating pairs, still show each result the whole audience can give.
 const totals={match:0,'no-match':0};for(const outcome of results.values())totals[outcome]++;
 for(const expect of ['match','no-match'])if(totals[expect]&&!visitors.some(v=>v.expect===expect)){
  visitors.push({visitor:all.find(visitor=>results.get(keyOf(visitor))===expect),expect,checks:[]});
 }
 // For each signal, search every combination of the others for one where leaving it
 // out makes the result unknown. Record the signal when no such combination exists.
 const missing=[],neverUnknown=[],ordered=[...visitors.map(v=>v.visitor),...all];
 for(const signal of signals){
  let found=null;const tried=new Set();
  for(const full of ordered){
   const visitor=Object.fromEntries(Object.entries(full).filter(([name])=>name!==signal)),key=keyOf(visitor);
   if(tried.has(key))continue;tried.add(key);
   if(evaluateDraft(draft,visitor)==='unknown'){found=visitor;break;}
  }
  if(found)missing.push({visitor:found,missing:signal});else neverUnknown.push(signal);
 }
 const constant=totals.match===0?'no-match':totals['no-match']===0?'match':null;
 return {schema:'harrier-test-visitors/2',source:'synthetic-fixture',signals,visitors,missing,neverUnknown,untested,constant,
  // Sign-off needs a result that can vary and an isolating pair for every condition.
  readyForSignOff:constant===null&&untested.length===0};
}

// The audience name is free text, so nothing in it may act as Markdown or HTML.
const plain=text=>String(text).replace(/[\\`*_{}[\]()<>#+!|~&:.@-]/g,'\\$&');
const table=(head,rows)=>['| '+head.join(' | ')+' |','|'+head.map(()=>'---').join('|')+'|',...rows.map(row=>'| '+row.join(' | ')+' |')];
const results={match:'Match','no-match':'No match'};
// Everything that must be settled before a person can sign off the finished audience.
export function reviewWorksheet(value,termsValue=emptyTerms()){
 const draft=parseDraft(value),terms=parseTerms(termsValue),plan=planTestVisitors(draft);
 // Values used by the rule or by any test visitor that still have no site value.
 const gaps=plan.signals.filter(signal=>termSignals.includes(signal)).flatMap(signal=>{
  if(!terms.terms[signal])return [signalNames[signal]+': parameter name and values'];
  const used=[...plan.visitors,...plan.missing].map(v=>v.visitor).filter(v=>Object.hasOwn(v,signal)).map(v=>v[signal]);
  const needed=new Set([...conditionsOf(draft.tree).filter(c=>c.signal===signal).map(c=>c.value),...used]);
  return [...needed].filter(v=>siteTerm(terms,signal,v)?.value==null).map(v=>signalNames[signal]+': site value for '+v);
 });
 const blockers=[];
 if(plan.constant)blockers.push('This audience gives every visitor the same result. Fix the problems in section 2.');
 else if(plan.untested.length)blockers.push('Rules '+plan.untested.join(', ')+' cannot be tested on their own. Fix the problems in section 2.');
 if(gaps.length)blockers.push('Some site names are missing. Enter the ones listed in section 3.');
 return {draft,terms,plan,gaps,blockers,readyForSignOff:blockers.length===0};
}
export function buildWorksheet(value,termsValue=emptyTerms()){
 const {draft,terms,plan,gaps,blockers}=reviewWorksheet(value,termsValue),analysis=analyzeDraft(draft),review=reviewMapping(draft);
 const rules=new Map(conditionsOf(draft.tree).map(c=>[c.path,c]));
 const show=visitor=>plan.signals.map(signal=>{
  if(!Object.hasOwn(visitor,signal))return '(not sent)';
  const term=siteTerm(terms,signal,visitor[signal]),text=term?.value;
  if(term&&text==null)return String(visitor[signal])+' (site value not entered)';
  return String(visitor[signal])+(text&&text!==String(visitor[signal])?' (send '+plain(text)+')':'');
 });
 const heads=plan.signals.map(signal=>signalNames[signal]+(terms.terms[signal]?' ('+plain(terms.terms[signal].parameter)+')':''));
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
  'Your parameter names and values were typed in by hand. SignalHarrier has not checked them against your site or Adobe Target. How Target compares similar values is unverified.','',
  'Confirm before building:','',
  ...gaps.map(gap=>'- [ ] Still to enter. '+gap+'.'),
  ...review.conditions.map(c=>'- [ ] Rule '+c.path+': '+c.note),
  ...review.groupRisks.map(r=>'- [ ] '+(r.path==='root'?'Whole audience':'Group '+r.path)+' ('+r.signal.split(', ').map(s=>signalNames[s]).join(', ')+'): '+r.note),'',
  '## 4. Test visitors','',
  'Use a test environment and made-up values only.',''];
 const paired=[...rules.keys()].filter(path=>!plan.untested.includes(path));
 if(paired.length)lines.push('These rules each have two visitors that differ in one signal and should get different results: '+paired.join(', ')+'.','');
 if(plan.constant)lines.push('**Every listed value combination gives the same result: '+results[plan.constant]+'.** Testing cannot show that this audience was built correctly.','');
 if(plan.untested.length)lines.push('**No pair of visitors tests these rules on their own: '+plan.untested.join(', ')+'.** Another rule covers or contradicts them. See section 2.','');
 lines.push(...table(['#',...heads,'Expected','Tests rule','Seen in Target'],plan.visitors.map((v,i)=>[i+1,...show(v.visitor),results[v.expect],v.checks.join(', ')||'Whole audience only',''])),'');
 lines.push('### Missing signals','');
 if(plan.missing.length)lines.push('These are hypothetical missing values in SignalHarrier, not instructions to omit a built-in Adobe Target category. Ask an Adobe Target practitioner which cases can be reproduced in an authorized test account; record the observed result or why a case cannot be reproduced. Do not assume equivalent behavior.','',
  ...table(['Synthetic value omitted',...heads,'SignalHarrier','Seen in Target'],plan.missing.map(m=>[signalNames[m.missing],...show(m.visitor),'Unknown',''])),'');
 if(plan.neverUnknown.length)lines.push('Leaving out these signals never makes the SignalHarrier result unknown, so they have no row: '+plan.neverUnknown.map(signal=>signalNames[signal]).join(', ')+'.','');
 lines.push('## 5. Sign-off','');
 if(blockers.length)lines.push('**Do not sign off yet.**','',...blockers.map(b=>'- '+b),'','Then download a new worksheet.','');
 else lines.push('- [ ] Every test visitor got its expected result.','- [ ] An Adobe Target practitioner confirmed every mapping and completed the Section 3 checks before building.','- [ ] Each missing-signal scenario has an observed result or documented reason it cannot be reproduced; a practitioner has reviewed unresolved cases. Unverified cases are not proof of compatibility.','- [ ] A person read every site name and value above and found no personal data. SignalHarrier catches obvious patterns only.','- [ ] No personal data, identifiers or production visitors were used.','');
 return lines.join('\n');
}
// The same worksheet as one self-contained page that opens and prints anywhere.
// It has no script, and its policy blocks every request.
const PAGE_STYLE='*{box-sizing:border-box}body{font:15px/1.55 "IBM Plex Sans",system-ui,sans-serif;color:#101820;background:#f1f5f9;margin:0}main{max-width:1000px;margin:auto;padding:32px 24px}h1{font-size:1.8rem;line-height:1.2}h2{font-size:1.25rem;margin-top:2em;border-top:1px solid #405663;padding-top:.8em}h1,h2,h3,p,li,th,td{overflow-wrap:anywhere}li{margin:4px 0}li:has(>label){list-style:none}.table{overflow-x:auto;padding:1px}.table:focus-visible{outline:2px solid #101820;outline-offset:2px}table{border-collapse:collapse;width:100%;font-size:13px;background:#fff}th,td{border:1px solid #405663;padding:6px 8px;text-align:left;vertical-align:top;min-width:70px}th:last-child,td:last-child{min-width:130px}label{display:flex;gap:8px;align-items:flex-start}input{width:18px;height:18px;flex-shrink:0}@media print{@page{size:landscape;margin:12mm}body{background:#fff;font-size:12px}main{padding:0;max-width:none}.table{overflow:visible}table{font-size:10px}th,td{min-width:68px}th:last-child,td:last-child{min-width:110px}tr,li{break-inside:avoid}h2,h3{break-after:avoid}}';
export function buildWorksheetPage(value,termsValue=emptyTerms()){
 const {title,html}=renderMarkdown(buildWorksheet(value,termsValue)),safeTitle=title.replace(/[&<>]/g,c=>'&#'+c.charCodeAt(0)+';');
 return '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+safeTitle+'</title><style>'+PAGE_STYLE+'</style></head><body><main>\n'+html+'\n</main></body></html>\n';
}
