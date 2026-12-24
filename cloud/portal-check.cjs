const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 p.setDefaultTimeout(65000)
 const url=process.env.DEMO_URL||'http://127.0.0.1:8787'
 const peers=await (await p.request.get(url+'/directory')).json()
 for(const {name,origin} of peers.partners){
  const response=await p.goto(origin)
  assert.equal(response.headers()['x-content-type-options'],'nosniff')
  assert.match(response.headers()['content-security-policy'],/frame-ancestors 'none'/)
  await p.waitForSelector('#org:not(:empty)')
  assert.equal(await p.innerText('#org'),name)
  await p.waitForSelector('#refresh:enabled')
  assert.match(await p.innerText('#amount'),/^\d+$/)
  await p.fill('#question','What is your capacity?')
  await p.click('#ask button')
  await p.waitForSelector('#ask:not([inert])')
  assert.match(await p.innerText('#answer'),/can accept/)
  console.log(name,await p.innerText('#answer'))
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
