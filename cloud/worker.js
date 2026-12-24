import {transact,available} from './transactions.js'
import {conversationInput} from './conversation.js'
import {route} from '../demo-router.js'
import {documents} from './documents.js'

const model='@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const system='Choose the best feasible rescue action. Minimize unmatched meals, then minimize changes. Return only one uppercase action code from the supplied choices.'
const json=(data,status=200,publicFile=false)=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...(publicFile?{'Access-Control-Allow-Origin':'*'}:{})}})
const error=(status)=>json({error:'Request unavailable'},status)
function answer(content,modelName,tool_calls){
 const delta=tool_calls?.length?{tool_calls:tool_calls.map((t,index)=>({...t,index}))}:{content}
 const chunk={model:modelName,choices:[{index:0,delta,finish_reason:delta.tool_calls?'tool_calls':'stop'}]}
 return new Response('data: '+JSON.stringify(chunk)+'\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-store'}})
}
async function review(env,messages){
 const prompt=messages.findLast(m=>m.role==='user')?.content
 if(typeof prompt!=='string'||prompt.length>1200||!prompt.startsWith('Vegetarian meals offered:')||!prompt.includes('meals unmatched'))return error(400)
 return generate(env,[{role:'system',content:system},{role:'user',content:prompt}],false)
}
async function generate(env,messages,chat){
 if(!env.AI)return error(503)
 const day=new Date().toISOString().slice(0,10)
 const budget=await env.DB.prepare('INSERT INTO budget VALUES (?,1) ON CONFLICT(day) DO UPDATE SET calls=calls+1 WHERE calls<250 RETURNING calls').bind(day).first()
 if(!budget)return error(429)
 const result=await env.AI.run(model,{messages,max_tokens:chat?115:10,temperature:0})
 if(!result.response)return error(502)
 if(chat)return json({answer:result.response.slice(0,600)})
 return answer(result.response,model)
}
async function plans(env,body){
 const {id,meals,minutes,assigned,trips}=body
 if(typeof id!=='string'||!(/^[a-f0-9-]{36}$/).test(id))return error(400)
 const now=Date.now(), cutoff=now-86400000
 if(body.action==='read')return json(await env.DB.prepare('SELECT meals,minutes,assigned,trips,saved FROM plans WHERE id=? AND saved>?').bind(id,cutoff).first())
 if(body.action==='delete'){await env.DB.prepare('DELETE FROM plans WHERE id=?').bind(id).run();return json({ok:true})}
 if(body.action!=='save'||![meals,minutes,assigned,trips].every(Number.isInteger)||meals<1||meals>500||minutes<1||minutes>500||assigned!==meals||trips<1||trips>4||assigned>120*trips)return error(400)
 await env.DB.batch([
 env.DB.prepare('DELETE FROM plans WHERE id IN (SELECT id FROM plans WHERE saved<=? LIMIT 50)').bind(cutoff),
 env.DB.prepare('INSERT OR REPLACE INTO plans VALUES (?,?,?,?,?,?)').bind(id,meals,minutes,assigned,trips,now)])
 return json({ok:true})
}
async function handle(req,env){
 const {pathname:path,origin}=new URL(req.url)
 const peers=JSON.parse(env.PEERS)
 const site=peers.find(p=>p.origin===origin)
 if(!site&&origin!==env.DISPATCH)return error(403)
 if(req.method==='POST'){
  if(req.headers.get('origin')!==origin||req.headers.get('content-type')!=='application/json'||Number(req.headers.get('content-length')||Infinity)>65536)return error(403)
  let body
  try{body=await req.json()}catch{return error(400)}
  if(!body||typeof body!=='object'||Array.isArray(body))return error(400)
  if(path.endsWith('/chat/completions')&&(!Array.isArray(body.messages)||body.messages.length>100||body.messages.some(m=>!m||typeof m.role!=='string')||
    body.tools!==undefined&&(!Array.isArray(body.tools)||body.tools.length>64||body.tools.some(t=>typeof t?.function?.name!=='string'))))return error(400)
  if(!site&&path==='/conversation'){
   const messages=conversationInput(body)
   return messages?generate(env,messages,true):error(400)
  }
  if(!site&&path==='/donations')return transact(env.DB,body)
  if(!site&&path==='/plans')return plans(env,body)
  if(!site&&path==='/advisor/v1/chat/completions')return review(env,body.messages)
  if(path==='/v1/chat/completions'){
   const step=route(body.messages,body.tools||[])
   return answer(step.content,'neuro-san-mock',step.toolCalls)
  }
  return error(404)
 }
 if(req.method!=='GET')return error(405)
 if(!site&&path==='/directory')return json({partners:peers,cloud:true,installed:!!env.AI})
 if(!site&&path==='/advisor/agent-manifest.json')return json({brand:'RescueMesh',networks:[{name:'review',front_man:'review',hocon:'./review.json',description:'Review dispatch options'}],llm_router:{base_url:origin+'/advisor/v1',mock:false,publisher_funded:true},allowed_peers:[],peer_policy:{mode:'closed',deny_origins:[]}},200,true)
 if(!site&&path==='/advisor/review.json')return json({metadata:{description:'Review dispatch options'},llm_config:{model_name:model},tools:[{name:'review',function:{description:'Select a feasible rescue action'},instructions:system,tools:[]}]},200,true)
 if(path==='/advisor/links.json')return json({version:1,networks:{}},200,true)
 const docs=documents(origin,site,peers)
 if(site&&env.DB&&path==='/intake.json'){
  const list=await available(env.DB,Date.now())
  docs['intake.json'].metadata.recipient.capacity=list.find(s=>s.name===site.name).capacity
 }
 if(Object.hasOwn(docs,path.slice(1)))return json(docs[path.slice(1)],200,true)
 return env.ASSETS.fetch(req)
}
export default {async fetch(req,env){try{
 const response=await handle(req,env)
 const out=new Response(response.body,response)
 out.headers.set('X-Content-Type-Options','nosniff')
 out.headers.set('Referrer-Policy','no-referrer')
 return out
}catch{return error(503)}}}
