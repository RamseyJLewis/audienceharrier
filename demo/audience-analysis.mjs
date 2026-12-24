// Exhaustive checks over the small neutral signal space. Counts describe synthetic
// value combinations, never visitors, traffic or audience size.
import {catalog,signalNames,parseDraft,compareValue,decide} from './core.mjs';
// Real sites have values outside the catalog. Each signal therefore gets one extra
// stand-in value, so a rule is only called impossible when no value in
// the declared domain can satisfy it. That domain is any text for enum signals and
// whole numbers from zero up for cart items. It is not arbitrary or vendor data.
const OTHER=Symbol('value outside the catalog');
const beyond=signal=>catalog[signal].type==='integer'?Math.max(...catalog[signal].values)+1:OTHER;
const verbs=Object.freeze({equals:'is',not_equals:'is not',at_least:'is at least',at_most:'is at most'});

export const declaredDomain='Checks assume text signals hold one text value and cart items are whole numbers from zero up. Other data and vendor behavior are not covered.';
export const describeCondition=node=>signalNames[node.signal]+' '+verbs[node.operator]+' '+node.value;
const evaluate=(node,values)=>node.kind==='group'
 ?decide(node.logic,node.children.map(child=>evaluate(child,values)))
 :Object.hasOwn(values,node.signal)?compareValue(node.operator,values[node.signal],node.value)?'match':'no-match':'unknown';
const leaves=node=>node.kind==='condition'?[node]:node.children.flatMap(leaves);

function combinations(signals,valuesFor){
 return signals.reduce((rows,signal)=>rows.flatMap(row=>valuesFor(signal).map(value=>value===undefined?row:{...row,[signal]:value})),[{}]);
}
function without(node,target){
 return node.kind==='condition'?node:{...node,children:node.children.filter(child=>child!==target).map(child=>without(child,target))};
}
const constant=(node,rows)=>{
 const first=evaluate(node,rows[0]);
 return rows.every(row=>evaluate(node,row)===first)?first:null;
};
const same=(a,b,rows)=>rows.every(row=>evaluate(a,row)===evaluate(b,row));

const messages=Object.freeze({
 'never-matches':where=>where+' can never match. Its conditions contradict each other.',
 'always-matches':where=>where+' matches every value, so it does not narrow the audience.',
 'no-effect':where=>where+' does not change the result when every signal is present. Remove one such rule at a time, then check again.'
});
export function analyzeDraft(value){
 const {tree}=parseDraft(value);
 const signals=Object.keys(catalog).filter(signal=>leaves(tree).some(leaf=>leaf.signal===signal));
 const listed=combinations(signals,signal=>catalog[signal].values);
 const open=combinations(signals,signal=>[...catalog[signal].values,beyond(signal)]);
 const partial=combinations(signals,signal=>[...catalog[signal].values,beyond(signal),undefined]);
 const findings=[];
 const add=(code,node,path,basis,extra={})=>{
  const where=path.length?(node.kind==='group'?'Group ':'Condition ')+path.join('.'):'This audience';
  const catalogNote=basis==='catalog-only'?' This holds only for the listed synthetic values; a site with other values may differ.':'';
  const missingNote=extra.changesMissingData?' Removing it changes some results when signals are missing.':'';
  findings.push({code,path:path.join('.')||'root',basis,severity:code==='never-matches'?'problem':'warning',...extra,message:messages[code](where)+catalogNote+missingNote});
 };
 // Prefer the broader claim; fall back to one that holds only for catalog values.
 const constantFor=node=>{
  for(const [basis,rows] of [['declared-domain',open],['catalog-only',listed]]){
   const outcome=constant(node,rows);
   if(outcome)return {code:outcome==='match'?'always-matches':'never-matches',basis};
  }
  return null;
 };
 function visit(node,path){
  const fixed=constantFor(node);
  if(fixed){add(fixed.code,node,path,fixed.basis);return;}
  if(node.kind==='condition')return;
  node.children.forEach((child,i)=>{
   const childPath=[...path,i+1];
   if(node.children.length>1&&!constantFor(child)){
    const reduced=without(tree,child);
    const basis=same(tree,reduced,open)?'declared-domain':same(tree,reduced,listed)?'catalog-only':null;
    if(basis){add('no-effect',child,childPath,basis,{changesMissingData:!same(tree,reduced,partial)});return;}
   }
   visit(child,childPath);
  });
 }
 visit(tree,[]);
 // A signal matters when changing only that signal can change a definite result.
 const decisiveSignals=signals.filter(signal=>listed.some(row=>{
  const before=evaluate(tree,row);
  return catalog[signal].values.some(other=>evaluate(tree,{...row,[signal]:other})!==before);
 }));
 return {schema:'harrier-audience-analysis/1',scope:'synthetic-value-combinations',domain:declaredDomain,findings,decisiveSignals,
  coverage:{matched:listed.filter(row=>evaluate(tree,row)==='match').length,total:listed.length}};
}
// Plain-language outline. Depth is explicit so a caller can render real nested lists.
export function describeDraft(value){
 const visit=(node,path,depth)=>node.kind==='condition'
  ?[{path:path.join('.'),depth,text:describeCondition(node)}]
  :[{path:path.join('.')||'root',depth,text:node.children.length===1?'This must be true:':node.logic==='AND'?'All of these must be true:':'At least one of these must be true:'},
    ...node.children.flatMap((child,i)=>visit(child,[...path,i+1],depth+1))];
 return visit(parseDraft(value).tree,[],0);
}
// For match and no-match, these conditions alone are enough to produce the outcome.
// For unknown they are only the open questions: other values may still decide it.
export function decidingConditions(trace){
 return trace.kind==='condition'?[trace]:trace.children.filter(child=>child.outcome===trace.outcome).flatMap(decidingConditions);
}
export function summarizeOutcome(trace){
 const deciding=decidingConditions(trace).map(node=>{
  const rule=describeCondition({signal:node.signal,operator:node.operator,value:node.expected});
  return node.outcome==='unknown'?rule+' (value missing)':rule+' (was '+node.observed+')';
 });
 const lead={match:'Matches because these hold: ','no-match':'Does not match because these fail: ',unknown:'Not decided yet. Still unknown: '}[trace.outcome];
 return lead+deciding.join('; ')+'.';
}
