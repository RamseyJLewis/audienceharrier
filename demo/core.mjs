export const signals=Object.freeze({ pageType:['product','homepage','checkout'], deviceType:['desktop','mobile','tablet'], visitorType:['new','returning'], locale:['en-US','en-GB','pt-BR'] });
export const signalNames=Object.freeze({pageType:'Page type',deviceType:'Device type',visitorType:'Visitor type',locale:'Locale'});
export function buildDraft(name,logic,rules) {
 const clean=typeof name==='string'?name.trim():'';
 if(!clean||clean.length>100)throw new Error('Enter an audience name (1–100 characters).');
 if(logic!=='AND'&&logic!=='OR')throw new Error('Invalid logic.');
 if(!Array.isArray(rules)||rules.length<1||rules.length>12)throw new Error('Add 1–12 conditions.');
 const seen=new Set();const out=rules.map(r=>{if(!r||!Object.hasOwn(signals,r.signal)||!['equals','not_equals'].includes(r.operator)||!signals[r.signal].includes(r.value))throw new Error('Select a supported signal, operator and fixture value.');const key=JSON.stringify([r.signal,r.operator,r.value]);if(seen.has(key))throw new Error('Remove duplicate conditions.');seen.add(key);return{signal:r.signal,operator:r.operator,value:r.value};});
 return {schema:'harrier-audience-draft/1',name:clean,logic,conditions:out,source:'synthetic-fixture',vendorCompatibility:'unverified'};
}