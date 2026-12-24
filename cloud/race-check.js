// Only run against the isolated sample network. Release both records even on failure.
import assert from 'node:assert/strict'
const origin=process.env.DEMO_URL||'http://127.0.0.1:8787'
const api=async payload=>{
 const r=await fetch(origin+'/donations',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(payload)})
 const result=await r.json()
 assert.equal(r.status,200,JSON.stringify(result))
 return result
}
const records=[0,1].map(i=>({id:crypto.randomUUID(),token:crypto.randomUUID(),label:'Demo race '+i,meals:140,minutes:45,active:['Anya','Ravi','Noor','Dev']}))
try{
 await Promise.all(records.map(r=>api({...r,action:'create'})))
 const results=await Promise.all([0,1,0].map(i=>api({...records[i],action:'reserve',version:0})))
 const totals=[0,0,0,0,0,0]
 for(const r of results.slice(0,2))for(const t of r.rows)totals[t.i]+=t.count
 assert.equal(results[0].version,results[2].version)
 console.log('Totals by recipient',totals)
 assert.deepEqual(totals,[50,40,30,45,35,60])
}finally{
 for(const {token,id} of records){
  const [r]=await api({token,action:'list'})
  if(r)await api({token,id,version:r.version,action:'delete'})
  assert.deepEqual(await api({token,action:'list'}),[])
 }
}
