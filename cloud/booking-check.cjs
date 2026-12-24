const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 p.on('dialog',d=>d.accept())
 p.on('pageerror',console.error)
 const base=process.env.DEMO_URL||'http://127.0.0.1:8787'
 await p.goto(base)
 const click=async selector=>{
  await p.click(selector)
  await p.waitForSelector('.ledger:not([inert])')
  console.log(await p.innerText('#txStatus'),(await p.innerText('#receipt')).slice(0,120))
 }
 await p.click('#edit')
 await p.fill('input[name=n]','80')
 await p.click('#submitBtn')
 await click('#saveDraft')
 await p.reload()
 await p.waitForSelector('[data-tx=reserve]')
 const post=async body=>p.evaluate(async data=>{
  const res=await fetch('/donations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  return res.json()
 },body)
 const token=await p.evaluate(()=>localStorage.getItem('rescuemesh-ledger-key'))
 const [draft]=await post({token,action:'list'})
 try{
  await click('[data-tx=reserve]')
  const replay=await post({token,id:draft.id,action:'reserve',version:0})
  assert.equal(replay.version,1)
  assert.equal(replay.left,0)
  if(base.startsWith('https:')){
   const peers=await (await p.request.get(base+'/directory')).json()
   const capacity=async()=> (await (await p.request.get(peers.partners[0].origin+'/intake.json')).json()).metadata.recipient.capacity
   assert.equal(await capacity(),0)
   console.log('Shared partner inventory reflects the hold')
  }
  await click('[data-tx=withdraw]')
  assert.match(await p.innerText('#receipt'),/80 held/)
  await click('[data-tx=driver]')
  assert.match(await p.innerText('#receipt'),/80 held/)
  await click('[data-tx=cancel]')
  assert.match(await p.innerText('#receipt'),/Cancelled/)
  console.log('Persistence, duplicate rejection, withdrawal, driver recovery and cancellation passed')
 }finally{
  for(const rec of await post({token,action:'list'}))await post({token,action:'delete',id:rec.id,version:rec.version})
  assert.deepEqual(await post({token,action:'list'}),[])
 }
 }finally{await b.close()}
})()
