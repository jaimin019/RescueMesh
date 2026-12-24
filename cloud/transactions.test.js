import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {transact,available} from './transactions.js'
function database(){
 const sql=new DatabaseSync(':memory:')
 sql.exec(readFileSync(new URL('transactions.sql',import.meta.url),'utf8'))
 return {prepare:q=>({bind:(...args)=>{
  const s=sql.prepare(q)
  return {first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>s.run(...args)}
 }}),batch:statements=>statements.forEach(s=>s.run())}
}
const draft=(meals=100)=>({token:crypto.randomUUID(),id:crypto.randomUUID(),meals,label:'Sample',minutes:45,active:['Anya','Ravi','Noor','Dev'],action:'create'})
const run=async(db,b,t=100000)=>{const r=await transact(db,b,t);const data=await r.json();assert.equal(r.status,200,JSON.stringify(data));return data}
test('competing holds and request retries never exceed published capacity',async()=>{
 const db=database(),a=draft(150),b=draft(140)
 await run(db,a);await run(db,a);await run(db,b)
 const reserve=x=>run(db,{...x,action:'reserve',version:0})
 const [first,second,repeat]=await Promise.all([reserve(a),reserve(b),reserve(a)])
 assert.equal(first.version,repeat.version)
 assert.equal(first.meals-first.left+second.meals-second.left,260)
 assert.equal((await available(db,100001)).reduce((n,s)=>n+s.capacity,0),0)
 assert.equal((await run(db,{...a,action:'list'})).length,1)
 assert.equal((await transact(db,{...a,token:b.token,action:'cancel',version:1},100000)).status,404)
 await run(db,{...a,action:'cancel',version:1})
 const refreshed=await run(db,{...b,action:'retry',version:1})
 assert.equal(refreshed.left,0)
 assert.equal((await run(db,{...b,action:'list'},700001))[0].state,'Expired')
 assert.equal((await available(db,700001))[3].capacity,45)
})
test('recipient and driver loss recompute once, preserving the original deadline',async()=>{
 const db=database(),a=draft(80)
 await run(db,a)
 const start=await run(db,{...a,action:'reserve',version:0})
 const changed=await run(db,{...a,action:'withdraw',version:1,index:3},120000)
 assert.equal(start.expires,changed.expires)
 assert.ok(changed.rows.every(r=>r.i!==3))
 assert.equal(changed.left,0)
 const next=await run(db,{...a,action:'driver',version:2,index:changed.rows[0].i})
 assert.ok(next.rows.every(r=>r.driver!==changed.rows[0].driver))
 assert.equal(next.left,0)
 assert.equal((await run(db,{...a,action:'withdraw',version:1,index:3})).version,3)
})
test('separate copies of the same donation cannot double book in one browser',async()=>{
 const db=database(),a=draft(25),b={...a,id:crypto.randomUUID(),label:'SAMPLE'}
 await run(db,a);await run(db,b)
 await run(db,{...a,action:'reserve',version:0})
 const duplicate=await transact(db,{...b,action:'reserve',version:0},100001)
 assert.equal(duplicate.status,409)
 await run(db,{...a,action:'cancel',version:1})
 assert.equal((await run(db,{...b,action:'reserve',version:0})).left,0)
})
test('Cedar adds the sixth slot and a withdrawal forces an honest shortfall',async()=>{
 const db=database(),a=draft(180)
 await run(db,a)
 const held=await run(db,{...a,action:'reserve',version:0})
 assert.equal(held.left,0)
 assert.equal(held.rows.find(r=>r.i===5).count,60)
 assert.equal((await available(db,100001))[5].capacity,0)
 const withdrawn=await run(db,{...a,action:'withdraw',version:1,index:5})
 assert.equal(withdrawn.left,10)
 assert.equal((await available(db,100002))[5].capacity,60)
})
