export function publish(name,capacity){
 if(typeof name!=='string'||!name.trim()||name.length>45||!Number.isInteger(capacity)||capacity<1||capacity>500)throw Error('Use a name and 1–500 meals.')
 return {metadata:{description:'Meal recipient',recipient:{name:name.trim(),capacity}},tools:[{name:'intake',function:{description:'Report available meal capacity'},instructions:'Return only this exact JSON object.\nCAPACITY_DATA: '+JSON.stringify({name:name.trim(),capacity}),tools:[]}]}
}
export async function discover(input){
 const url=new URL(input)
 if(!(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname))||url.username||url.password||url.search||url.hash||!url.pathname.endsWith('/intake'))throw Error('Use a network URL ending in /intake.')
 async function read(path){
 const dest=new URL(path,url)
 if(dest.origin!==url.origin||dest.username||dest.password||dest.search||dest.hash||!dest.pathname.endsWith('.json'))throw Error('External definition blocked')
 if(!confirm('Read public partner data from '+dest.href+'? No donation details are shared.'))throw Error('Connection declined')
 const r=await fetch(dest,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5000)})
 if(!r.ok)throw Error('Partner unavailable')
 if(!r.body||!/^application\/json\b/i.test(r.headers.get('content-type')||''))throw Error('Expected public JSON.')
 const reader=r.body.getReader(),decoder=new TextDecoder()
 let size=0,body=''
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  size+=value.byteLength
  if(size>65536){await reader.cancel();throw Error('Partner JSON exceeds 64 KiB.')}
  body+=decoder.decode(value,{stream:true})
 }
 return JSON.parse(body+decoder.decode())
 }
 const entry=(await read('agent-manifest.json')).networks.find(n=>n.name==='intake'&&n.front_man==='intake')
 if(!entry||typeof entry.hocon!=='string')throw Error('Missing intake network')
 const graph=await read(entry.hocon)
 if(!graph.tools.some(t=>t.name==='intake'))throw Error('Missing intake agent')
 const {name,capacity}=graph.metadata.recipient
 return {...publish(name,capacity).metadata.recipient,url:url.href}
}
export function plan(total,minutes,sites,drivers,previous=[]){
 let left=total
 const eligible=sites.filter(s=>s.time<=minutes).sort((a,b)=>b.capacity-a.capacity||a.time-b.time).slice(0,drivers.length)
 const rows=sites.map((s,i)=>({...s,i})).sort((a,b)=>a.time-b.time).map(s=>{
 const count=eligible.includes(sites[s.i])?Math.min(left,s.capacity,120):0
 left-=count
 return {...s,count,driver:null}
 })
 // Preserve unaffected trips before filling vacancies with standby drivers.
 const free=new Set(drivers)
 for(const row of rows.filter(r=>r.count)){
  const old=previous.find(r=>r.i===row.i&&r.name===row.name)
  if(old&&free.delete(old.driver))row.driver=old.driver
 }
 for(const row of rows.filter(r=>r.count&&!r.driver)){
  row.driver=free.values().next().value
  free.delete(row.driver)
 }
 return {rows,left}
}

// Send numeric scenarios only. Untrusted site names and instructions never reach the advisor.
export function reviewScenario(total,minutes,sites,active,approved){
 const {left,rows}=plan(total,minutes,sites,active)
 const extra=plan(total,minutes,sites,[...active,'extra']).left
 const recipient=plan(total,minutes,[...sites,{time:1,capacity:60}],active).left
 const both=plan(total,minutes,[...sites,{time:1,capacity:60}],[...active,'extra']).left
 const facts=[
  'Vegetarian meals offered: '+total,
  'Allocated: '+(total-left),
  'Meals still unmatched: '+left,
  'Available drivers: '+active.length,
  'Drivers assigned: '+rows.filter(r=>r.count).length,
  'Delivery limit: '+minutes+' minutes',
  'Recipients within time limit: '+rows.filter(r=>r.time<=minutes).length+' of '+sites.length,
  'Human approval: '+(approved?'granted locally':'pending')
 ]
 const options=left?[
  ['DRIVER',extra,'Recruit one more driver'],
  ['PARTNER',recipient,'Find a nearby recipient for 60 meals'],
  ['BOTH',both,'Add a driver and a nearby 60-meal recipient']
 ]:approved?[
  ['CONFIRM',0,'Confirm pickup times with the assigned volunteers. Approval is local only.'],
  ['VERIFY',0,'Recheck recipient capacity before pickup. This demo has no live reservations.']
 ]:[
  ['REVIEW',0,'Check trip times and approve the plan if the assignments look right.'],
  ['VERIFY',0,'Verify recipient capacity before you approve the plan.']
 ]
 const candidates=options.filter(([code])=>code!=='BOTH'||both<extra&&both<recipient)
 const prompt=facts.join('\n')+'\nChoose the action with the LOWEST number of meals unmatched. Return ONLY one uppercase action code from the choices below.\n'+candidates.map(([code,n,label])=>code+' = '+n+' meals unmatched ('+label+')').join('\n')
 const best=Math.min(...options.map(o=>o[1]))
 const valid=options.filter(([code,n])=>n===best&&(code!=='BOTH'||extra>best&&recipient>best))
 return {prompt,describe(answer){
  const code=answer.trim().toUpperCase().replace(/[^A-Z]/g,'')
  const choice=valid.find(o=>o[0]===code)
  const [,n,label]=choice||valid[0]
  const source=choice?'Local AI · ':'Planner fallback · '
  if(!left)return source+'All '+total+' meals fit. '+label
  return source+label+'. This would reduce unmatched meals from '+left+' to '+n+'.'+(n?' More help would still be needed.':'')
 }}
}
