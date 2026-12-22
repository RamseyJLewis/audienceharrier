// Documentation-backed advisory only. Never emits an Adobe request or claims equivalence.
import {parseDraft} from './core.mjs';
const rows=Object.freeze({
 visitorType:{category:'Visitor Profile',status:'documented-concept',note:'Adobe documents new and returning visitor targeting; match the tenant definition and missing-value behavior before use.'},
 deviceType:{category:'Mobile / device targeting',status:'requires-site-contract',note:'Adobe documents mobile device targeting; desktop, mobile and tablet classifications are not proven equivalent to the fixture values.'},
 pageType:{category:'Custom parameter',status:'requires-site-contract',note:'Define an approved parameter representing page type; verify values and delivery context.'},
 locale:{category:'Custom parameter',status:'requires-site-contract',note:'Define an approved locale parameter; browser language is not necessarily the site locale.'},
 cartItems:{category:'Custom parameter',status:'requires-site-contract',note:'Define an approved cart-count parameter; verify numeric comparison and missing-value semantics.'}
});
export function reviewMapping(value){
 const draft=parseDraft(value),conditions=[];
 function visit(node,path){
  if(node.kind==='group'){node.children.forEach((child,i)=>visit(child,[...path,i+1]));return;}
  const row=rows[node.signal];
  conditions.push({path:path.join('.'),signal:node.signal,operator:node.operator,category:row.category,
    status:node.operator==='not_equals'?'requires-site-contract':row.status,
    note:row.note+(node.operator==='not_equals'?' Do not map negation until the behavior of absent values is tested.':'')});
 }
 visit(draft.tree,[]);
 return {schema:'harrier-adobe-review/1',apiReady:false,scope:'documentation-only',conditions,grouping:'Adobe documents AND/OR concepts; nested serialization, limits and missing-value equivalence remain unverified.'};
}
