import test from 'node:test'
import assert from 'node:assert/strict'
import {generate,validate} from './core.js'
const input={role:'recipient',brand:'Sample',port:8090,count:40}
for(const role of ['recipient','donor'])test(role+' wizard produces a valid action graph',()=>{
 const {manifest,graph}=generate({...input,role})
 assert.deepEqual(validate(manifest,graph).errors,[])
 assert.deepEqual(manifest.actions.callerOrigins,[])
})
test('rejects malformed port, quantity, role and caller origins',()=>{
 for(const bad of [{port:0},{count:1.2},{count:0},{caller:'https://a:b@example.org'},{caller:'http://example.org'},{role:'other'}])assert.throws(()=>generate({...input,...bad}))
})
test('detects missing actions and mismatched entry points',()=>{
 const {manifest,graph}=generate(input)
 manifest.actions.agentTools=[]
 manifest.networks[0].front_man='absent'
 const issues=validate(manifest,graph).errors.join(' ')
 assert.match(issues,/front_man/)
 assert.match(issues,/get_capacity/)
})
test('invalid files yield diagnostics',()=>{
 for(const m of [null,{},[],{networks:[null]}])assert.ok(validate(m,{}).errors.length>0)
 const {manifest}=generate(input)
 manifest.api_key='sample'
 assert.match(validate(manifest).errors.join(),/credential/)
})
