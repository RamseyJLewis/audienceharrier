// Tracks work that exists only on this page, separately for rules and site names.
// Each kind keeps one other version for undo. A version counts as saved only when it
// is a starting point, was read from a file, or the user confirmed having its file.
export function createWorkHistory(){
 const saved=new Set(),slots=new Map(),prepared=new Map();
 const key=(kind,state)=>kind+JSON.stringify(state);
 const isSaved=(kind,state)=>saved.has(key(kind,state));
 return Object.freeze({
  markSaved:(kind,state)=>{saved.add(key(kind,state));},
  isSaved,
  // The version that loading over `current` would lose for good, or null.
  lostByLoading(kind,current){
   const other=slots.get(kind)?.state;
   return other&&!isSaved(kind,other)&&!isSaved(kind,current)&&key(kind,other)!==key(kind,current)?other:null;
  },
  // Call before loading. An unsaved version is kept in preference to one that has a source.
  keep(kind,current){
   const other=slots.get(kind)?.state,stays=other&&!isSaved(kind,other)&&isSaved(kind,current);
   slots.set(kind,{state:stays?other:current,showingLoaded:true});
  },
  swap(kind,current){
   const {state,showingLoaded}=slots.get(kind);
   slots.set(kind,{state:current,showingLoaded:!showingLoaded});return state;
  },
  slot:kind=>slots.get(kind)??null,
  hasUnsaved:currents=>Object.entries(currents).some(([kind,state])=>!isSaved(kind,state))||[...slots].some(([kind,{state}])=>!isSaved(kind,state)),
  // A download can be cancelled or fail without the page knowing, so it is only “prepared”.
  prepare:(kind,state)=>{prepared.set(kind,key(kind,state));},
  awaitsConfirmation:(kind,current)=>prepared.get(kind)===key(kind,current)&&!isSaved(kind,current),
  confirm(kind){if(prepared.has(kind))saved.add(prepared.get(kind));}
 });
}
