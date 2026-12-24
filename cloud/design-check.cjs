const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:940},reducedMotion:'reduce'})
 const url=process.env.DEMO_URL||'http://127.0.0.1:8787'
 let allow=true,errors=[],writes=[]
 p.on('dialog',d=>allow?d.accept():d.dismiss())
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.method()!=='GET')writes.push(r.url())})
 p.setDefaultTimeout(60000)
 const snap=async name=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'../../work/'+name+'.png'})}
 p.on("response",r=>{if(r.status()>=400) console.log(r.status(),r.url())})
 await p.goto(url)
 assert.ok(await p.isVisible('#question'))
 await snap('design')
 await p.focus('.pitch a')
 await p.keyboard.press('Enter')
 await p.waitForSelector('#nextStep')
 for(allow of [true,false]){
  if(!allow)await p.setViewportSize({width:390,height:844})
  await p.click('#nextStep')
  await p.waitForSelector('#step:text("2 OF 4")')
  console.log(await p.innerText('#guide'),await p.innerText('.nodes'))
  await snap(allow?'connected':'declined')
  assert.equal(await p.locator('.nodes>div:not(:first-child)[data-state='+(allow?'ok':'blocked')+']').count(),3)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await p.click('#nextStep')
  console.log(await p.innerText('#guide'))
  assert.match(await p.innerText('#step'),/3 OF 4/)
  if(allow)await snap('recovery')
  await p.click('#nextStep')
  assert.match(await p.innerText('#step'),/4 OF 4/)
  if(allow){await p.click('#nextStep');await p.waitForSelector('#step:text("1 OF 4")')}
 }
 assert.ok(writes.every(url=>url.endsWith("/v1/chat/completions")))
 await p.click('#exitTour')
 await p.waitForSelector('#question')
 assert.equal(await p.isVisible('#welcome'),false)
 await p.click('.brand')
 await p.waitForSelector('#welcome')
 await snap('mobile')
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 assert.deepEqual(errors,[])
 console.log('PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
