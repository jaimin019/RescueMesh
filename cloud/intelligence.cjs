const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage()
 const url=process.env.DEMO_URL||'http://127.0.0.1:8787'
 let allow=true
 p.on('dialog',d=>allow?d.accept():d.dismiss())
 p.on('pageerror',console.error)
 p.setDefaultTimeout(30000)
 await p.goto(url)
 const ask=async text=>{
  await p.fill('#question',text)
  await p.click('#ask button')
  await p.waitForSelector('#ask:not([inert])')
  const response=await p.innerText('#answer')
  console.log(response)
  assert.match(response,/70 unmatched/)
  if(url.startsWith('https:'))assert.match(response,/AI suggestion/)
 }
 await ask('Could we place 190 meals?')
 await ask('Would another driver help with that?')
 await p.click('#drivers button')
 assert.match(await p.innerText('.recovery'),/Dev → Eastside Pantry/)
 await p.click('#drivers button:has-text("Cancel")')
 assert.ok(await p.isDisabled('#approve'))
 assert.match(await p.innerText('.recovery'),/30 meals/)
 const run=async()=>{await p.click('#run');await p.waitForSelector('#run:enabled');console.log(await p.innerText('.nodes'))}
 await run()
 assert.equal(await p.locator('.nodes [data-state=ok]').count(),4)
 allow=false
 await run()
 assert.equal(await p.locator('.nodes [data-state=blocked]').count(),3)
 await p.setViewportSize({width:375,height:820})
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=375))
 console.log('Conversation, recovery, refusal, activity and mobile checks passed')
 }finally{await browser.close()}
})()
