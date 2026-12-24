// Compare the same local Worker with and without the supplied previous static build.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const samples={}
 for(let i=0;i<4;i++)for(const [version,dir] of [['before',process.argv[2]],['after','.cloud/rescuemesh']]){
  const p=await b.newPage()
  await p.route('**/*',async r=>{
   const key=new URL(r.request().url()).pathname.slice(1)||'index.html'
   const file=path.join(dir,key)
   if(!fs.existsSync(file))return r.continue()
   return r.fulfill({path:file})
  })
  await p.goto('http://127.0.0.1:8787/',{waitUntil:'networkidle'})
  await p.waitForSelector('#question')
  const entry=await p.evaluate(()=>{
   const all=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
   return {requests:all.length,bytes:all.reduce((n,r)=>n+r.decodedBodySize,0),ready:Math.round(all[0].domContentLoadedEventEnd)}
  })
  ;(samples[version]??=[]).push(entry)
  await p.close()
 }
 console.log(JSON.stringify(samples,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
