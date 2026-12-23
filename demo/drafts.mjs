// Reopen exported drafts and start from examples. Files stay on this device.
import {parseDraft} from './core.mjs';
import {TERMS_SCHEMA,parseTerms} from './site-terms.mjs';
export const MAX_DRAFT_BYTES=65_536;
// Error text never repeats file contents, which may not be a draft at all.
function readJson(bytes){
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength===0)throw Error('The file is empty.');
 if(bytes.byteLength>MAX_DRAFT_BYTES)throw Error('The file is larger than 64 KB.');
 let value;
 try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw Error('The file is not valid JSON.');}
 return value;
}
export const readDraftFile=bytes=>parseDraft(readJson(bytes));
// Drafts and site terms are separate files, told apart by their own schema field.
export function readSavedFile(bytes){
 const value=readJson(bytes);
 const schema=value&&typeof value==='object'?Object.getOwnPropertyDescriptor(value,'schema')?.value:undefined;
 return schema===TERMS_SCHEMA?{kind:'terms',value:parseTerms(value)}:{kind:'draft',value:parseDraft(value)};
}
const c=(signal,operator,value)=>Object.freeze({kind:'condition',signal,operator,value});
const g=(logic,...children)=>Object.freeze({kind:'group',logic,children:Object.freeze(children)});
// Same audiences as fixtures/signal-scenarios.json, which holds their expected results.
export const examples=Object.freeze([
 {id:'returning-desktop',name:'Returning desktop visitors',tree:g('AND',c('visitorType','equals','returning'),c('deviceType','equals','desktop'))},
 {id:'exclude-checkout',name:'Everyone except checkout',tree:g('AND',c('pageType','not_equals','checkout'))},
 {id:'cart-range',name:'Cart of one to three items',tree:g('AND',c('cartItems','at_least',1),c('cartItems','at_most',3))},
 {id:'engaged-or-returning',name:'Returning visitors or shoppers with two or more items',tree:g('OR',c('visitorType','equals','returning'),c('cartItems','at_least',2))},
 {id:'nested-precedence',name:'English product pages, on mobile or tablet',tree:g('AND',c('pageType','equals','product'),g('OR',c('deviceType','equals','mobile'),c('deviceType','equals','tablet')),g('OR',c('locale','equals','en-US'),c('locale','equals','en-GB')))},
 {id:'contradiction',name:'Impossible audience',tree:g('AND',c('visitorType','equals','new'),c('visitorType','equals','returning'))}
].map(Object.freeze));
