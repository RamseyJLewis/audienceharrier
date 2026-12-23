import {reviewMapping} from './mapping-review.mjs';
import {catalog,signalNames,operatorNames,createDraft,explainDraft,fixtures,LIMITS} from './core.mjs';
const $=id=>document.getElementById(id);
let draft=null,next=0;
const invalidate=()=>{draft=null;$('export').disabled=true;$('output').textContent='Validate after editing.';$('status').textContent='';$('eligibility').textContent='';$('trace').textContent='';$('mapping').textContent='';};
function field(label,id,entries){const box=document.createElement('div'),l=document.createElement('label'),s=document.createElement('select');l.htmlFor=id;l.textContent=label;s.id=id;for(const [value,text] of entries){const o=document.createElement('option');o.value=String(value);o.textContent=text;s.append(o);}box.append(l,s);return {box,s};}
function setOptions(select,entries){select.replaceChildren();for(const [value,text] of entries){const o=document.createElement('option');o.value=String(value);o.textContent=text;select.append(o);}}
function count(kind){return $('rules').querySelectorAll('[data-kind="'+kind+'"]').length;}
function button(label,action,kind=''){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=kind;b.addEventListener('click',action);return b;}
function condition(container){
 if(count('condition')>=LIMITS.conditions){$('status').textContent='Maximum 12 conditions.';return;}
 const id=++next,row=document.createElement('div');row.className='rule';row.dataset.kind='condition';
 const a=field('Signal','signal-'+id,Object.entries(signalNames)),b=field('Operator','operator-'+id,[]),v=field('Value','value-'+id,[]);
 function refresh(){const entry=catalog[a.s.value];setOptions(b.s,entry.operators.map(x=>[x,operatorNames[x]]));setOptions(v.s,entry.values.map(x=>[x,String(x)]));invalidate();}
 a.s.addEventListener('change',refresh);b.s.addEventListener('change',invalidate);v.s.addEventListener('change',invalidate);
 row.append(a.box,b.box,v.box,button('Remove condition',()=>{row.remove();invalidate();},'danger'));
 row.readNode=()=>({kind:'condition',signal:a.s.value,operator:b.s.value,value:catalog[a.s.value].type==='integer'?Number(v.s.value):v.s.value});
 container.append(row);refresh();
}
function group(container,depth){
 if(depth>LIMITS.depth||count('group')>=LIMITS.groups||count('condition')>=LIMITS.conditions){$('status').textContent='Group depth or count limit reached.';return;}
 const id=++next,el=document.createElement('fieldset');el.className='rule-group';el.dataset.kind='group';
 const legend=document.createElement('legend');legend.textContent=depth===1?'Root group':'Nested group '+id;
 const logic=field('Match logic','logic-'+id,[['AND','All conditions (AND)'],['OR','Any condition (OR)']]);
 logic.s.addEventListener('change',invalidate);
 const children=document.createElement('div');children.className='stack group-children';
 const actions=document.createElement('div');actions.className='actions';
 actions.append(button('Add condition',()=>condition(children)));
 if(depth<LIMITS.depth)actions.append(button('Add group',()=>group(children,depth+1)));
 if(depth>1)actions.append(button('Remove group',()=>{el.remove();invalidate();},'danger'));
 el.append(legend,logic.box,children,actions);
 el.readNode=()=>({kind:'group',logic:logic.s.value,children:Array.from(children.children).map(node=>node.readNode())});
 container.append(el);condition(children);invalidate();
}
$('name').addEventListener('input',invalidate);
$('preview').addEventListener('click',()=>{try{
 draft=createDraft($('name').value,$('rules').firstElementChild.readNode());
 $('output').textContent=JSON.stringify(draft,null,2);$('status').textContent='Validated neutral audience draft; no Adobe compatibility claim.';$('export').disabled=false;
 const evaluations=Object.entries(fixtures).map(([name,v])=>[name,explainDraft(draft,v)]);
 $('eligibility').textContent=evaluations.map(([name,result])=>name+': '+result.outcome).join('\n');
 const lines=(node,indent='')=>node.kind==='group'
   ?[indent+node.path+' · '+node.logic+' · '+node.outcome+' — '+node.reason,...node.children.flatMap(child=>lines(child,indent+'  '))]
   :[indent+node.path+' · '+signalNames[node.signal]+' '+operatorNames[node.operator].toLowerCase()+' '+node.expected+' — '+node.outcome+' (observed: '+(node.observed??'absent')+'). '+node.reason];
 $('trace').textContent=evaluations.map(([name,result])=>[name,...lines(result.tree)].join('\n')).join('\n\n');
 const review=reviewMapping(draft);$('mapping').textContent=review.conditions.map(c=>c.path+' · '+c.signal+' → '+c.category+(c.candidateEvaluator?' · candidate evaluator “'+c.candidateEvaluator+'”':'')+' ('+c.status+')\n'+c.note).join('\n\n')+'\n\n'+review.grouping+(review.groupRisks.length?'\n\n'+review.groupRisks.map(r=>r.path+' · '+r.signal+' — '+r.note).join('\n\n'):'');
 }catch(e){invalidate();$('status').textContent=e.message;}});
$('export').addEventListener('click',()=>{if(!draft)return;const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='signalharrier-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('status').textContent='Draft JSON export prepared.';});
group($('rules'),1);
