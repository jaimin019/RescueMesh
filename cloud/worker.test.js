import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './worker.js'
import {reviewScenario} from '../runtime.js'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
const origin='https://rescuemesh.example'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
const env={DISPATCH:origin,PEERS:'[]',DB:{prepare:sql=>({bind:(...args)=>({first:()=>db.prepare(sql).get(...args)})})}}
const facts=reviewScenario(120,45,[{name:'test',capacity:85,time:9}],['A','B'],false)
function ask(prompt=facts.prompt,source=origin){
 return worker.fetch(new Request(origin+'/advisor/v1/chat/completions',{method:'POST',headers:{origin:source,'Content-Type':'application/json','Content-Length':'1024'},body:JSON.stringify({messages:[{role:'user',content:prompt}]})}),env)
}
test('Advisor fails closed if unbound or malformed',async()=>{
 assert.equal((await ask()).status,503)
 assert.equal((await ask('other prompt')).status,400)
 assert.equal((await ask(facts.prompt,'https://example.net')).status,403)
})
test('AI binding contract and daily quota enforced with a test double',async()=>{
 let calls=0
 env.AI={run:async(model,parameters)=>{
  calls++
  assert.equal(parameters.messages[1].content,facts.prompt)
  return {response:'PARTNER'}
 }}
 const r=await ask()
 assert.match(await r.text(),/PARTNER/)
 db.exec('UPDATE budget SET calls=250')
 assert.equal((await ask()).status,429)
 assert.equal(calls,1)
})
import {conversationInput} from './conversation.js'
test('conversation uses bounded history and only numeric plan facts',()=>{
 const facts={meals:100,allocated:90,unmatched:10,minutes:30,trips:2,drivers:2,withExtraDriver:0,withExtraSite:5,name:'secret'}
 const input={facts,question:'Why?',history:Array(9).fill({question:'previous',answer:'ok'})}
 const messages=conversationInput(input)
 assert.equal(messages.length,8)
 assert.doesNotMatch(JSON.stringify(messages),/secret/)
 assert.equal(conversationInput({...input,facts:{...facts,meals:55}}),null)
})
test('Public read headers and invalid chat inputs',async()=>{
 const res=await worker.fetch(new Request(origin+'/agent-manifest.json'),env)
 assert.equal(res.headers.get('x-content-type-options'),'nosniff')
 assert.equal(res.headers.get('access-control-allow-origin'),'*')
 for(const body of ['{','null','[]','{"messages":[null]}','{"messages":[],"tools":[{}]}']){
  const response=await worker.fetch(new Request(origin+'/v1/chat/completions',{method:'POST',headers:{origin,'Content-Type':'application/json','Content-Length':String(body.length)},body}),env)
  assert.equal(response.status,400)
 }
})
