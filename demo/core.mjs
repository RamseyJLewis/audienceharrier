// Versioned neutral AST. This is deliberately not an Adobe API schema.
const pick=(values)=>Object.freeze({type:'enum',values:Object.freeze(values),operators:Object.freeze(['equals','not_equals'])});
const number=Object.freeze({type:'integer',values:Object.freeze([0,1,2,3,4,5]),operators:Object.freeze(['equals','not_equals','at_least','at_most'])});
export const catalog=Object.freeze({pageType:pick(['product','homepage','checkout']),deviceType:pick(['desktop','mobile','tablet']),visitorType:pick(['new','returning']),locale:pick(['en-US','en-GB','pt-BR']),cartItems:number});
export const signalNames=Object.freeze({pageType:'Page type',deviceType:'Device type',visitorType:'Visitor type',locale:'Locale',cartItems:'Synthetic cart items (0–5)'});
export const operatorNames=Object.freeze({equals:'Equals',not_equals:'Does not equal',at_least:'At least',at_most:'At most'});
export const signals=Object.freeze(Object.fromEntries(Object.entries(catalog).map(([k,v])=>[k,v.values])));
export const LIMITS=Object.freeze({conditions:12,depth:3,groups:6,nodes:18});
const SCHEMA='harrier-audience-draft/2';
export function record(value,expected,optional=false){
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error('Expected a plain object.');
 const d=Object.getOwnPropertyDescriptors(value),keys=Reflect.ownKeys(d);
 if(keys.some(k=>typeof k!=='string'||!expected.includes(k)||!Object.hasOwn(d[k],'value')||!d[k].enumerable))throw Error('Unexpected or unsafe field.');
 if(!optional&&expected.some(k=>!Object.hasOwn(d,k)))throw Error('Missing required field.');
 return Object.fromEntries(keys.map(k=>[k,d[k].value]));
}
function list(value,max){
 if(Array.isArray(value)&&value.length===0)throw Error('Every group needs at least one condition or group.');
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length<1||value.length>max)throw Error('Invalid group size.');
 const d=Object.getOwnPropertyDescriptors(value);
 if(Reflect.ownKeys(d).length!==value.length+1)throw Error('Sparse or malformed group.');
 return Array.from({length:value.length},(_,i)=>{const entry=d[i];if(!entry||!Object.hasOwn(entry,'value'))throw Error('Unsafe rule list.');return entry.value;});
}
function validVal(signal,value){return Object.hasOwn(catalog,signal)&&catalog[signal].values.includes(value);}
export function validateTree(root){
 const state={conditions:0,groups:0,nodes:0};
 function walk(value,depth){
  if(depth>LIMITS.depth+1||++state.nodes>LIMITS.nodes)throw Error('Audience tree exceeds supported complexity.');
  // Inspect the discriminant without invoking caller-supplied getters.
  const kind=Object.getOwnPropertyDescriptor(value??{},'kind')?.value;
  if(kind==='group'){
   if(depth>LIMITS.depth||++state.groups>LIMITS.groups)throw Error('Nested group limit exceeded.');
   const node=record(value,['kind','logic','children']);
   if(!['AND','OR'].includes(node.logic))throw Error('Invalid group logic.');
   const children=list(node.children,LIMITS.nodes).map(child=>walk(child,depth+1));
   const seen=new Set();
   for(const c of children){const key=JSON.stringify(c);if(seen.has(key))throw Error('Remove duplicate sibling conditions or groups.');seen.add(key);}
   return {kind:'group',logic:node.logic,children};
  }
  if(kind==='condition'){
   if(++state.conditions>LIMITS.conditions)throw Error('Maximum 12 conditions.');
   const node=record(value,['kind','signal','operator','value']);
   if(typeof node.signal!=='string'||!validVal(node.signal,node.value)||!catalog[node.signal].operators.includes(node.operator))throw Error('Select a supported signal, operator and fixture value.');
   return {kind:'condition',signal:node.signal,operator:node.operator,value:node.value};
  }
  throw Error('Unknown rule kind.');
 }
 const tree=walk(root,1);
 if(tree.kind!=='group'||state.conditions<1)throw Error('Root must be a nonempty group.');
 return tree;
}
// Control, line-separator, bidirectional-override, byte-order and unpaired surrogate
// characters can disguise an exported name. Joiners used by real scripts stay allowed.
const UNSAFE_NAME=/[\p{Cc}\p{Cs}\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/u;
export function createDraft(name,tree){
 const clean=typeof name==='string'?name.trim():'';
 if(!clean||clean.length>100||UNSAFE_NAME.test(clean))throw Error('Enter an audience name (1–100 characters, no control or text-direction characters).');
 return {schema:SCHEMA,name:clean,tree:validateTree(tree),source:'synthetic-fixture',vendorCompatibility:'unverified'};
}
// Compatibility wrapper for the original flat composer; export format is now version 2.
export function buildDraft(name,logic,rules){
 return createDraft(name,{kind:'group',logic,children:list(rules,LIMITS.conditions).map(r=>({kind:'condition',...record(r,['signal','operator','value'])}))});
}
export function parseDraft(value){
 const d=record(value,['schema','name','tree','source','vendorCompatibility']);
 if(d.schema!==SCHEMA||d.source!=='synthetic-fixture'||d.vendorCompatibility!=='unverified')throw Error('Unsupported draft schema or source.');
 return createDraft(d.name,d.tree);
}
export const fixtures=Object.freeze({
 returningDesktop:Object.freeze({pageType:'product',deviceType:'desktop',visitorType:'returning',locale:'en-US',cartItems:2}),
 mobileNew:Object.freeze({pageType:'homepage',deviceType:'mobile',visitorType:'new',locale:'pt-BR',cartItems:0}),
 incomplete:Object.freeze({pageType:'checkout',deviceType:'mobile'})
});
const comparisons=Object.freeze({equals:(a,b)=>a===b,not_equals:(a,b)=>a!==b,at_least:(a,b)=>a>=b,at_most:(a,b)=>a<=b});
export const compareValue=(operator,observed,expected)=>comparisons[operator](observed,expected);
// Three-valued group logic: a missing value never silently becomes a match or a failure.
export function decide(logic,outcomes){
 return logic==='AND'
  ?outcomes.includes('no-match')?'no-match':outcomes.includes('unknown')?'unknown':'match'
  :outcomes.includes('match')?'match':outcomes.includes('unknown')?'unknown':'no-match';
}
// Evaluate the validated rule once and retain why each synthetic condition
// matched, failed, or was unknown. No real visitor state is accepted.
export function explainDraft(draft,fixture){
 const safe=parseDraft(draft),values=record(fixture,Object.keys(catalog),true);
 if(Object.entries(values).some(([signal,v])=>!validVal(signal,v)))throw Error('Unsupported synthetic fixture value.');
 function visit(node,path){
  if(node.kind==='group'){
   const children=node.children.map((child,i)=>visit(child,[...path,i+1]));
   const outcome=decide(node.logic,children.map(child=>child.outcome));
   const reason=node.logic==='AND'
     ?outcome==='match'?'Every child matched.':outcome==='no-match'?'At least one child did not match.':'No child failed, but at least one is unknown.'
     :outcome==='match'?'At least one child matched.':outcome==='no-match'?'Every child did not match.':'No child matched, but at least one is unknown.';
   return {kind:'group',path:path.join('.')||'root',logic:node.logic,outcome,reason,children};
  }
  const {signal,operator,value:expected}=node;
  const base={kind:'condition',path:path.join('.'),signal,operator,expected};
  if(!Object.hasOwn(values,signal))return {...base,observed:null,outcome:'unknown',reason:'Signal absent from this synthetic fixture.'};
  const observed=values[signal];
  const matched=compareValue(operator,observed,expected);
  return {...base,observed,outcome:matched?'match':'no-match',reason:matched?'Condition satisfied.':'Condition not satisfied.'};
 }
 const tree=visit(safe.tree,[]);
 return {schema:'harrier-audience-eligibility/1',source:'synthetic-fixture',outcome:tree.outcome,tree};
}
export function evaluateDraft(draft,fixture){return explainDraft(draft,fixture).outcome;}
