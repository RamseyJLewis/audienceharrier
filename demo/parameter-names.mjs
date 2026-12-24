// Shared by site terms and the proposed capture policy. The word list is a second
// line of defense: a person still has to decide what each parameter really holds.
const SENSITIVE=new Set('id ids uid uuid guid ecid mcid mcmid mboxpc mbox party email mail phone token session cookie user customer account member login password auth profile address ip ssn hash url referrer query'.split(' '));
const words=name=>name.replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase().split(/[^a-z0-9]+/);
export const PARAMETER_LENGTH=64;
export function checkParameterName(value){
 if(typeof value!=='string'||value.length>PARAMETER_LENGTH||!/^[A-Za-z][A-Za-z0-9._-]*$/.test(value))throw Error('Invalid parameter name.');
 if(words(value).some(word=>SENSITIVE.has(word)))throw Error('Parameter name suggests an identifier or personal data.');
 return value;
}
