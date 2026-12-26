import {reviewMapping} from './mapping-review.mjs';
import {analyzeDraft,describeDraft,summarizeOutcome} from './audience-analysis.mjs';
import {capabilities,statusLabels} from './capabilities.mjs';
import {MAX_DRAFT_BYTES,examples,readSavedFile} from './drafts.mjs';
import {buildWorksheet,buildWorksheetPage,reviewWorksheet} from './worksheet.mjs';
import {TERMS_SCHEMA,VALUE_LENGTH,parseTerms,termSignals} from './site-terms.mjs';
import {createWorkHistory} from './work-history.mjs';
import {PARAMETER_LENGTH} from './parameter-names.mjs';
import {catalog,signalNames,operatorNames,createDraft,explainDraft,fixtures,LIMITS} from './core.mjs';
const $=id=>document.getElementById(id);
let draft=null,next=0;
const invalidate=()=>{relabel();draft=null;$('export').disabled=true;$('worksheet').disabled=$('worksheetPage').disabled=true;$('termsStatus').textContent='';$('testVisitors').textContent='';$('output').textContent='Validate after editing.';$('status').textContent='';$('exportStatus').textContent='';for(const notice of $('rules').querySelectorAll('.group-limit'))notice.textContent='';$('eligibility').textContent='';$('trace').textContent='';$('mapping').textContent='';$('outline').replaceChildren();$('checks').replaceChildren();$('coverage').textContent='';tryVisitor();$('name').removeAttribute('aria-invalid');$('nameError').textContent='';offerConfirmation();};
// Number visible rules by the same paths that explanations and checks use.
function relabel(){
 const root=$('rules').firstElementChild;if(!root)return;
 const visit=(el,path)=>{
  const name=path.join('.');
  if(el.dataset.kind==='group'){
   el.querySelector(':scope > legend').textContent=path.length?'Group '+name:'Root group';
   [...el.querySelector(':scope > .group-children').children].forEach((child,i)=>visit(child,[...path,i+1]));
  }else el.setAttribute('aria-label','Condition '+name);
  if(path.length)el.querySelector(el.dataset.kind==='group'?':scope > .actions > .danger':':scope > .danger').setAttribute('aria-label',(el.dataset.kind==='group'?'Remove group ':'Remove condition ')+name);
 };
 visit(root,[]);
}
function items(target,entries){target.replaceChildren(...entries.map(({text,className='',depth=0})=>{const li=document.createElement('li');li.textContent=text;li.className=className+(depth?' depth-'+depth:'');return li;}));}
// Keep keyboard users in place when the control they used disappears.
function removeAndFocus(el){const parent=el.parentElement,near=el.nextElementSibling??el.previousElementSibling;el.remove();invalidate();(near?.querySelector('select')??parent.parentElement.querySelector(':scope > .actions button')).focus();}
function field(label,id,entries){const box=document.createElement('div'),l=document.createElement('label'),s=document.createElement('select');l.htmlFor=id;l.textContent=label;s.id=id;for(const [value,text] of entries){const o=document.createElement('option');o.value=String(value);o.textContent=text;s.append(o);}box.append(l,s);return {box,s};}
function setOptions(select,entries){select.replaceChildren();for(const [value,text] of entries){const o=document.createElement('option');o.value=String(value);o.textContent=text;select.append(o);}}
function count(kind){return $('rules').querySelectorAll('[data-kind="'+kind+'"]').length;}
function button(label,action,kind=''){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=kind;b.addEventListener('click',action);return b;}
// The limits apply when someone adds a rule. Rules passed as `node` were already within them:
// they come from a checked draft or from this page, and undo must rebuild every one.
function condition(container,node=null){
 if(!node&&count('condition')>=LIMITS.conditions){return 'Maximum 12 conditions.';}
 const id=++next,row=document.createElement('div');row.className='rule';row.dataset.kind='condition';row.setAttribute('role','group');
 const a=field('Signal','signal-'+id,Object.entries(signalNames)),b=field('Operator','operator-'+id,[]),v=field('Value','value-'+id,[]);
 function refresh(){const entry=catalog[a.s.value];setOptions(b.s,entry.operators.map(x=>[x,operatorNames[x]]));setOptions(v.s,entry.values.map(x=>[x,String(x)]));invalidate();}
 a.s.addEventListener('change',refresh);b.s.addEventListener('change',invalidate);v.s.addEventListener('change',invalidate);
 row.append(a.box,b.box,v.box,button('Remove condition',()=>removeAndFocus(row),'danger'));
 row.readNode=()=>({kind:'condition',signal:a.s.value,operator:b.s.value,value:catalog[a.s.value].type==='integer'?Number(v.s.value):v.s.value});
 container.append(row);
 if(node)a.s.value=node.signal;
 refresh();
 if(node){b.s.value=node.operator;v.s.value=String(node.value);}
}
function group(container,depth,node=null){
 if(!node&&(depth>LIMITS.depth||count('group')>=LIMITS.groups||count('condition')>=LIMITS.conditions)){return 'Group depth or count limit reached.';}
 const id=++next,el=document.createElement('fieldset');el.className='rule-group';el.dataset.kind='group';
 const legend=document.createElement('legend');
 const logic=field('Match logic','logic-'+id,[['AND','All conditions (AND)'],['OR','Any condition (OR)']]);
 logic.s.addEventListener('change',invalidate);
 const children=document.createElement('div');children.className='stack group-children';
 const actions=document.createElement('div');actions.className='actions';
 // A new rule takes focus. It appears before the button, where a keyboard would have to go back for it.
 const limit=document.createElement('p');limit.className='status group-limit';limit.setAttribute('role','status');
 const add=build=>()=>{const before=children.childElementCount,message=build();if(children.childElementCount>before)children.lastElementChild.querySelector('select').focus();else limit.textContent=message??'';};
 actions.append(button('Add condition',add(()=>condition(children))));
 if(depth<LIMITS.depth)actions.append(button('Add group',add(()=>group(children,depth+1))));
 if(depth>1)actions.append(button('Remove group',()=>removeAndFocus(el),'danger'));
 el.append(legend,logic.box,children,actions,limit);
 el.readNode=()=>({kind:'group',logic:logic.s.value,children:Array.from(children.children).map(node=>node.readNode())});
 container.append(el);
 if(node){logic.s.value=node.logic;for(const child of node.children)child.kind==='group'?group(children,depth+1,child):condition(children,child);}
 else condition(children);
 invalidate();
}
// Site names are kept apart from the draft: the neutral export never contains them.
let terms=null;
const termInputs=termSignals.map(signal=>{
 const box=document.createElement('fieldset'),legend=document.createElement('legend');box.className='rule-group';legend.textContent=signalNames[signal];box.append(legend);
 const input=(label,id,max)=>{const wrap=document.createElement('div'),l=document.createElement('label'),i=document.createElement('input');l.htmlFor=i.id=id;l.textContent=label;i.maxLength=max;i.autocomplete='off';i.spellcheck=false;i.addEventListener('input',invalidate);wrap.append(l,i);box.append(wrap);return i;};
 const parameter=input('Parameter name','term-'+signal,PARAMETER_LENGTH);
 const values=catalog[signal].type==='integer'?[]:catalog[signal].values.map(value=>[value,input('Your value for “'+value+'”','term-'+signal+'-'+value,VALUE_LENGTH)]);
 $('terms').append(box);return {signal,parameter,values};
});
function readTerms(){
 const given={};
 for(const {signal,parameter,values} of termInputs){
  const filled=values.map(([value,i])=>[value,i.value.trim()]).filter(([,text])=>text);
  if(!parameter.value.trim()){if(filled.length)throw Error(signalNames[signal]+': enter a parameter name for these values.');continue;}
  given[signal]={parameter:parameter.value.trim(),...(values.length?{values:Object.fromEntries(filled)}:{})};
 }
 return parseTerms({schema:TERMS_SCHEMA,source:'entered-by-hand',terms:given});
}
function showTerms({terms:saved}){
 for(const {signal,parameter,values} of termInputs){parameter.value=saved[signal]?.parameter??'';for(const [value,i] of values)i.value=saved[signal]?.values?.[value]??'';}
 $('termsPanel').open=true;invalidate();
}
const typedTerms=()=>({terms:Object.fromEntries(termInputs.map(({signal,parameter,values})=>[signal,{parameter:parameter.value,values:Object.fromEntries(values.map(([value,i])=>[value,i.value]))}]))});
$('saveTerms').addEventListener('click',()=>{try{download(JSON.stringify(readTerms(),null,2),'application/json','signalharrier-site-names.json');work.prepare('site names',typedTerms());offerConfirmation();$('termsStatus').textContent='Site names file prepared. Check your downloads, then confirm that you have it. Until then it counts as unsaved.';}catch(e){$('termsStatus').textContent=e.message;}});
// Loading replaces the current rules or site names, so the other version stays one
// click away. Switching swaps the two, including any edits.
let fileRequest=0;
const snapshot=()=>({name:$('name').value,tree:$('rules').firstElementChild.readNode()});
const work=createWorkHistory(),current={rules:snapshot,'site names':typedTerms};
addEventListener('beforeunload',e=>{if(work.hasUnsaved({rules:snapshot(),'site names':typedTerms()}))e.preventDefault();});
const controls={rules:{undo:$('undo'),confirm:$('confirmDraft'),next:()=>$('export')},'site names':{undo:$('undoTerms'),confirm:$('confirmTerms'),next:()=>$('saveTerms')}};
function loaded(message){
 for(const [kind,{undo}] of Object.entries(controls)){const slot=work.slot(kind);undo.hidden=!slot;undo.textContent=slot?.showingLoaded===false?'Return to loaded '+kind:'Undo loading '+kind;}
 $('loadStatus').textContent=message;
}
// Offered only while the file last prepared still matches what is on the page.
function offerConfirmation(){if(!$('rules').firstElementChild)return;for(const [kind,{confirm}] of Object.entries(controls))confirm.hidden=!work.awaitsConfirmation(kind,current[kind]());}
for(const [kind,{undo,confirm,next}] of Object.entries(controls)){
 confirm.addEventListener('click',()=>{work.confirm(kind);offerConfirmation();const to=next();(to.disabled?$('preview'):to).focus();});
 undo.addEventListener('click',()=>{
  fileRequest++;const state=work.swap(kind,current[kind]());
  const message=work.slot(kind).showingLoaded?'Loaded '+kind+' restored, with your edits.':'Previous '+kind+' restored. The loaded '+kind+' and your edits to them are kept.';
  if(kind==='rules')load(state,message);else{showTerms(state);loaded(message);}
  undo.focus();
 });
}
// Every load goes through here. If it would lose unsaved work for good, ask first.
let agreed=null;
function replace(kind,apply){
 const go=()=>{work.keep(kind,current[kind]());apply();work.markSaved(kind,current[kind]());};
 const lost=work.lostByLoading(kind,current[kind]());
 if(!lost){go();return;}
 agreed=go;
 $('discardText').textContent=(kind==='rules'?'Your earlier rules “'+lost.name+'”':'The site names you entered earlier')+' have not been saved to a file you confirmed. Loading now discards them for good.';
 $('discardHelp').textContent='To save them, keep your work, choose “'+controls[kind].undo.textContent+'” and '+(kind==='rules'?'export the draft.':'select Save site names.');
 $('discard').returnValue='';$('discard').showModal();
}
$('discardKeep').addEventListener('click',()=>$('discard').close(''));
$('discardGo').addEventListener('click',()=>$('discard').close('discard'));
$('discard').addEventListener('close',()=>{const go=agreed;agreed=null;if($('discard').returnValue==='discard')go();else $('loadStatus').textContent='Nothing was loaded. Your work is unchanged.';});
function load({name,tree},message){
 $('rules').replaceChildren();$('name').value=name;group($('rules'),1,tree);
 loaded(message);
}
for(const {id,name} of examples){const o=document.createElement('option');o.value=id;o.textContent=name;$('example').append(o);}
$('loadExample').addEventListener('click',()=>{fileRequest++;const chosen=examples.find(e=>e.id===$('example').value);replace('rules',()=>load(chosen,'Example loaded. Validate it to see the results.'));});
$('openDraft').addEventListener('change',async()=>{
 const input=$('openDraft'),file=input.files[0];if(!file)return;
 const request=++fileRequest;
 try{
  if(file.size>MAX_DRAFT_BYTES)throw Error('The file is larger than 64 KB.');
  let bytes;try{bytes=await file.arrayBuffer();}catch{throw Error('The file could not be read.');}
  // A newer choice wins if two files are opened in quick succession.
  if(request!==fileRequest)return;
  const opened=readSavedFile(bytes);
  if(opened.kind==='terms'){replace('site names',()=>{showTerms(opened.value);loaded('Site names opened. Your rules are unchanged.');});return;}
  replace('rules',()=>load(opened.value,'Draft opened. Validate it to see the results.'));
 }catch(e){if(request===fileRequest)$('loadStatus').textContent='File not opened. '+e.message+' Your current rules are unchanged.';}
 finally{if(request===fileRequest)input.value='';}
});
$('capabilities').replaceChildren(...capabilities.map(({name,status,detail})=>{
 const li=document.createElement('li'),title=document.createElement('strong'),tag=document.createElement('span'),text=document.createElement('p');
 title.textContent=name;tag.textContent=statusLabels[status];tag.className='tag '+status;text.textContent=detail;li.append(title,tag,text);return li;
}));
$('name').addEventListener('input',invalidate);
// A made-up visitor assembled from catalog values. “Missing” leaves the signal out.
const visitorInputs=Object.entries(catalog).map(([signal,{type,values}])=>{
 const {box,s}=field(signalNames[signal],'visitor-'+signal,[['','Missing'],...values.map(value=>[value,String(value)])]);
 s.addEventListener('change',tryVisitor);$('visitor').append(box);
 return {signal,read:()=>s.value===''?undefined:type==='integer'?Number(s.value):s.value};
});
function tryVisitor(){
 if(!draft){$('visitorResult').textContent='Validate the audience first, then choose values here.';return;}
 const visitor=Object.fromEntries(visitorInputs.map(({signal,read})=>[signal,read()]).filter(([,value])=>value!==undefined));
 const {outcome,tree}=explainDraft(draft,visitor);
 $('visitorResult').textContent={match:'Match. ','no-match':'No match. ',unknown:'Unknown. '}[outcome]+summarizeOutcome(tree);
}
// A message helps only where someone can see it, also when the button is at the screen's edge.
const show=(id,message)=>{$(id).textContent=message;$(id).scrollIntoView({block:'nearest'});};
$('preview').addEventListener('click',()=>{
 // Check site names first, so a mistake there is reported next to those fields.
 try{terms=readTerms();}catch(e){invalidate();$('termsPanel').open=true;$('termsStatus').textContent=e.message;show('status','Site names need attention. '+e.message);return;}
 try{
 draft=createDraft($('name').value,$('rules').firstElementChild.readNode());
 $('output').textContent=JSON.stringify(draft,null,2);show('status','Validated neutral audience draft; no Adobe compatibility claim.');$('export').disabled=false;$('worksheet').disabled=$('worksheetPage').disabled=false;
 const evaluations=Object.entries(fixtures).map(([name,v])=>[name,explainDraft(draft,v)]);
 $('eligibility').textContent=evaluations.map(([name,result])=>name+': '+result.outcome+'\n  '+summarizeOutcome(result.tree)).join('\n');
 items($('outline'),describeDraft(draft).map(({path,depth,text})=>({text:(path==='root'?'':path+' · ')+text,depth})));
 tryVisitor();
 const {plan,blockers}=reviewWorksheet(draft,terms);
 $('testVisitors').textContent=blockers.length?'The worksheet cannot be signed off yet. '+blockers.map(b=>b.replace(' Fix the problems in section 2.',' See Audience checks.').replace(' Enter the ones listed in section 3.',' Add them under “Your site’s names”.')).join(' '):plan.visitors.length+' test visitors cover every condition. The worksheet lists them with a build checklist.';
 const analysis=analyzeDraft(draft);
 items($('checks'),analysis.findings.length?analysis.findings.map(f=>({text:(f.severity==='problem'?'Problem: ':'Warning: ')+f.message,className:f.severity})):[{text:'No contradictions or redundant rules found.'}]);
 $('coverage').textContent='Matches '+analysis.coverage.matched+' of '+analysis.coverage.total+' synthetic value combinations. This is not an audience size or traffic estimate. '+analysis.domain;
 if(analysis.findings.some(f=>f.severity==='problem'))show('status','Draft is valid, but part of it can never match. See Audience checks.');
 const lines=(node,indent='')=>node.kind==='group'
   ?[indent+node.path+' · '+node.logic+' · '+node.outcome+' — '+node.reason,...node.children.flatMap(child=>lines(child,indent+'  '))]
   :[indent+node.path+' · '+signalNames[node.signal]+' '+operatorNames[node.operator].toLowerCase()+' '+node.expected+' — '+node.outcome+' (observed: '+(node.observed??'absent')+'). '+node.reason];
 $('trace').textContent=evaluations.map(([name,result])=>[name,...lines(result.tree)].join('\n')).join('\n\n');
 const review=reviewMapping(draft);$('mapping').textContent=review.conditions.map(c=>c.path+' · '+c.signal+' → '+c.category+(c.candidateEvaluator?' · candidate evaluator “'+c.candidateEvaluator+'”':'')+' ('+c.status+')\n'+c.note).join('\n\n')+'\n\n'+review.grouping+(review.groupRisks.length?'\n\n'+review.groupRisks.map(r=>r.path+' · '+r.signal+' — '+r.note).join('\n\n'):'');
 }catch(e){invalidate();if(/audience name/.test(e.message)){$('nameError').textContent=e.message;$('name').setAttribute('aria-invalid','true');$('name').focus({preventScroll:true});$('name').parentElement.scrollIntoView({block:'nearest'});}else show('status',e.message);}});
function download(text,type,filename){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('export').addEventListener('click',()=>{if(!draft)return;download(JSON.stringify(draft,null,2),'application/json','signalharrier-draft.json');work.prepare('rules',snapshot());offerConfirmation();$('exportStatus').textContent='Draft JSON export prepared. Check your downloads, then confirm that you have it. Until then it counts as unsaved.';});
$('worksheetPage').addEventListener('click',()=>{if(!draft)return;download(buildWorksheetPage(draft,terms),'text/html','signalharrier-worksheet.html');$('exportStatus').textContent='Worksheet page prepared. Open it in a browser to read, tick off or print. Ticks are not saved.';});
$('worksheet').addEventListener('click',()=>{if(!draft)return;download(buildWorksheet(draft,terms),'text/markdown','signalharrier-worksheet.md');$('exportStatus').textContent='Worksheet prepared. It is a manual guide, not an Adobe import file.';});
group($('rules'),1);
for(const kind of Object.keys(current))work.markSaved(kind,current[kind]());
