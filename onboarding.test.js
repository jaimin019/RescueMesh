import test from 'node:test'
import assert from 'node:assert/strict'
import {discover} from './runtime.js'
test('Only HTTPS or loopback intake endpoints with no credentials',async()=>{
 for(const url of ['http://pantry.example/intake','https://user@pantry.example/intake','https://pantry.example/intake?secret=abc']){
  await assert.rejects(discover(url),/network URL/)
 }
})
test('Manual read checks consent, size, origins and recipient data',async t=>{
 const saved={fetch:global.fetch,confirm:global.confirm}
 t.after(()=>Object.assign(global,saved))
 const site='https://pantry.example/intake'
 let calls=0,hocon='./intake.json',count=60
 global.confirm=()=>false
 global.fetch=async(url,opts)=>{
  calls++
  assert.equal(opts.redirect,'error')
  assert.equal(opts.credentials,'omit')
  return url.pathname==='/agent-manifest.json'?Response.json({networks:[{name:'intake',front_man:'intake',hocon}]}):Response.json({metadata:{recipient:{name:'Test',capacity:count}},tools:[{name:'intake'}]})
 }
 await assert.rejects(discover(site),/declined/)
 assert.equal(calls,0)
 global.confirm=()=>true
 assert.equal((await discover(site)).capacity,60)
 count=-1
 await assert.rejects(discover(site),/500/)
 hocon='https://elsewhere.example/other.json'
 await assert.rejects(discover(site),/blocked/)
 global.fetch=async()=>Response.json({data:'z'.repeat(65536)})
 await assert.rejects(discover(site),/64 KiB/)
})
