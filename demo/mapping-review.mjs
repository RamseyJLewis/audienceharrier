// Documentation-backed advisory only. Never emits an Adobe request or claims equivalence.
import {parseDraft} from './core.mjs';
const rows=Object.freeze({
 visitorType:{category:'Visitor Profile',status:'documented-concept',note:'Adobe documents new and returning visitor targeting; match the tenant definition and missing-value behavior before use.'},
 deviceType:{category:'Mobile / device targeting',status:'requires-site-contract',note:'Adobe documents mobile device targeting; desktop, mobile and tablet classifications are not proven equivalent to the fixture values.'},
 pageType:{category:'Custom parameter',status:'requires-site-contract',note:'Define an approved parameter representing page type; verify values and delivery context.'},
 locale:{category:'Custom parameter',status:'requires-site-contract',note:'Define an approved locale parameter; browser language is not necessarily the site locale.'},
 cartItems:{category:'Custom parameter',status:'requires-site-contract',note:'Define an approved cart-count parameter; verify numeric comparison and missing-value semantics.'}
});
// Evaluator names as listed on Adobe's custom-parameters page. A matching name is
// not proof of matching behavior, so these stay candidates.
const customParameterEvaluators=Object.freeze({equals:'Equals',not_equals:'Does not equal',at_least:'Is greater than or equal to',at_most:'Is less than or equal to'});
const groupNotes=Object.freeze({
 'same-parameter-and':'Adobe documents OR behavior for multiple values in a category and custom expressions for same-parameter AND. Preserve neutral grouping; validate any custom expression and nested precedence before mapping.',
 'cross-signal-or':'Adobe documents that rules across categories combine with AND by default, and that OR across categories needs an expression target. Mapping these signals as separate category rules could require all of them instead of any of them.',
 'same-parameter-or-operators':'Adobe documents OR for multiple values of one parameter, but not how that applies to negated or numeric evaluators. Several “does not equal” values joined by OR can match almost everyone. Verify each operator before mapping.'
});
export function reviewMapping(value){
 const draft=parseDraft(value),conditions=[],groupRisks=[];
 const leaves=node=>node.kind==='condition'?[node]:node.children.flatMap(leaves);
 const signals=node=>new Set(leaves(node).map(leaf=>leaf.signal));
 function visit(node,path){
  if(node.kind==='group'){
   const at=path.join('.')||'root',add=(signal,code)=>groupRisks.push({path:at,signal,code,status:'requires-site-contract',note:groupNotes[code]});
   const seen=new Set(),repeated=new Set();
   for(const child of node.children)for(const signal of signals(child)){
    if(seen.has(signal))repeated.add(signal);seen.add(signal);
   }
   for(const signal of [...repeated].sort()){
    if(node.logic==='AND')add(signal,'same-parameter-and');
    else if(leaves(node).some(leaf=>leaf.signal===signal&&leaf.operator!=='equals'))add(signal,'same-parameter-or-operators');
   }
   if(node.logic==='OR'&&seen.size>1)add([...seen].sort().join(', '),'cross-signal-or');
   node.children.forEach((child,i)=>visit(child,[...path,i+1]));return;
  }
  const row=rows[node.signal],custom=row.category==='Custom parameter';
  conditions.push({path:path.join('.'),signal:node.signal,operator:node.operator,category:row.category,
    candidateEvaluator:custom?customParameterEvaluators[node.operator]:null,
    status:node.operator==='not_equals'?'requires-site-contract':row.status,
    note:row.note
      +(node.signal==='deviceType'&&node.value==='desktop'?' The reviewed Mobile category page lists no desktop option; do not infer desktop from “not mobile”.':'')
      +(node.operator==='not_equals'?' Do not map negation until the behavior of absent values is tested.':'')});
 }
 visit(draft.tree,[]);
 return {schema:'harrier-adobe-review/3',apiReady:false,scope:'documentation-only',conditions,groupRisks,grouping:'Adobe documents AND/OR concepts, with one operator per rule level; nested serialization, limits and missing-value equivalence remain unverified.'};
}
