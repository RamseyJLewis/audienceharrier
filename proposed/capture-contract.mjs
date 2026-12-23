// PROPOSED, NOT WIRED TO ANYTHING. This is the policy a future capture tool would
// have to pass, written as pure functions so it can be reviewed and tested now.
// It reads no page, tab, cookie, storage or network, and it accepts only synthetic
// origins. It is not part of the preview package.
import {catalog,record} from '../demo/core.mjs';

export const CONTRACT_SCHEMA='harrier-capture-contract/1-proposed';
export const LIMITS=Object.freeze({contractDays:30,sessionMs:60_000,parameterLength:64,sourceValues:12,sourceValueLength:64});
// Reserved top-level names (RFC 2606) can never be a real customer site.
const SYNTHETIC_HOST=/^[a-z0-9-]+(\.[a-z0-9-]+)*\.(invalid|test)$/;
// Second line of defense: contracts already list every parameter explicitly.
const SENSITIVE=new Set('id ids uid uuid guid ecid mcid mcmid mboxpc mbox party email mail phone token session cookie user customer account member login password auth profile address ip ssn hash url referrer query'.split(' '));
const words=name=>name.replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase().split(/[^a-z0-9]+/);
const DAY=86_400_000;

function parameterName(value,used){
 if(typeof value!=='string'||value.length>LIMITS.parameterLength||!/^[A-Za-z][A-Za-z0-9._-]*$/.test(value))throw Error('Invalid parameter name.');
 if(words(value).some(word=>SENSITIVE.has(word)))throw Error('Parameter name suggests an identifier or personal data.');
 if(used.has(value))throw Error('Each parameter may supply only one signal.');
 used.add(value);return value;
}
function valueMap(signal,value){
 const keys=value&&typeof value==='object'?Object.keys(value):[];
 if(!keys.length||keys.length>LIMITS.sourceValues)throw Error('Invalid value map.');
 const map=record(value,keys);
 for(const [from,to] of Object.entries(map))if(!from||from.length>LIMITS.sourceValueLength||!catalog[signal].values.includes(to))throw Error('Invalid value map.');
 return new Map(Object.entries(map));
}
// Validate a site contract. `now` is wall-clock milliseconds supplied by the caller.
export function parseContract(value,now){
 const c=record(value,['schema','environment','origin','approvedAt','expiresAt','signals']);
 if(c.schema!==CONTRACT_SCHEMA)throw Error('Unsupported contract schema.');
 if(c.environment!=='synthetic')throw Error('Only synthetic contracts are supported.');
 let url;try{url=new URL(c.origin);}catch{throw Error('Invalid origin.');}
 if(url.origin!==c.origin||url.protocol!=='https:'||url.port||!SYNTHETIC_HOST.test(url.hostname))throw Error('Origin must be an exact synthetic https origin.');
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(c.approvedAt)||!Number.isSafeInteger(c.expiresAt)||c.approvedAt>now||c.expiresAt<=now||c.expiresAt-c.approvedAt>LIMITS.contractDays*DAY)throw Error('Contract is not currently valid.');
 const names=c.signals&&typeof c.signals==='object'?Object.keys(c.signals):[];
 if(!names.length||names.some(name=>!Object.hasOwn(catalog,name)))throw Error('Contract may name only catalog signals.');
 const used=new Set(),signals=record(c.signals,names),rules=new Map();
 for(const name of names){
  const numeric=catalog[name].type==='integer',rule=record(signals[name],numeric?['parameter']:['parameter','values']);
  rules.set(name,{parameter:parameterName(rule.parameter,used),values:numeric?null:valueMap(name,rule.values)});
 }
 return Object.freeze({origin:c.origin,approvedAt:c.approvedAt,expiresAt:c.expiresAt,rules});
}

