// What a team calls each signal on its own site, typed in by hand. SignalHarrier
// never checks these names against a site or an Adobe account.
import {catalog,signalNames,record} from './core.mjs';
import {checkParameterName} from './parameter-names.mjs';
export const TERMS_SCHEMA='harrier-site-terms/1';
export const VALUE_LENGTH=64;
// Visitor and device type map to built-in Target categories, so they have no parameter.
export const termSignals=Object.freeze(['pageType','locale','cartItems']);
const UNSAFE=/[\p{Cc}\p{Cs}\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/u;
const PERSONAL=/@|:\/\/|\d(?:[\s().-]*\d){6}/;
const isNumber=text=>/^[+-]?(\d+\.?\d*|\.\d+)$/.test(text);
// Two values that Target might treat as equal cannot stand for different things.
const comparable=text=>isNumber(text)?'number:'+Number(text):'text:'+text.toLowerCase();
function siteValue(signal,value){
 const where=signalNames[signal]+': ';
 if(typeof value!=='string'||!value||value!==value.trim()||value.length>VALUE_LENGTH||UNSAFE.test(value))throw Error(where+'each site value needs 1–64 plain characters.');
 if(PERSONAL.test(value))throw Error(where+'a site value looks like an address, link or long number. Use category values only.');
 return value;
}
export function parseTerms(value){
 const t=record(value,['schema','source','terms']);
 if(t.schema!==TERMS_SCHEMA||t.source!=='entered-by-hand')throw Error('Unsupported site terms format.');
 const given=record(t.terms,termSignals,true),terms={},used=new Set();
 for(const signal of termSignals){
  if(!Object.hasOwn(given,signal))continue;
  const numeric=catalog[signal].type==='integer',entry=record(given[signal],numeric?['parameter']:['parameter','values']);
  let parameter;try{parameter=checkParameterName(entry.parameter);}catch(e){throw Error(signalNames[signal]+': '+e.message);}
  if(used.has(parameter.toLowerCase()))throw Error(signalNames[signal]+': this parameter is already used for another signal.');
  used.add(parameter.toLowerCase());
  if(numeric){terms[signal]={parameter};continue;}
  const listed=record(entry.values,catalog[signal].values,true),values={},seen=new Set();
  for(const name of catalog[signal].values){
   if(!Object.hasOwn(listed,name))continue;
   values[name]=siteValue(signal,listed[name]);
   const key=comparable(values[name]);
   if(seen.has(key))throw Error(signalNames[signal]+': two values are the same on your site, so a rule could not tell them apart.');
   seen.add(key);
  }
  terms[signal]={parameter,values};
 }
 return {schema:TERMS_SCHEMA,source:'entered-by-hand',terms};
}
export const emptyTerms=()=>parseTerms({schema:TERMS_SCHEMA,source:'entered-by-hand',terms:{}});
// What to send for one catalog value, or null when the team has not entered it.
export function siteTerm({terms},signal,value){
 const entry=Object.hasOwn(terms,signal)?terms[signal]:null;if(!entry)return null;
 const text=entry.values?(Object.hasOwn(entry.values,value)?entry.values[value]:null):String(value);
 return {parameter:entry.parameter,value:text};
}
