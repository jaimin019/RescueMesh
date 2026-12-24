import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {browserMockCompletion} from './runtime/llm.js'
const read=file=>readFile(new URL(file,import.meta.url))
const manifest=JSON.parse(await read('agent-manifest.json'))
const port=Number(new URL(manifest.llm_router.base_url).port)
const origin='http://127.0.0.1:'+port
const paths=new Set(['index.html','site.js','site-actions.js','bridge.html','agent-manifest.json','links.json',manifest.networks[0].name+'.json'])
createServer(async(req,res)=>{
 try{
  const file=req.url==='/'?'index.html':req.url.slice(1)
  res.setHeader('Cache-Control','no-store')
  if(req.headers.host!=='127.0.0.1:'+port){res.writeHead(403);return res.end()}
  if(req.method==='POST'&&file==='v1/chat/completions'&&req.headers.origin===origin){
   let raw=''
   for await(const c of req){raw+=c;if(raw.length>65536)throw Error()}
   const {messages,tools}=JSON.parse(raw)
   const step=browserMockCompletion(messages,tools)
   const delta=step.toolCalls.length?{tool_calls:step.toolCalls.map((call,index)=>({...call,index}))}:{content:'No verified capacity result.'}
   if(!step.toolCalls.length){
    const receipt=JSON.parse(messages.findLast(m=>m.role==='tool').content)
    if(receipt.status==='succeeded')delta.content=JSON.stringify(receipt.result)
   }
   res.writeHead(200,{'Content-Type':'text/event-stream','X-Nsdeploy-LLM-Route':'mock'})
   return res.end('data: '+JSON.stringify({model:'neuro-san-mock',choices:[{index:0,delta,finish_reason:step.finishReason}]})+'\n\ndata: [DONE]\n\n')
  }
  if(!paths.has(file)&&!/^runtime\/(generated\/)?[\w.-]+\.m?js$/.test(file))throw Error()
  const data=await read(file)
  res.writeHead(200,{'Access-Control-Allow-Origin':'*','Content-Type':file.endsWith('js')?'text/javascript':file.endsWith('json')?'application/json':'text/html; charset=utf-8'})
  res.end(data)
 }catch{res.writeHead(404);res.end('Resource unavailable')}
}).listen(port,'127.0.0.1',()=>console.log(origin))