const refuse=code=>Object.freeze({ok:false,code});
const PAGE_FACTS=Object.freeze(['origin','documentId','topLevel','consent']);
// Page facts that must hold at every step. A trusted adapter reads them from the
// browser again each time; it must never reuse the values it passed at the start.
function contextProblem(value,contract,documentId){
 let now;try{now=record(value,PAGE_FACTS);}catch{return 'context-invalid';}
 if(now.origin!==contract.origin)return 'origin-mismatch';
 if(now.documentId!==documentId)return 'page-changed';
 if(now.topLevel!==true)return 'not-top-level';
 if(now.consent!=='granted')return 'consent-withdrawn';
 return null;
}
// Clocks must be readable, finite and never run backwards. Any doubt ends the session.
function readClock(clock,last){
 let wall,monotonic;
 try{wall=clock.wall();monotonic=clock.monotonic();}catch{return null;}
 if(!Number.isSafeInteger(wall)||typeof monotonic!=='number'||!(Math.abs(monotonic)<=Number.MAX_SAFE_INTEGER))return null;
 if(last&&(wall<last.wall||monotonic<last.monotonic))return null;
 return {wall,monotonic};
}
// One user action, one page, one capture. Results carry codes and catalog values
// only; a value from the page is never echoed, not even in an error.
export function openCapture(contractInput,requestInput,clock){
 let contract,request,last=readClock(clock,null);
 if(!last)return refuse('clock-invalid');
 try{contract=parseContract(contractInput,last.wall);}catch{return refuse('contract-invalid');}
 try{request=record(requestInput,['origin','documentId','topLevel','userGesture','consent']);}catch{return refuse('request-invalid');}
 if(typeof request.documentId!=='string'||!request.documentId)return refuse('request-invalid');
 if(request.origin!==contract.origin)return refuse('origin-mismatch');
 if(request.topLevel!==true)return refuse('not-top-level');
 if(request.userGesture!==true)return refuse('no-user-gesture');
 if(request.consent!=='granted')return refuse('no-consent');
 const {documentId}=request,deadline=last.monotonic+LIMITS.sessionMs;
 let state='open',held=null;
 const end=code=>{state='closed';held=null;return refuse(code);};
 // Every step rechecks the page, consent, the time limit and the contract.
 const guard=(expected,current)=>{
  if(state!==expected)return state==='closed'?refuse('session-closed'):end('out-of-order');
  const problem=contextProblem(current,contract,documentId);if(problem)return end(problem);
  const time=readClock(clock,last);if(!time)return end('clock-invalid');
  last=time;
  if(time.monotonic>=deadline)return end('session-expired');
  if(time.wall<contract.approvedAt||time.wall>=contract.expiresAt)return end('contract-expired');
  return null;
 };
 return Object.freeze({ok:true,
  // The only names a reader may look up.
  parameters:Object.freeze([...contract.rules.values()].map(rule=>rule.parameter)),
  capture(raw,current){
   const problem=guard('open',current);if(problem)return problem;
   let fields;
   // Any extra field means the reader collected too much, so nothing is kept.
   try{fields=record(raw,[...contract.rules.values()].map(rule=>rule.parameter),true);}catch{return end('unexpected-or-unsafe-field');}
   const signals={},omitted={};
   for(const [name,{parameter,values}] of contract.rules){
    if(!Object.hasOwn(fields,parameter)){omitted[name]='missing';continue;}
    const value=fields[parameter];
    if(values){
     if(typeof value==='string'&&values.has(value))signals[name]=values.get(value);else omitted[name]='not-in-contract';
    }else if(catalog[name].values.includes(value))signals[name]=value;
    else omitted[name]='not-in-contract';
   }
   held=Object.freeze(signals);state='preview';
   return Object.freeze({ok:true,signals:held,omitted:Object.freeze(omitted)});
  },
  // Separate confirmation after the person has seen the preview. Single use.
  release(confirmed,current){
   const problem=guard('preview',current);if(problem)return problem;
   if(confirmed!==true)return end('not-confirmed');
   const signals=held;state='closed';held=null;
   return Object.freeze({ok:true,source:'synthetic-contract',signals});
  },
  discard(){state='closed';held=null;}
 });
}
