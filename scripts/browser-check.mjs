import assert from 'node:assert/strict';
import {runBrowserChecks} from './browser-harness.mjs';
import {PAPER,checkPrintedWorksheet} from './pdf-check.mjs';
await runBrowserChecks(async b=>{
 assert.ok(await b.evaluate('return document.images.length > 0 && [...document.images].every(i=>i.complete && i.naturalWidth>0 && i.getAttribute("alt")==="")'));
 assert.ok(await b.evaluate('return document.querySelector("link[rel=icon]")?.getAttribute("href")?.endsWith(".png") === true'));
 assert.equal(await b.evaluate('return getComputedStyle(document.body).backgroundColor'),'rgb(16, 24, 32)');
 assert.equal(await b.evaluate('return getComputedStyle(document.querySelector(".primary")).backgroundColor'),'rgb(169, 215, 191)');
 assert.equal(await b.evaluate('return getComputedStyle(document.querySelector(".primary")).color'),'rgb(16, 24, 32)');
 assert.equal(await b.disabled('#export'),true);
 assert.equal(await b.count('#capabilities li'),12);assert.match(await b.read('#capabilities'),/Adobe Target export or uploadNot built/);
 await b.accessible('start, desktop');
 // The browser asks before closing only while typed work exists nowhere else.
 const warns=()=>b.evaluate('const e=new Event("beforeunload",{cancelable:true});dispatchEvent(e);return e.defaultPrevented;');
 assert.equal(await warns(),false);
 await b.set('#name','Synthetic <img src=x>');
 await b.set('#signal-2','visitorType');await b.set('#value-2','returning');
 await b.focus('#preview');await b.keyboard('\uE007');
 assert.match(await b.read('#eligibility'),/returningDesktop: match/);assert.match(await b.read('#eligibility'),/incomplete: unknown/);assert.match(await b.read('#trace'),/Visitor type equals returning — unknown \(observed: absent\)/);
 assert.equal(await b.disabled('#export'),false);
 assert.match(await b.read('#visitorResult'),/^Unknown\. Not decided yet\. Still unknown/);
 assert.equal(await warns(),true);
 await b.set('#visitor-visitorType','returning');assert.equal(await warns(),true);assert.match(await b.read('#visitorResult'),/^Match\. .*was returning/);
 await b.set('#visitor-visitorType','new');assert.match(await b.read('#visitorResult'),/^No match\. .*was new/);assert.equal(await b.disabled('#export'),false);
 const addGroup=await b.evaluate('const e=Array.from(document.querySelectorAll("#rules button")).find(x=>x.textContent==="Add group");e.click();return true;');assert.ok(addGroup);
 assert.equal(await b.disabled('#export'),true);assert.equal(await b.read('#trace'),'');assert.match(await b.read('#visitorResult'),/Validate the audience first/);assert.equal(await b.count('[data-kind="group"]'),2);
 assert.deepEqual(await b.evaluate('return [...document.querySelectorAll("#rules legend, #rules .rule")].map(e=>e.getAttribute("aria-label")??e.textContent)'),['Root group','Condition 1','Group 2','Condition 2.1']);
 await b.set('#logic-3','OR');await b.set('#signal-4','cartItems');await b.set('#operator-4','at_least');await b.set('#value-4',2);
 await b.click('#preview');assert.equal(await b.disabled('#export'),false);
 const draft=JSON.parse(await b.download('#export','signalharrier-draft.json'));
 assert.equal(draft.schema,'harrier-audience-draft/2');assert.equal(draft.vendorCompatibility,'unverified');assert.equal(draft.tree.children[1].logic,'OR');assert.equal(draft.tree.children[1].children[0].value,2);assert.equal(await b.count('#output img'),0);assert.match(await b.read('#mapping'),/Custom parameter/);assert.match(await b.read('#trace'),/2\.1 · Synthetic cart items/);await b.click('#traceSummary');assert.equal(await b.evaluate('return document.querySelector("#traceSummary").parentElement.open'),true);await b.screenshot('audience-desktop');await b.evaluate('document.querySelector("#traceSummary").scrollIntoView({block:"center"})');await b.screenshot('audience-detail');
 // A download may fail unseen, so it stays unsaved until the user confirms the file.
 // The confirmation belongs to the exported version: it goes away on an edit and comes back.
 assert.equal(await b.hidden('#confirmDraft'),false);await b.set('#value-4',3);assert.equal(await b.hidden('#confirmDraft'),true);await b.set('#value-4',2);assert.equal(await b.hidden('#confirmDraft'),false);await b.click('#preview');
 assert.equal(await warns(),true);await b.click('#confirmDraft');assert.equal(await warns(),false);assert.equal(await b.hidden('#confirmDraft'),true);assert.equal(await b.active(),'export');
 const guide=await b.download('#worksheet','signalharrier-worksheet.md');
 assert.match(guide,/^# Audience worksheet: Synthetic \\<img src=x\\>\n/);assert.match(guide,/not an Adobe import file/);assert.match(guide,/\| Synthetic cart items \(0–5\) \|/);assert.match(await b.read('#testVisitors'),/cannot be signed off yet.*site names are missing/);
 // Site names reach the worksheet, never the neutral draft, and mistakes are explained.
 await b.set('#term-cartItems','customer.email');await b.click('#preview');assert.equal(await b.disabled('#export'),true);assert.match(await b.read('#termsStatus'),/identifier or personal data/);
 await b.set('#term-cartItems','cartCount');await b.click('#preview');assert.match(await b.read('#testVisitors'),/test visitors cover every condition/);assert.deepEqual(JSON.parse(await b.read('#output')),draft);
 assert.match(await b.download('#worksheet','signalharrier-worksheet.md'),/\| cartCount \| 2 \|/);
 assert.equal(await warns(),true);const names=await b.download('#saveTerms','signalharrier-site-names.json');assert.equal(await warns(),true);await b.click('#confirmTerms');assert.equal(await warns(),false);
 await b.set('#term-cartItems','');await b.chooseFile('#openDraft','names.json',names);await b.waitFor('#loadStatus',/Site names opened/);
 assert.equal(await b.evaluate('return document.querySelector("#term-cartItems").value'),'cartCount');assert.equal(await b.evaluate('return [...document.querySelectorAll("#rules [data-kind]")].length'),4);
 // Typed site names are kept when a file replaces them.
 const typed=()=>b.evaluate('return document.querySelector("#term-cartItems").value');
 await b.set('#term-cartItems','editedName');await b.click('#undoTerms');assert.equal(await typed(),'');assert.equal(await b.read('#undoTerms'),'Return to loaded site names');assert.equal(await b.hidden('#undo'),true);
 await b.click('#undoTerms');assert.equal(await typed(),'editedName');assert.equal(await b.count('#rules [data-kind]'),4);await b.click('#preview');
 // The exported file reopens as the same draft; other files change nothing.
 const saved=JSON.stringify(draft);
 await b.evaluate('document.querySelector("#example").value="nested-precedence"');await b.click('#loadExample');
 assert.equal(await b.disabled('#export'),true);assert.equal(await b.evaluate('return document.querySelector("#name").value'),'English product pages, on mobile or tablet');
 assert.equal(await b.count('[data-kind="group"]'),3);assert.equal(await b.count('[data-kind="condition"]'),5);
 await b.chooseFile('#openDraft','not-a-draft.json','person@example.invalid');await b.waitFor('#loadStatus',/not valid JSON.*unchanged/);assert.doesNotMatch(await b.read('#loadStatus'),/person@/);
 assert.equal(await b.count('[data-kind="condition"]'),5);
 await b.chooseFile('#openDraft','saved.json',saved);await b.waitFor('#loadStatus',/Draft opened/);await b.click('#preview');assert.deepEqual(JSON.parse(await b.read('#output')),draft);
 // Edits made after a load survive undoing it.
 await b.set('#name','Edited after loading');await b.click('#undo');assert.equal(await b.count('[data-kind="condition"]'),5);assert.match(await b.read('#loadStatus'),/your edits to them are kept/);
 assert.equal(await b.read('#undo'),'Return to loaded rules');assert.equal(await b.active(),'undo');
 // The hidden version still holds an unsaved edit.
 assert.equal(await warns(),true);
 await b.click('#undo');assert.equal(await b.evaluate('return document.querySelector("#name").value'),'Edited after loading');assert.equal(await b.count('[data-kind="condition"]'),2);assert.equal(await b.read('#undo'),'Undo loading rules');
 // Browsing examples keeps unsaved rules one click away.
 await b.click('#loadExample');await b.click('#loadExample');assert.equal(await warns(),true);
 await b.click('#undo');assert.equal(await b.evaluate('return document.querySelector("#name").value'),'Edited after loading');
 const name=()=>b.evaluate('return document.querySelector("#name").value'),asked=()=>b.evaluate('return document.querySelector("#discard").open');
 // Review of PR 14: edit A, load B, edit B, load C. A must survive unless the user agrees.
 await b.click('#undo');await b.set('#name','Edited example');await b.focus('#loadExample');await b.keyboard('\uE007');
 assert.equal(await asked(),true);assert.match(await b.read('#discardText'),/“Edited after loading”.*for good/);assert.equal(await b.active(),'discardKeep');await b.accessible('discard question');await b.screenshot('audience-discard');
 // Tab reaches both answers and never the page behind. Escape returns to the button used.
 const inside=()=>b.evaluate('const e=document.activeElement;return e===document.body||e.closest("#discard")!==null');
 await b.keyboard('\uE004');assert.equal(await b.active(),'discardGo');for(let i=0;i<4;i++){await b.keyboard('\uE004');assert.equal(await inside(),true);}
 await b.keyboard('\uE00C');assert.equal(await asked(),false);await b.waitFor('#loadStatus',/Nothing was loaded/);assert.equal(await b.active(),'loadExample');assert.equal(await name(),'Edited example');
 await b.click('#undo');assert.equal(await name(),'Edited after loading');await b.click('#undo');assert.equal(await name(),'Edited example');
 // Opening a file asks too.
 const opens=(file,text)=>b.chooseFile('#openDraft',file,text),asks=()=>b.waitFor('#discard[open] #discardText',/for good/);
 await opens('saved.json',saved);await asks();await b.click('#discardKeep');await b.waitFor('#loadStatus',/Nothing was loaded/);assert.equal(await name(),'Edited example');
 // What a screen reader is given: the question names itself, says what would be lost and
 // hides the page behind it, and the answer is announced.
 await opens('saved.json',saved);await asks();
 const question=await b.spoken(),dialog=question.find(n=>n.role==='dialog');
 assert.equal(dialog.name,'Discard unsaved work?');assert.match(dialog.description,/for good.*keep your work/s);assert.equal(dialog.modal,true);
 assert.deepEqual(question.filter(n=>n.role==='button').map(n=>n.name),['Keep my work','Discard and load']);
 await b.click('#discardKeep');await b.waitFor('#loadStatus',/Nothing was loaded/);
 const page=await b.spoken();
 assert.ok(page.filter(n=>n.role==='status').every(n=>n.live==='polite'));
 // Five fixed places for messages, and one in each group for its own limits. Nothing else may announce.
 assert.deepEqual(await b.evaluate('return [...document.querySelectorAll("[role=status]")].map(e=>e.id).filter(Boolean)'),['loadStatus','termsStatus','status','visitorResult','exportStatus']);
 const groupPlaces=await b.evaluate('return [...document.querySelectorAll("#rules .rule-group")].map(g=>g.querySelectorAll(":scope > .group-limit[role=status]").length)');
 assert.ok(groupPlaces.length>1&&groupPlaces.every(n=>n===1),groupPlaces.join());
 assert.equal(await b.evaluate('return document.querySelectorAll("[role=status]").length'),5+groupPlaces.length);
 assert.equal(page.filter(n=>n.role==='status').length,5+groupPlaces.length,'Every place stays available to a screen reader while it is empty');
 for(const role of ['combobox','textbox','button','region','checkbox'])for(const n of page.filter(n=>n.role===role))assert.ok(n.name,'A '+role+' has no name: '+JSON.stringify(n));
 const ruleNames=await b.evaluate('return [...document.querySelectorAll("#rules legend, #rules .rule")].map(e=>e.getAttribute("aria-label")??e.textContent)'),groups=page.filter(n=>n.role==='group').map(n=>n.name);
 assert.ok(ruleNames.length>1&&ruleNames.every(name=>groups.includes(name)),groups.join());
 // Site names have their own history, so opening them keeps both versions of the rules.
 await b.set('#term-cartItems','typedName');
 const openNames=async()=>{await opens('names.json',names);await asks();assert.match(await b.read('#discardText'),/site names you entered/);};
 await b.click('#undoTerms');const older=await typed();await b.click('#undoTerms');assert.equal(await typed(),'typedName');assert.equal(older,'');
 await opens('names.json',names);await b.waitFor('#loadStatus',/Site names opened/);assert.equal(await asked(),false);assert.equal(await typed(),'cartCount');assert.equal(await name(),'Edited example');
 await b.click('#undo');assert.equal(await name(),'Edited after loading');await b.click('#undo');
 await b.set('#term-cartItems','secondName');await openNames();
 await b.click('#discardKeep');assert.equal(await typed(),'secondName');await b.click('#undoTerms');assert.equal(await typed(),'typedName');await b.click('#undoTerms');
 await openNames();await b.click('#discardGo');await b.waitFor('#loadStatus',/Site names opened/);assert.equal(await typed(),'cartCount');assert.equal(await name(),'Edited example');
 // Agreeing discards only the older version; the current one becomes the undo step.
 await opens('saved.json',saved);await asks();await b.click('#discardGo');await b.waitFor('#loadStatus',/Draft opened/);
 await b.click('#undo');assert.equal(await name(),'Edited example');await b.click('#undo');await b.click('#preview');
 // Every panel open, with nested rules and results, at each width.
 const sections=open=>b.evaluate('document.querySelectorAll("details").forEach(d=>{d.open=arguments[0];})',open);
 await sections(true);await b.accessible('results, desktop');
 // Stands in for a 1280 px window at 200% and 400% zoom, which leave 640 px and 320 px of
 // room. It checks reflow, not the browser's own zoom.
 await b.viewport(640,450);await b.layout(640);await b.accessible('results, 640 px');
 await b.viewport(320,844,true);await b.layout(320);await b.accessible('results, 320 px');
 await b.viewport(390,844,true);await b.layout(390);await b.accessible('results, mobile');
 await sections(false);await b.screenshot('audience-mobile');
 await b.evaluate('Array.from(document.querySelectorAll("#rules button")).find(x=>x.textContent==="Remove group").click()');assert.equal(await b.disabled('#export'),true);
 // Focus moves to a usable control when the focused rule is removed.
 assert.match(await b.evaluate('return document.activeElement.id'),/^signal-/);
 // A contradiction is explained but the neutral draft stays exportable.
 await b.evaluate('Array.from(document.querySelectorAll("#rules button")).find(x=>x.textContent==="Add condition").click()');
 const added=await b.evaluate('const e=[...document.querySelectorAll("#rules select[id^=signal-]")].at(-1);return e.id.split("-")[1];');
 await b.set('#signal-'+added,'visitorType');await b.set('#value-'+added,'new');await b.click('#preview');
 assert.match(await b.read('#checks'),/Problem: This audience can never match/);assert.match(await b.read('#coverage'),/Matches 0 of 2.*whole numbers from zero up/);assert.match(await b.read('#status'),/can never match/);
 assert.match(await b.read('#outline'),/Visitor type is new/);assert.match(await b.read('#eligibility'),/Does not match because these fail/);
 await b.layout(390);await b.accessible('contradiction, mobile');await b.evaluate('document.querySelector("#outline").scrollIntoView()');await b.screenshot('audience-contradiction-mobile');
 await b.set('#name','');await b.click('#preview');assert.equal(await b.evaluate('return document.activeElement.id+document.querySelector("#name").getAttribute("aria-invalid")'),'nametrue');assert.equal(await b.disabled('#export'),true);await b.accessible('name error, mobile');
 // The message is under the field that takes focus, and both are on the screen, wherever the button was.
 // Browsers scroll in whole pixels, so allow less than one.
 const onScreen=selector=>b.evaluate('const r=document.querySelector(arguments[0]).getBoundingClientRect();return r.height>0&&r.top>-1&&r.bottom<innerHeight+1',selector);
 for(const [width,height,mobile] of [[1280,900,false],[390,844,true]]){
  await b.viewport(width,height,mobile);await b.evaluate('document.querySelector("#preview").scrollIntoView({block:"end"})');await b.click('#preview');
  assert.match(await b.read('#nameError'),/^Enter an audience name/);assert.equal(await b.read('#status'),'');assert.equal(await b.active(),'name');
  for(const part of ['label[for=name]','#name','#nameError'])assert.ok(await onScreen(part),part+' at '+width+': '+await b.evaluate('const r=document.querySelector(arguments[0]).getBoundingClientRect();return [r.top,r.bottom,innerHeight].join()',part));
  assert.ok(await b.evaluate('const field=document.querySelector("#name").getBoundingClientRect(),note=document.querySelector("#nameError").getBoundingClientRect();return note.top>=field.bottom&&note.top-field.bottom<20'));
 }
 assert.match((await b.spoken()).find(n=>n.role==='textbox'&&n.name==='Audience name').description,/^Enter an audience name/);
 await b.set('#name','Named again');assert.equal(await b.read('#nameError'),'');assert.equal(await b.evaluate('return document.querySelector("#name").hasAttribute("aria-invalid")'),false);await b.set('#name','');await b.click('#preview');
 // The worksheet page and the guide work on their own, at phone width too.
 await b.click('#loadExample');if(await asked())await b.click('#discardGo');await b.waitFor('#loadStatus',/Example loaded/);await b.click('#preview');
 const sheet=await b.download('#worksheetPage','signalharrier-worksheet.html');assert.match(sheet,/^<!DOCTYPE html>/);
 await b.openDownload('signalharrier-worksheet.html');await b.layout(390);await b.accessible('worksheet page, mobile');
 assert.equal(await b.evaluate('return performance.getEntriesByType("resource").length'),0);
 await b.viewport(1280,900);await b.accessible('worksheet page, desktop');await b.screenshot('worksheet-page');
 // All five signals and the longest site values, printed on real paper sizes. Some
 // browsers ignore the page's landscape setting, so portrait has to work as well.
 await b.visit('index.html');
 const long=(prefix,value)=>(prefix+value.replace(/\W/g,'')+'_abcdefghijklmnopqrstuvwxyz_ABCDEFGHIJKLMNOPQRSTUVWXYZ_xxxxxxxxxx').slice(0,64);
 for(const [signal,values] of [['pageType',['product','homepage','checkout']],['locale',['en-US','en-GB','pt-BR']],['cartItems',[]]]){await b.set('#term-'+signal,signal+'ParameterNameThatIsLongForOneTarget');for(const value of values)await b.set('#term-'+signal+'-'+value,long(signal[0],value));}
 const c=(signal,operator,value)=>({kind:'condition',signal,operator,value});
 const widest={...draft,name:'W'.repeat(100),tree:{kind:'group',logic:'AND',children:[c('visitorType','equals','returning'),c('pageType','not_equals','checkout'),c('locale','equals','en-US'),c('cartItems','at_least',2),{kind:'group',logic:'OR',children:[c('deviceType','equals','mobile'),c('deviceType','equals','tablet')]}]}};
 await b.chooseFile('#openDraft','widest.json',JSON.stringify(widest));await b.waitFor('#loadStatus',/Draft opened/);await b.click('#preview');
 assert.match(await b.read('#testVisitors'),/test visitors cover every condition/);
 await b.download('#worksheetPage','signalharrier-worksheet.html');
 await b.download('#saveTerms','signalharrier-site-names.json');await b.click('#confirmTerms');assert.equal(await warns(),false);
 await b.openDownload('signalharrier-worksheet.html');
 const tables=await b.evaluate('return [...document.querySelectorAll("table")].map(t=>[...t.rows].map(r=>[...r.cells].map(c=>c.textContent)))');
 assert.deepEqual(tables.map(t=>[t.length,t[0].length]),[[7,7],[8,9],[6,8]]);
 // Every table offers its column names, and every checklist box says what it is for.
 const heard=await b.spoken();assert.deepEqual(heard.filter(n=>n.role==='columnheader').map(n=>n.name),tables.flatMap(t=>t[0]));
 const boxes=heard.filter(n=>n.role==='checkbox');assert.ok(boxes.length>5);assert.ok(boxes.every(n=>n.name.length>20));assert.equal(heard.filter(n=>n.role==='table').length,3);
 for(const paper of ['A4','Letter'])for(const landscape of [true,false]){
  // Chrome follows the page's landscape setting, so clear it to print like a browser that does not.
  if(!landscape)await b.evaluate('const s=document.createElement("style");s.id="portrait";s.textContent="@page{size:auto}";document.head.append(s)');
  const pdf=await b.printPaper(PAPER[paper],landscape,'worksheet-'+paper.toLowerCase()+(landscape?'-landscape':'-portrait'));
  assert.ok(await checkPrintedWorksheet(pdf,{paper,landscape,tables})<=8);
  await b.evaluate('document.querySelector("#portrait")?.remove()');
 }
 await b.viewport(320,844,true);await b.layout(320);await b.accessible('widest worksheet, 320 px');await b.viewport(640,450);await b.layout(640);await b.accessible('widest worksheet, 640 px');await b.viewport(1280,900);
 await b.visit('guide.html');assert.equal(await b.read('h1'),'SignalHarrier user guide');await b.accessible('guide, desktop');await b.screenshot('guide-desktop');
 await b.viewport(320,844,true);await b.layout(320);await b.accessible('guide, 320 px');
 await b.viewport(640,450);await b.layout(640);await b.accessible('guide, 640 px');
 await b.evaluate('document.querySelector(".guide > p:last-child a").click()');await b.waitFor('h1',/^SignalHarrier$/);
 assert.deepEqual(await b.evaluate('const a=document.querySelector(".lead a");return [a.getAttribute("href"),a.target,a.rel]'),['./guide.html','_blank','noopener']);
 // Undo rebuilds typed rules exactly, even unfinished ones that are already at the limits:
 // here an empty group comes after all 12 conditions, and all 6 groups are used.
 await b.visit('index.html');await b.viewport(1280,900);
 const rules=()=>b.evaluate(`const read=e=>e.dataset.kind==='group'
  ?{logic:e.querySelector(':scope > div > select').value,children:[...e.querySelector(':scope > .group-children').children].map(read)}
  :[...e.querySelectorAll('select')].map(s=>s.value);
  return {name:document.querySelector('#name').value,tree:read(document.querySelector('#rules').firstElementChild)};`);
 const groupButton=(index,label)=>b.evaluate(`const g=document.querySelectorAll('#rules [data-kind="group"]')[arguments[0]];
  [...g.querySelectorAll(':scope > .actions button')].find(x=>x.textContent===arguments[1]).click();`,index,label);
 const emptyGroup=index=>b.evaluate(`document.querySelectorAll('#rules [data-kind="group"]')[arguments[0]].querySelector(':scope > .group-children .danger').click()`,index);
 const add=async(index,label,times=1)=>{for(let i=0;i<times;i++)await groupButton(index,label);};
 await add(0,'Add group',5);for(let i=2;i<=5;i++)await emptyGroup(i);
 await add(1,'Add condition',10);
 await b.evaluate(`const set=(e,v)=>{e.value=v;e.dispatchEvent(new Event('change'));};
  const [first,second]=document.querySelectorAll('#rules .rule');
  const pick=(row,values)=>row.querySelectorAll('select').forEach((s,i)=>set(s,values[i]));
  pick(first,['cartItems','at_most','4']);pick(second,['locale','not_equals','pt-BR']);
  set(document.querySelectorAll('#rules [data-kind="group"]')[5].querySelector('select'),'OR');`);
 await b.set('#name','  Unfinished rules ');
 const unfinished=await rules();
 assert.deepEqual(unfinished.tree.children.map(x=>x.children?.length??'condition'),['condition',11,0,0,0,0]);
 assert.deepEqual(unfinished.tree.children[0],['cartItems','at_most','4']);assert.equal(unfinished.tree.children[5].logic,'OR');
 await b.click('#loadExample');assert.equal(await b.read('#loadStatus'),'Example loaded. Validate it to see the results.');const example=await rules();
 for(let i=0;i<2;i++){
  await b.click('#undo');assert.deepEqual(await rules(),unfinished);assert.match(await b.read('#loadStatus'),/^Previous rules restored/);assert.equal(await b.read('#status'),'');
  await b.click('#undo');assert.deepEqual(await rules(),example);
 }
 // The limits still hold for whoever goes on editing the restored rules, and an empty
 // group is still refused as a draft.
 // Each message appears in the group whose button was used, and validating clears them all.
 const limits=()=>b.evaluate(`return [...document.querySelectorAll('#rules [data-kind="group"]')].map(g=>g.querySelector(':scope > .group-limit').textContent)`);
 await b.click('#undo');
 await add(1,'Add condition');assert.deepEqual(await limits(),['','Maximum 12 conditions.','','','','']);
 await add(0,'Add group');assert.deepEqual(await limits(),['Group depth or count limit reached.','Maximum 12 conditions.','','','','']);assert.deepEqual(await rules(),unfinished);
 await b.click('#preview');assert.equal(await b.disabled('#export'),true);assert.deepEqual(await rules(),unfinished);assert.deepEqual(await limits(),Array(6).fill(''));
 // The message appears just below the button, on the screen even when the button was at its bottom edge.
 await b.viewport(390,844,true);
 for(const block of ['center','end']){
  await b.evaluate('document.querySelector("#preview").scrollIntoView({block:arguments[0]})',block);await b.click('#preview');
  assert.ok((await b.read('#status')).length>0);assert.ok(await onScreen('#status'),'validation message, button at '+block+': '+await b.evaluate('const r=document.querySelector("#status").getBoundingClientRect();return [r.top,r.bottom,innerHeight].join()'));
  assert.ok(await b.evaluate('const gap=document.querySelector("#status").getBoundingClientRect().top-document.querySelector("#preview").getBoundingClientRect().bottom;return gap>=0&&gap<100'));
 }
 console.log('Audience: keyboard validation, nested typed rule, unknown eligibility, invalidation, local download, build worksheet, reopening drafts, examples, undo, synthetic visitor, contradiction checks, focus recovery, questions before unsaved work is lost, worksheet page, guide, mobile layout and automated accessibility checks.');
});
