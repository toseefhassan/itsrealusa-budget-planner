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
export async function mutateOfflineAware(userId:string,table:string,operation:Operation,payload:Row|null=null,filters:Filter={}){
 if(!navigator.onLine)throw new Error("You are offline. Reconnect to save changes in the online planner.");
 if(!supabase)throw new Error("Database connection is unavailable.");
 if(operation==="insert"&&payload&&!payload.id)payload={...payload,id:crypto.randomUUID()};
 let result:any;
 switch(operation){case "insert":result=await supabase.from(table).insert(payload);break;case "upsert":if(table!=="monthly_notes")throw new Error("Upsert is only supported for monthly notes.");result=await supabase.from(table).upsert(payload,{onConflict:"user_id,month_start"});break;case "update":result=await supabase.from(table).update(payload).match(filters);break;case "delete":result=await supabase.from(table).delete().match(filters);break;default:throw new Error("Unsupported database operation.");}
 if(result.error)throw result.error;return {queued:false};
}
export async function mutateFinancialOfflineAware(userId:string,kind:"savings_movement"|"debt_payment",payload:Row){
 if(!navigator.onLine)throw new Error("You are offline. Reconnect to save financial activity in the online planner.");
 if(!supabase)throw new Error("Database connection is unavailable.");
 const rpcName=kind==="savings_movement"?"record_savings_movement":"record_debt_payment";
 const {error}=await supabase.rpc(rpcName,payload);if(error)throw error;return {queued:false};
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
