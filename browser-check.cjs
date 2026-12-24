const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage()
  p.setDefaultTimeout(6000)
  let allow=true,contacts=[],prompts=[]
  p.on('dialog',d=>{prompts.push(d.message());return allow?d.accept():d.dismiss()})
  p.on('request',r=>{if(/:417[456]\//.test(r.url()))contacts.push(r.url())})
  const ask=async q=>{
   await p.fill('#question',q)
   await p.click('#ask button')
   await p.waitForSelector('#ask:not([inert])')
   return p.innerText('#answer')
  }
  const run=async()=>{await p.click('#run');await p.waitForSelector('#run:enabled')}
  for(const port of [4174,4175,4176]){
   await p.goto('http://127.0.0.1:'+port)
   assert.match(await ask('What is your capacity?'),/can accept/)
   await run()
   assert.match(await p.innerText('#feedback'),/meals/)
  }
  const partner=await browser.newPage()
  await partner.goto('http://127.0.0.1:4174')
  async function publish(n){
   await partner.fill('#amount',String(n))
   await Promise.all([partner.waitForResponse(r=>r.url().endsWith('/capacity')),partner.click('#update button')])
  }
  await p.goto('http://127.0.0.1:4173')
  try{
   assert.match(await ask('Status?'),/120 of 120/)
   assert.match(await ask('What if we had 190 meals?'),/70 unmatched/)
   assert.match(await ask('Status?'),/120 of 120/)
   await p.click('#approve')
   assert.equal(await p.innerText('#state'),'Approved')
   allow=false
   assert.match(await ask('Set 190 meals'),/declined/)
   assert.match(await ask('Status?'),/120 of 120/)
   assert.match(prompts.at(-1),/127.0.0.1:4173.*190/)
   assert.equal(await p.innerText('#state'),'Approved')
   allow=true
   assert.match(await ask('Set 190 meals'),/Updated.*70 unmatched/)
   assert.ok(await p.isDisabled('#approve'))
   assert.equal(await p.innerText('#state'),'Needs attention')
   assert.match(await ask('Set 120 meals'),/Updated/)
   assert.equal(await p.innerText('#state'),'Ready for review')
   await publish(71)
   await run()
   assert.match(await p.innerText('#rows'),/limit 71/)
   assert.match(await p.innerText('#rows'),/Riverbank Pantry/)
   assert.ok((await p.textContent('#log')).match(/end · remote_call/g).length>=3)
   allow=false;contacts=[]
   await run()
   assert.deepEqual(contacts,[])
   assert.doesNotMatch(await p.innerText('#rows'),/Riverbank Pantry/)
   console.log('Partner execution, capacity refresh, three remote calls and refusal passed')
  }finally{await publish(45)}
 }finally{await browser.close()}
})()
