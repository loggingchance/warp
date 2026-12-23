export const WORK_KEY='warp_v2_workspace';
export const LEGACY_STATE='warp_v1_state',LEGACY_LIB='warp_v1_projects';
const copy=v=>structuredClone(v);
const dict=()=>Object.create(null);
const set=(o,k,v)=>Object.defineProperty(o,k,{value:v,writable:true,enumerable:true,configurable:true});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const names=w=>Object.keys(w.projects).sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:'base'}));
export function exactName(w,name){return names(w).find(k=>k.toLocaleLowerCase()===String(name).trim().toLocaleLowerCase())??null}
export function uniqueName(w,base){base=String(base||'Project').trim().slice(0,160)||'Project';let name=base,i=2;while(exactName(w,name))name=base+' ('+(i++)+')';return name}
export function normalizeWorkspace(data,normalize){if(!data||typeof data!=='object'||!data.current||!data.projects||Array.isArray(data.projects)||typeof data.projects!=='object')throw Error('Invalid WARP workspace backup.');const projects=dict();for(const [k,v] of Object.entries(data.projects)){if(!k.trim()||k.length>200)throw Error('Invalid saved project name.');set(projects,k,normalize(v))}const current=normalize(data.current),active=typeof data.active==='string'&&Object.hasOwn(projects,data.active)?data.active:null;if(active)set(projects,active,copy(current));return {schema:'warp-workspace-v2',current,projects,active}}
export function openWorkspace(storage,normalize,defaults){const raw=storage.getItem(WORK_KEY);if(raw!==null)return normalizeWorkspace(JSON.parse(raw),normalize);const current=storage.getItem(LEGACY_STATE),saved=storage.getItem(LEGACY_LIB);return normalizeWorkspace({current:current?JSON.parse(current):defaults(),projects:saved?JSON.parse(saved):{},active:null},normalize)}
export function updateCurrent(w,state){w.current=copy(state);if(w.active)set(w.projects,w.active,copy(state));return w}
export function retainDraft(w,state,defaults){updateCurrent(w,state);if(w.active||same(state,defaults())||Object.values(w.projects).some(v=>same(v,state)))return null;let k=uniqueName(w,state.project.name?.trim()||'Unsaved project');set(w.projects,k,copy(state));return k}
export function saveAs(w,state,name){let k=exactName(w,name)||String(name).trim().slice(0,200);if(!k)throw Error('Enter a project name.');w.active=k;updateCurrent(w,state);return k}
export function switchTo(w,state,name,defaults){if(!Object.hasOwn(w.projects,name))throw Error('Saved project not found.');retainDraft(w,state,defaults);w.active=name;w.current=copy(w.projects[name]);return copy(w.current)}
export function duplicateProject(w,state,name,defaults){if(!Object.hasOwn(w.projects,name))throw Error('Saved project not found.');retainDraft(w,state,defaults);let k=uniqueName(w,name+' copy');set(w.projects,k,copy(w.projects[name]));w.active=k;w.current=copy(w.projects[k]);return k}
export function removeProject(w,name){if(!Object.hasOwn(w.projects,name))return false;if(w.active===name)w.active=null;delete w.projects[name];return true}
export function standalone(w,state,newState,defaults){retainDraft(w,state,defaults);w.active=null;w.current=copy(newState);return copy(w.current)}
export function importBackup(w,state,data,normalize,defaults){let incoming=data?.schema==='warp-workspace-v2'?normalizeWorkspace(data,normalize):{current:normalize(data),projects:dict(),active:null};retainDraft(w,state,defaults);let active=null;for(const [k,v] of Object.entries(incoming.projects)){let existing=exactName(w,k),target=existing&&same(w.projects[existing],v)?existing:existing?uniqueName(w,k+' imported'):k;set(w.projects,target,copy(v));if(k===incoming.active)active=target}w.current=copy(incoming.current);w.active=active;if(active)set(w.projects,active,copy(w.current));return copy(w.current)}
