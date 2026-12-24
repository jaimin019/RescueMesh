import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
const path=s=>fileURLToPath(new URL(s,import.meta.url))
const python=path('../../work/ai/bin/python')
export const installed=existsSync(python)&&existsSync(path('../../work/model/model.safetensors'))
const model='Qwen3-1.7B-4bit'
export function advisor(port){
 return {
 'advisor/agent-manifest.json':{brand:'RescueMesh Local',networks:[{name:'review',front_man:'review',hocon:'./review.json',description:'Review a rescue plan'}],llm_router:{base_url:'http://127.0.0.1:'+port+'/advisor/v1',mock:false,publisher_funded:true},allowed_peers:[],peer_policy:{mode:'closed',deny_origins:[]}},
 'advisor/links.json':{version:1,networks:{}},
 'advisor/review.json':{metadata:{description:'Local dispatch review'},llm_config:{model_name:model},tools:[{name:'review',function:{description:'Review dispatch constraints'},instructions:'You advise a food rescue dispatcher. Use the supplied facts only. Select the most helpful feasible action. Output exactly one action code in uppercase without explanation or punctuation. Do not recalculate or invent facts. Never claim delivery or take action.',tools:[]}]}
 }
}
let busy=false
export async function infer(body,res){
 if(!installed||busy){res.writeHead(503,{'Content-Type':'text/plain'});return res.end(busy?'Local model busy. Try again.':'Run the local setup first.')}
 busy=true
 try{
 const input=JSON.stringify(body.messages)
 if(input.length>6000)throw Error('Input too long')
 const content=await new Promise((resolve,reject)=>{
  const child=execFile(python,[path('advisor.py')],{timeout:60000},(err,out,stderr)=>{
   if(err){console.warn(stderr.slice(-500));return reject(err)}
   try{resolve(JSON.parse(out))}catch(e){reject(e)}
  })
  child.stdin.on('error',reject)
  child.stdin.end(input)
 })
 res.writeHead(200,{'Content-Type':'text/event-stream'})
 res.end('data: '+JSON.stringify({model,choices:[{index:0,delta:{content},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n')
 }finally{busy=false}
}
