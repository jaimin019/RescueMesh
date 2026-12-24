// Run from the project root with Playwright and Chrome. Reads only.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const base=process.env.DEMO_URL||'http://127.0.0.1:8787'
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'})
  p.setDefaultTimeout(120000)
  p.on('pageerror',e=>console.log('Browser error',e.message))
  const output=process.env.SCREEN_DIR||'docs/screens'
  fs.mkdirSync(output,{recursive:true})
  const snap=async name=>{
   await p.evaluate(()=>document.fonts.ready)
   await p.screenshot({path:path.join(output,name+'.png')})
  }
  const directory=await (await p.request.get(base+'/directory')).json()
  assert.equal(directory.partners.length,3)
  const cedar=directory.partners[2]
  assert.equal(cedar.name,'Cedar Community Fridge')
  let allow=true,requests=0
  p.on('dialog',async d=>{
   requests++
   assert.ok(directory.partners.some(s=>d.message().includes(new URL(s.origin).host)))
   if(allow||!d.message().includes(new URL(cedar.origin).host))await d.accept()
   else await d.dismiss()
  })
  await p.goto(base)
  await p.waitForSelector('#welcome h1:text("180 meals")')
  await p.waitForSelector('#question')
  await p.waitForLoadState('load')
  await snap('landing')
  await p.click('.pitch a')
  await p.waitForSelector('#nextStep:text("Check partner")')
  await p.waitForLoadState('load')
  for(allow of [true,false]){
   requests=0
   await p.click('#nextStep')
   await p.waitForSelector('#step:text("2 OF 4")')
   assert.equal(requests,3)
   const count=await p.locator('.nodes>div:not(:first-child)[data-state=ok]').count()
   assert.equal(count,allow?3:2)
   console.log(await p.innerText('#prompt'),await p.innerText('#networkNote'))
   await snap(allow?'network':'decline-cedar')
   if(!allow)break
   await p.click('#nextStep')
   console.log(await p.innerText('#prompt'))
   await snap('recovery')
   await p.click('#nextStep')
   console.log(await p.innerText('#prompt'))
   await p.click('#nextStep')
   await p.waitForSelector('#step:text("1 OF 4")')
  }
  await p.goto(cedar.origin)
  await p.waitForSelector('#refresh:enabled')
  await p.fill('#question','How many meals can you accept?')
  await p.click('#ask button')
  await p.waitForSelector('#ask:not([inert])')
  console.log(await p.innerText('#answer'))
  assert.match(await p.innerText('#answer'),/Cedar Community Fridge can accept/)
  await snap('cedar')
  await p.goto(base+'/kit/')
  await p.waitForSelector('#agent:text("intake")')
  await snap('rescuekit')
  await p.setViewportSize({width:1200,height:736})
  await p.goto(require('node:url').pathToFileURL(path.resolve('docs/architecture.svg')).href)
  await p.screenshot({path:'docs/architecture.png'})
  console.log('PASS')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
