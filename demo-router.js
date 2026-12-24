// Deterministic, keyless tool selection. Only actual runtime receipts supply results.
import {browserMockCompletion} from './runtime/llm.js'

export function route(messages,tools){
 const query=messages.findLast(m=>m.role==='user')?.content||''
 const request=String(query).trim()
 const intake=tools.some(t=>t.function.name==='website_get_capacity')
 const sync=request==='Collect published capacity from all registered partners.'
 const count=request.match(/\b(\d+)\s+(?:vegetarian\s+)?meals?\b/i)
 const edit=/^(?:please\s+)?(?:set|update|change)\b/i.test(request)
 const name=intake?'website_get_capacity':edit?'website_set_meal_count':count?'website_preview_allocation':'website_get_rescue_status'
 const selected=tools.filter(t=>sync&&!intake?!t.function.name.startsWith('website_'):t.function.name===name)
 const reply=content=>({content,toolCalls:[],finishReason:'stop'})
 if(!intake&&!sync&&((edit&&!count)||(count&&(+count[1]<1||+count[1]>500||/[.\-]\d+\s+meals/i.test(request)))))return reply('Use a whole number from 1 to 500, for example “Set 190 meals”.')
 const step=browserMockCompletion(messages,selected)
 if(step.toolCalls.length){
  if(!intake&&!sync&&count)step.toolCalls[0].function.arguments=JSON.stringify({meals:Number(count[1])})
  return step
 }
 const results=messages.filter(m=>m.role==='tool').flatMap(m=>{
  try{const r=JSON.parse(m.content);return [r.cruse?JSON.parse(r.text):r]}catch{return []}
 })
 if(sync&&!intake)return reply(JSON.stringify(results))
 const receipt=results.at(-1)
 if(receipt?.status==='cancelled')return reply('Change declined. The donation was not updated.')
 if(receipt?.status!=='succeeded')return reply('No verified site result. Refresh and check the current plan.')
 const r=receipt.result
 if(intake)return reply(JSON.stringify(r))
 return reply((edit?'Updated. ':count?'Preview only. ':'Current plan. ')+r.allocated+' of '+r.meals+' meals matched, '+r.unmatched+' unmatched. '+r.trips+' of '+r.drivers+' drivers assigned within '+r.minutes+' minutes.'+(count?'':r.approved?' Approved locally.':' Not approved.'))
}
