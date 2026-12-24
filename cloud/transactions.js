import {plan} from '../runtime.js'
import {facilities} from '../facilities.js'
export {facilities}
const drivers=['Anya','Ravi','Noor','Dev']
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(v)
const quantity=n=>Number.isInteger(n)&&n>=1&&n<=500
const day=86400000
const fail=(message,code=400)=>Response.json({message},{status:code})
const ok=data=>Response.json(data,{headers:{'Cache-Control':'no-store'}})
const usage=`SELECT j.key AS slot,sum(j.value) AS used FROM donations d,json_each(d.holds) j
 WHERE d.expires>? AND d.id<>? GROUP BY j.key`
export async function available(db,now,except=''){
 const {results}=await db.prepare(usage).bind(now,except).all()
 return facilities.map((s,i)=>({...s,capacity:s.capacity-(results.find(r=>r.slot===i)?.used||0)}))
}
function decode(row,now){
 const r=JSON.parse(row.record)
 const expired=row.expires>0&&row.expires<=now
 return {...r,id:row.id,created:row.created,version:row.version,expires:row.expires,
  ...(expired?{state:'Expired',rows:[],left:r.meals}:{})}
}
async function ownerKey(token){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
export async function transact(db,body,now=Date.now()){
 const {token,id,action,version,index}=body
 if(!uuid(token))return fail('Missing browser key')
 const owner=await ownerKey(token)
 const cutoff=now-day
 if(action==='list'){
  const {results}=await db.prepare('SELECT * FROM donations WHERE owner=? AND created>? ORDER BY created DESC LIMIT 20').bind(owner,cutoff).all()
  return ok(results.map(row=>decode(row,now)))
 }
 if(!uuid(id))return fail('Invalid donation ID')
 const read=()=>db.prepare('SELECT * FROM donations WHERE id=? AND owner=? AND created>?').bind(id,owner,cutoff).first()
 if(action==='create'){
  const {meals,minutes,label,active}=body
  if(!quantity(meals)||!quantity(minutes)||typeof label!=='string'||!label.trim()||label.length>120||!Array.isArray(active)||active.length>4||active.some(d=>!drivers.includes(d))||new Set(active).size!==active.length)return fail('Invalid donation')
  const record={label:label.trim(),meals,minutes,active,blocked:[],state:'Draft',rows:[],left:meals,events:[{at:now,text:'Draft saved'}]}
  await db.batch([
   db.prepare('DELETE FROM donations WHERE id IN (SELECT id FROM donations WHERE created<=? LIMIT 25)').bind(cutoff),
   db.prepare('INSERT OR IGNORE INTO donations(id,owner,created,record) SELECT ?,?,?,? WHERE (SELECT count(*) FROM donations WHERE owner=?)<20').bind(id,owner,now,JSON.stringify(record),owner)
  ])
  const result=await read()
  return result?ok(decode(result,now)):fail('Record unavailable or daily limit reached',409)
 }
 const row=await read()
 if(!row)return fail('Donation not found',404)
 const current=decode(row,now)
 if(version!==row.version)return ok(current)
 if(action==='delete'){
  const removed=await db.prepare('DELETE FROM donations WHERE id=? AND owner=? AND version=?').bind(id,owner,version).run()
  return removed.meta?.changes===0?fail('Record changed',409):ok({deleted:true})
 }
 if(['Cancelled','Expired'].includes(current.state))return fail('This record is closed',409)
 const r=JSON.parse(row.record)
 let expires=row.expires
 let text=''
 if(action==='cancel'){
  expires=0;r.rows=[];r.left=r.meals;r.state='Cancelled';text='Cancelled and released'
 }else{
  if(!['reserve','withdraw','driver','retry'].includes(action))return fail('Unknown action')
  if((action==='reserve')!==!expires)return fail('Invalid transition',409)
  expires=expires||Math.min(row.created+r.minutes*60000,now+600000)
  if(expires<=now)return fail('Delivery window closed',409)
  if(action==='withdraw'||action==='driver'){
   const trip=r.rows.find(t=>t.i===index)
   if(!trip)return fail('Select an active trip')
   if(action==='withdraw'){r.blocked.push(index);text=trip.name+' withdrew'}
   else{r.active=r.active.filter(d=>d!==trip.driver);text=trip.driver+' cancelled'}
  }
 }
 for(let attempt=0;attempt<3;attempt++){
  const holds=facilities.map(()=>0)
  if(expires){
   const inventory=await available(db,now,id)
   for(const i of r.blocked)inventory[i].capacity=0
   const result=plan(r.meals,r.minutes,inventory,r.active,current.rows)
   r.rows=result.rows.filter(t=>t.count)
   for(const trip of r.rows)holds[trip.i]=trip.count
   r.left=result.left
   r.state=r.left?(r.rows.length?'Partial':'Unmatched'):'Held'
  }
  const message=(text||'Capacity checked')+' · '+(r.meals-r.left)+' of '+r.meals+' held'
  const record={...r,events:[...r.events,{at:now,text:message}].slice(-20)}
  // Recheck every recipient inside the same SQLite write that replaces the old holds.
  const duplicate=`SELECT 1 FROM donations WHERE owner=? AND id<>? AND expires>?
    AND lower(json_extract(record,'$.label'))=lower(?) AND json_extract(record,'$.meals')=?`
  const identity=[owner,id,now,r.label,r.meals]
  const saved=await db.prepare(`UPDATE donations SET holds=?,record=?,expires=?,version=version+1
   WHERE id=? AND owner=? AND version=? AND (?=0 OR NOT EXISTS (${duplicate})) AND NOT EXISTS (
    SELECT 1 FROM json_each(?) proposed LEFT JOIN (${usage}) occupied ON proposed.key=occupied.slot
    WHERE proposed.value+coalesce(occupied.used,0)>json_extract(?, '$['||proposed.key||']')
   ) RETURNING *`).bind(JSON.stringify(holds),JSON.stringify(record),expires,id,owner,version,expires,...identity,JSON.stringify(holds),now,id,JSON.stringify(facilities.map(s=>s.capacity))).first()
  if(saved)return ok(decode(saved,now))
  if(expires&&await db.prepare(duplicate).bind(...identity).first())return fail('An identical pickup and meal count already have an active hold in this browser.',409)
  const fresh=await read()
  if(!fresh)return fail('Donation removed',404)
  if(fresh.version!==version)return ok(decode(fresh,now))
 }
 return fail('Capacity changed. Refresh and retry.',409)
}
