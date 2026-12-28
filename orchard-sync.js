(function(root){
'use strict';
const treeFields=['count','weight'],batchFields=['plan','harvest','cold','transfer','complete'];
function flatten(state){
 const out={};
 for(const [kind,fields] of [['trees',treeFields],['batches',batchFields]])
  for(const [id,row] of Object.entries(state[kind]||{})) for(const field of fields)
   if(row[field]!==undefined)out[(kind==='trees'?'tree:':'batch:')+id+'|'+field]=row[field]===''?null:row[field];
 return out;
}
class OrchardSync {
 constructor(options){
  Object.assign(this,options);this.baseline=flatten(this.getState());this.busy=false;this.inflight=null;this.lastSync='';
  this.status('Sign in to receive watch counts');
 }
 pending(){return this.getState().syncPending||[];}
 status(text){if(this.onStatus)this.onStatus(text);}
 capture(){
  const now=flatten(this.getState()), queue=this.pending().slice();
  for(const key of new Set([...Object.keys(now),...Object.keys(this.baseline)])){
   const value=now[key]??null;
   if(value===(this.baseline[key]??null))continue;
   // Keep an event already in flight; replace only unsent intermediate edits.
   for(let i=queue.length-1;i>=0;i--)if(queue[i].entity+'|'+queue[i].field===key && queue[i].event_id!==this.inflight)queue.splice(i,1);
   const [entity,field]=key.split('|');
   queue.push({event_id:'web:'+this.uuid(),season:this.config.season,entity,field,value,captured_at:new Date().toISOString()});
  }
  this.getState().syncPending=queue;this.baseline=now;
 }
 async token(){
  const {data,error}=await this.client.auth.getSession();
  if(error)throw Error('Sign in again');
  const session=data.session;
  if(!session)return null;
  if(session.user.id!==this.config.ownerId)throw Error('This account has no orchard access');
  return session.access_token;
 }
 async flush(){
  if(this.busy)return false;
  this.busy=true;
  try{
   const token=await this.token();if(!token){this.status('Saved locally · sign in to sync');return false;}
   while(this.pending().length){
    const event=this.pending()[0];this.inflight=event.event_id;
    this.status('Uploading '+this.pending().length+' change(s)…');
    const response=await this.fetch(this.config.supabaseUrl+'/functions/v1/orchard-sync',{
     method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,apikey:this.config.publishableKey},body:JSON.stringify(event)
    });
    if(!response.ok)throw Error('Sync failed ('+response.status+')');
    const result=await response.json();
    if(result.stored!==true||result.event_id!==event.event_id)throw Error('Upload not acknowledged');
    const old=this.pending();this.getState().syncPending=old.filter(e=>e.event_id!==event.event_id);
    try{this.saveLocal();}catch(e){this.getState().syncPending=old;throw e;}
    this.inflight=null;
   }
   return true;
  }catch(e){this.status(e.message+' · local changes kept');return false;}
  finally{this.inflight=null;this.busy=false;}
 }
 async pull(){
  const token=await this.token();if(!token)return false;
  // Page explicitly so future additions cannot hit PostgREST's row limit.
  const rows=[];
  for(let offset=0;;offset+=500){
   const {data,error}=await this.client.from('orchard_values').select('entity,field,value,captured_at,event_id').eq('owner_id',this.config.ownerId).eq('season',this.config.season).order('entity').order('field').range(offset,offset+499);
   if(error)throw Error('Could not load cloud records');rows.push(...data);if(data.length<500)break;
  }
  const pending=new Set(this.pending().map(e=>e.entity+'|'+e.field));
  const cloud=new Set(rows.map(r=>r.entity+'|'+r.field));
  let changed=false;
  for(const row of rows){
   const key=row.entity+'|'+row.field;if(pending.has(key))continue;
   const isTree=row.entity.startsWith('tree:'),kind=isTree?'trees':'batches',id=row.entity.slice(isTree?5:6);
   const allowed=isTree?treeFields:batchFields;if(!allowed.includes(row.field))continue;
   const target=this.getState()[kind][id]||(this.getState()[kind][id]={});
   const value=row.value===null?'':row.value;
   if(target[row.field]!==value){target[row.field]=value;changed=true;}
  }
  // Migrate pre-sync browser records only when that field has no cloud record.
  const local=flatten(this.getState());
  for(const [key,value] of Object.entries(local)){
   if(value===null||cloud.has(key)||pending.has(key))continue;
   const [entity,field]=key.split('|');
   this.getState().syncPending=this.pending().concat([{event_id:'web:'+this.uuid(),season:this.config.season,entity,field,value,captured_at:new Date().toISOString()}]);
  }
  this.baseline=flatten(this.getState());this.saveLocal();
  if(changed)this.render();
  this.lastSync=new Date().toLocaleTimeString();return true;
 }
 async sync(){
  if(this.running)return this.running;
  this.running=(async()=>{
   try{
    if(!await this.flush())return false;
    if(!await this.pull())return false;
    if(this.pending().length && !await this.flush())return false;
    // Refresh again after local migration/upload for a consistent exported view.
    if(!await this.pull())return false;
    this.status('Synced '+this.lastSync+' · '+this.config.season+' harvest');return true;
   }catch(e){this.status(e.message+' · local copy kept');return false;}
  })();
  try{return await this.running;}finally{this.running=null;}
 }
}
root.OrchardSync=OrchardSync;root.orchardFlatten=flatten;
})(typeof window==='undefined'?globalThis:window);
