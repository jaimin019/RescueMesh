import test from 'node:test'
import assert from 'node:assert/strict'
import {publish,plan} from './runtime.js'
const sites=[{capacity:20,time:5},{capacity:60,time:12}]
test('avoid stranding meals when a driver drops out',()=>assert.equal(plan(70,15,sites,['A']).left,10))
test('respect time window',()=>assert.equal(plan(70,9,sites,['A','B']).left,50))
test('no double allocation',()=>assert.deepEqual(plan(40,15,sites,['A','B']).rows.map(r=>r.count),[20,20]))
test('invalid partner capacity',()=>assert.throws(()=>publish('Demo',-2)))
test('no driver',()=>assert.equal(plan(40,15,sites,[]).left,40))
import {reviewScenario} from './runtime.js'
test('review compares alternatives without sharing partner names',()=>{
 const {prompt:facts,describe}=reviewScenario(70,15,sites.map(s=>({...s,name:'private'})),['A'],false)
 assert.match(facts,/DRIVER.*0 meals unmatched/)
 assert.match(facts,/PARTNER.*10 meals unmatched/)
 assert.doesNotMatch(facts,/private/)
 assert.match(describe('PARTNER'),/Planner fallback.*Recruit/)
 assert.match(describe('DRIVER'),/Local AI.*Recruit/)
})
test('standby takes over without moving unaffected drivers',()=>{
 const before=plan(80,15,sites,['A','B','C'])
 const after=plan(80,15,sites,['B','C'],before.rows)
 assert.deepEqual(after.rows.map(r=>r.driver),['C','B'])
 assert.equal(after.left,0)
 const shortage=plan(80,15,sites,['B'],after.rows)
 assert.equal(shortage.left,20)
 assert.equal(shortage.rows[1].driver,'B')
})
