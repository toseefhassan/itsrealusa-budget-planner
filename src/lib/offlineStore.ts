import { supabase } from "./supabase";

type Row = Record<string, any>;
type Operation = "insert" | "upsert" | "update" | "delete" | "savings_movement" | "debt_payment";
type Filter = Record<string, string>;
type Queued = { id:string; userId:string; table:string; operation:Operation; payload:Row|null; filters:Filter; createdAt:string };
const DB_NAME="itsrealusa-offline-v1", STORE="records", QUEUE="mutations";
let opening:Promise<IDBDatabase>|null=null;
function db(){if(!("indexedDB" in window))return Promise.reject(new Error("This browser does not support local offline storage."));if(!opening)opening=new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE,{keyPath:"key"});if(!d.objectStoreNames.contains(QUEUE))d.createObjectStore(QUEUE,{keyPath:"id"});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error("Could not open offline storage."));});return opening;}
function request<T>(r:IDBRequest<T>){return new Promise<T>((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function saveSnapshot(userId:string, tables:Record<string,Row[]>){const d=await db(),tx=d.transaction(STORE,"readwrite"),s=tx.objectStore(STORE);for(const [table,rows] of Object.entries(tables))s.put({key:userId+":"+table,rows,savedAt:new Date().toISOString()});await new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
export async function readSnapshot(userId:string,tables:string[]){const d=await db(),tx=d.transaction(STORE,"readonly"),s=tx.objectStore(STORE),out:Record<string,Row[]>={},reads=tables.map(table=>request<any>(s.get(userId+":"+table)));const values=await Promise.all(reads);tables.forEach((table,index)=>{out[table]=values[index]?.rows||[];});return out;}
function matches(row:Row,filters:Filter){return Object.entries(filters).every(([k,v])=>String(row[k])===v);}
export async function mutateOfflineAware(userId:string,table:string,operation:Operation,payload:Row|null=null,filters:Filter={}){if(operation==="insert"&&payload&&!payload.id)payload={...payload,id:crypto.randomUUID()};const d=await db();let queued=false;if(navigator.onLine&&supabase){let q:any;if(operation==="insert")q=await supabase.from(table).insert(payload);if(operation==="upsert")q=await supabase.from(table).upsert(payload,{onConflict:"user_id,month_start"});if(operation==="update")q=await supabase.from(table).update(payload).match(filters);if(operation==="delete")q=await supabase.from(table).delete().match(filters);if(q?.error){if(!navigator.onLine||q.error instanceof TypeError||/fetch|network|offline|load failed|connection/i.test(q.error.message))queued=true;else throw q.error;}}else queued=true;
 const key=userId+":"+table,readTx=d.transaction(STORE,"readonly"),existing=await request<any>(readTx.objectStore(STORE).get(key));const tx=d.transaction([STORE,QUEUE],"readwrite"),store=tx.objectStore(STORE);let rows:Row[]=existing?.rows||[];
 if((operation==="insert"||operation==="upsert")&&payload){rows=operation==="upsert"?rows.filter(row=>!(row.user_id===payload.user_id&&row.month_start===payload.month_start)):[...rows];rows=[payload,...rows];}
 if(operation==="update"&&payload)rows=rows.map(row=>matches(row,filters)?{...row,...payload}:row);
 if(operation==="delete")rows=rows.filter(row=>!matches(row,filters));
 store.put({key,rows,savedAt:new Date().toISOString()});
 if(queued){const item:Queued={id:crypto.randomUUID(),userId,table,operation,payload,filters,createdAt:new Date().toISOString()};tx.objectStore(QUEUE).put(item);}
 await new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
 return {queued};
}
export async function mutateFinancialOfflineAware(userId:string,kind:"savings_movement"|"debt_payment",payload:Row){
 if(!supabase)throw new Error("Database connection is unavailable.");
 const rpcName=kind==="savings_movement"?"record_savings_movement":"record_debt_payment";
 if(navigator.onLine){const {error}=await supabase.rpc(rpcName,payload);if(error){if(!(error instanceof TypeError)&&!/fetch|network|offline|load failed|connection/i.test(error.message))throw error;}else return {queued:false};}
 const d=await db();
 const tableA=kind==="savings_movement"?"savings_funds":"debts";
 const tableB=kind==="savings_movement"?"savings_entries":"debt_payments";
 const idA=kind==="savings_movement"?payload.p_fund_id:payload.p_debt_id;
 const amount=Number(kind==="savings_movement"?payload.p_amount_minor:payload.p_principal_minor);
 const movement=kind==="savings_movement"?payload.p_entry_type==="withdrawal"?-amount:amount:-amount;
 const read=d.transaction(STORE,"readonly"),s=read.objectStore(STORE);
 const [a,b]=await Promise.all([request<any>(s.get(userId+":"+tableA)),request<any>(s.get(userId+":"+tableB))]);
 const rowsA:Row[]=a?.rows||[],rowsB:Row[]=b?.rows||[];
 const target=rowsA.find(x=>x.id===idA);if(!target)throw new Error("Record is not available in the offline snapshot.");
 const next=Number(kind==="savings_movement"?target.current_amount_minor:target.current_balance_minor)+movement;
 if(next<0)throw new Error("This action would make the saved balance negative.");
 const updatedA=rowsA.map(x=>x.id===idA?(kind==="savings_movement"?{...x,current_amount_minor:next}:{...x,current_balance_minor:next,is_paid_off:next===0}):x);
 const entry=kind==="savings_movement"?{id:payload.p_entry_id,user_id:userId,fund_id:idA,entry_type:payload.p_entry_type,amount_minor:payload.p_amount_minor,entry_date:payload.p_entry_date,note:payload.p_note||null}:{id:payload.p_payment_id,user_id:userId,debt_id:idA,amount_minor:payload.p_amount_minor,principal_minor:payload.p_principal_minor,interest_minor:payload.p_interest_minor,payment_date:payload.p_payment_date,note:payload.p_note||null};
 const updatedB=[entry,...rowsB];
 const tx=d.transaction([STORE,QUEUE],"readwrite"),store=tx.objectStore(STORE);
 store.put({key:userId+":"+tableA,rows:updatedA,savedAt:new Date().toISOString()});
 store.put({key:userId+":"+tableB,rows:updatedB,savedAt:new Date().toISOString()});
 const item:Queued={id:crypto.randomUUID(),userId,table:kind,operation:kind,payload,filters:{},createdAt:new Date().toISOString()};
 tx.objectStore(QUEUE).put(item);
 await new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
 return {queued:true};
}
export async function pendingCount(userId:string){const d=await db(),tx=d.transaction(QUEUE,"readonly"),all=await request<Queued[]>(tx.objectStore(QUEUE).getAll());return all.filter(x=>x.userId===userId).length;}
const syncing=new Map<string,Promise<{synced:number;remaining:number;error?:string}>>();
export async function syncPending(userId:string){
 const active=syncing.get(userId);if(active)return active;
 const task=(async()=>{
  if(!navigator.onLine||!supabase)return {synced:0,remaining:await pendingCount(userId)};
  const d=await db(),read=d.transaction(QUEUE,"readonly"),all=await request<Queued[]>(read.objectStore(QUEUE).getAll());
  const items=all.filter(x=>x.userId===userId).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id));
  let synced=0,errorMessage:string|undefined;
  for(const item of items){
   try{
    let result:any;
    switch(item.operation){
     case "savings_movement": result=await supabase.rpc("record_savings_movement",item.payload);break;
     case "debt_payment": result=await supabase.rpc("record_debt_payment",item.payload);break;
     case "insert": result=await supabase.from(item.table).upsert(item.payload,{onConflict:"id"});break;
     case "upsert": result=await supabase.from(item.table).upsert(item.payload,{onConflict:"user_id,month_start"});break;
     case "update": result=await supabase.from(item.table).update(item.payload).match(item.filters);break;
     case "delete": result=await supabase.from(item.table).delete().match(item.filters);break;
     default: throw new Error("Unsupported queued operation.");
    }
    if(result?.error)throw result.error;
    const removeDb=await db(),removeTx=removeDb.transaction(QUEUE,"readwrite");
    removeTx.objectStore(QUEUE).delete(item.id);
    await new Promise<void>((resolve,reject)=>{removeTx.oncomplete=()=>resolve();removeTx.onerror=()=>reject(removeTx.error);removeTx.onabort=()=>reject(removeTx.error);});
    synced++;
   }catch(e:any){
    errorMessage=e?.message||"Sync paused because a queued change could not be saved.";
    break;
   }
  }
  return {synced,remaining:await pendingCount(userId),...(errorMessage?{error:errorMessage}:{})};
 })();
 syncing.set(userId,task);
 try{return await task;}finally{if(syncing.get(userId)===task)syncing.delete(userId);}
}
