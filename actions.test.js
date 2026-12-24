import test from 'node:test'
import assert from 'node:assert/strict'
import {route} from './demo-router.js'
const tools=['get_rescue_status','preview_allocation','set_meal_count'].map(n=>({function:{name:'website_'+n}}))
const ask=(text,more=[])=>route([{role:'user',content:text},...more],tools)
test('hypothetical quantities never invoke the edit action',()=>{
 const call=ask('What if we have 190 meals?').toolCalls[0].function
 assert.equal(call.name,'website_preview_allocation')
 assert.deepEqual(JSON.parse(call.arguments),{meals:190})
})
test('invalid counts cannot be applied',()=>{
 for(const q of ['Set 0 meals','Set 501 meals','Set -5 meals','Set 1.5 meals','Set meals']){
  assert.equal(ask(q).toolCalls.length,0)
 }
})
test('edits require explicit language and a success receipt',()=>{
 const name='website_set_meal_count'
 assert.equal(ask('Set 165 meals').toolCalls[0].function.name,name)
 const result=status=>ask('Set 165 meals',[{role:'tool',name,content:JSON.stringify({status})}])
 assert.match(result('cancelled').content,/declined/)
 assert.match(result('unknown').content,/No verified/)
})
