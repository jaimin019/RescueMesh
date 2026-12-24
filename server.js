import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {route} from './demo-router.js'
import {publish} from './runtime.js'

import {advisor,infer,installed} from './local.js'
const model=process.env.LOCAL_MODEL
const origin=p=>'http://127.0.0.1:'+p
import {partners} from './facilities.js'
function documents(port,site){
 const peers=site?[]:partners.map(p=>origin(p.port))
 const name=site?'intake':'dispatch'
 const description=site?'Report vegetarian meal capacity':'Collect available meal capacity from registered recipients'
 const graph=site?publish(site.name,site.capacity):{metadata:{description},tools:[{
  name,function:{description},instructions:'Call each partner once. Return only a JSON array of the exact partner objects you received. Omit unavailable sites.',
  tools:partners.map(p=>origin(p.port)+'/recipient_'+p.port)
 }]}
 graph.llm_config={model_name:model||'mock-1'}
 const manifest={brand:site?.name||'RescueMesh',networks:[{name,front_man:name,hocon:'./'+name+'.json',description,sample_queries:['What capacity is available?']}],
 llm_router:{base_url:origin(port)+'/v1',mock:!model,publisher_funded:!!model},
 allowed_peers:peers,peer_policy:{mode:'closed',deny_origins:[]}}
 const actions=site?['get_capacity']:['get_rescue_status','preview_allocation','set_meal_count']
 manifest.actions={version:1,module:'./site-actions.js',bridge:'./bridge.html',agentTools:actions,effects:site?{read:actions}:{read:actions.slice(0,2),irreversible:['set_meal_count']}}
 const front=graph.tools[0]
 front.instructions=site?'Call website_get_capacity. Return only the name and capacity from its successful result as one JSON object.':
  'For a network collection request call each recipient and return a JSON array of successful results. For questions read website_get_rescue_status. Use website_preview_allocation for hypothetical quantities. Only call website_set_meal_count for explicit edit requests. Never report a change without a successful receipt.'
 for(const action of actions){
  const name='website_'+action
  front.tools.push(name)
  graph.tools.push({name,toolbox:name})
 }
 if(site)manifest.networks.push({...manifest.networks[0],name:'recipient_'+port})
 return {'agent-manifest.json':manifest,[name+'.json']:graph,'links.json':{version:1,networks:{}}}
}
async function completion(body,res){
 if(model){
  const response=await fetch('http://127.0.0.1:11434/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:body.messages,tools:body.tools,stream:true,model}),signal:AbortSignal.timeout(90000)})
  if(!response.ok)throw Error('Local model failed')
  res.writeHead(200,{'Content-Type':'text/event-stream'})
  for await(const chunk of response.body)res.write(chunk)
  return res.end()
 }
 const {messages,tools=[]}=body
 const step=route(messages,tools)
 const content=step.content
 const delta=step.toolCalls.length?{tool_calls:step.toolCalls.map((t,index)=>({...t,index}))}:{content}
 res.writeHead(200,{'Content-Type':'text/event-stream','X-Nsdeploy-LLM-Route':'mock'})
 res.end('data: '+JSON.stringify({model:'neuro-san-mock',choices:[{index:0,delta,finish_reason:step.finishReason}]})+'\n\ndata: [DONE]\n\n')
}
function host(port,site){
 const server=createServer(async(req,res)=>{
 try{
 if(req.headers.host!=='127.0.0.1:'+port){res.writeHead(403);return res.end()}
 res.setHeader('Cache-Control','no-store')
 const file=req.url.split('?')[0]==='/'?(site?'partner.html':'index.html'):req.url.slice(1)
 if(req.method==='POST'&&req.headers.origin===origin(port)&&req.headers['content-type']==='application/json'){
  let raw=''
  for await(const chunk of req){raw+=chunk;if(raw.length>65536)throw Error()}
  const body=JSON.parse(raw)
  if(!site&&file==='advisor/v1/chat/completions')return await infer(body,res)
  if(!site&&file==='register'){
   const {name,capacity}=publish(body.name,body.capacity).metadata.recipient
   if(partners.length>=6||!Number.isInteger(body.time)||body.time<1||body.time>500||partners.some(s=>s.name.toLowerCase()===name.toLowerCase()))throw Error()
   const peer={name,capacity,time:body.time}
   const child=await host(0,peer)
   peer.port=child.address().port
   partners.push(peer)
   return res.end(JSON.stringify(peer))
  }
  if(file==='v1/chat/completions')return await completion(body,res)
  if(site&&file==='capacity'){
   site.capacity=publish(site.name,body.capacity).metadata.recipient.capacity
   return res.end('OK')
  }
 }
 if(!site&&file==='directory')return res.end(JSON.stringify({installed,partners:partners.map(({port,name,time})=>({port,name,time}))}))
 const docs={...documents(port,site),...(!site?advisor(port):{})}
 if(Object.hasOwn(docs,file)){
  res.writeHead(200,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'})
  return res.end(JSON.stringify(docs[file]))
 }
 if(!['index.html','town.svg','story.js','partner.html','agents.js','collaboration.js','site-actions.js','bridge.html','map.js','icons.js','manrope.woff2','runtime.js','app.js','style.css'].includes(file)&&!/^runtime\/(generated\/)?[\w.-]+\.m?js$/.test(file)){res.writeHead(404);return res.end()}
 const data=await readFile(new URL(file,import.meta.url))
 res.writeHead(200,{'Content-Type':file.endsWith('svg')?'image/svg+xml':file.endsWith('woff2')?'font/woff2':file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html'})
 res.end(data)
 }catch{if(!res.headersSent)res.writeHead(400);res.end('Request failed. Check local model or capacity.')}
 })
 return new Promise((resolve,reject)=>{
  server.once('error',reject)
  server.listen(port,'127.0.0.1',()=>{port=server.address().port;console.log(origin(port));resolve(server)})
 })
}
for(const port of [4173,...partners.map(p=>p.port)]){
 if(!process.env.PORT||Number(process.env.PORT)===port)await host(port,partners.find(s=>s.port===port))
}
