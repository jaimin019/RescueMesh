import {AgentNetwork,validateNetwork} from '../runtime/kernel.js'
export const presets={
 recipient:{name:'intake',action:'get_capacity',label:'Recipient',unit:'open slots',question:'How many meals can you accept?'},
 donor:{name:'donation',action:'get_donation',label:'Donor',unit:'meals available',question:'How many meals can you offer?'}
}
const text=x=>typeof x==='string'&&x.trim().length>0
function publicUrl(value){
 try{
  const url=new URL(value)
  return !url.username&&!url.password&&!url.search&&!url.hash&&(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname))
 }catch{return false}
}
export function generate({role,brand,count,caller,port}){
 const config=Object.hasOwn(presets,role)&&presets[role]
 if(!config||!text(brand)||brand.length>45||/[\u0000-\u001f]/.test(brand))throw Error('Enter an organization name of 1–45 characters.')
 if(!Number.isInteger(count)||count<1||count>500)throw Error('Enter 1–500 whole meals.')
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Choose a port between 1024 and 65535.')
 if(caller&&(!publicUrl(caller)||new URL(caller).pathname!=='/'))throw Error('Use an HTTPS origin without a path, or a loopback HTTP origin.')
 const {name,action,unit,question}=config
 const tool='website_'+action
 const description='Read the current number of '+unit+'.'
 const manifest={brand:brand.trim(),networks:[{name,front_man:name,hocon:'./'+name+'.json',description,sample_queries:[question]}],
 llm_router:{base_url:'http://127.0.0.1:'+port+'/v1',mock:true},allowed_peers:[],peer_policy:{mode:'closed',deny_origins:[]},
 actions:{version:1,module:'./site-actions.js',bridge:'./bridge.html',agentTools:[action],effects:{read:[action]},callerOrigins:caller?[new URL(caller).origin]:[]}}
 const record=role==='recipient'?{name:manifest.brand,capacity:count}:{name:manifest.brand,meals:count}
 const graph={metadata:{description,[role]:record},llm_config:{model_name:'mock-1'},tools:[{name,function:{description},instructions:'Call '+tool+' to read the published count. Report the successful result only. Never promise reservations or deliveries.',tools:[tool]},{name:tool,toolbox:tool}]}
 return {manifest,graph}
}
export function validate(manifest,graph){
 const errors=[],warnings=[]
 const add=(valid,msg)=>{if(!valid)errors.push(msg)}
 const networks=manifest?.networks
 if(!Array.isArray(networks)||!networks.length)return {errors:['networks must be a nonempty array.'],warnings}
 const names=new Set()
 for(const [i,n] of networks.entries()){
  const path='networks['+i+']'
  add(text(n?.name)&&!names.has(n.name),path+'.name must be present and unique.')
  names.add(n?.name)
  add(text(n?.front_man),path+'.front_man must name an agent.')
  add(text(n?.hocon)&&(/^(?:\.\/|\/)?[\w.-]+(?:\/[\w.-]+)*\.json$/.test(n.hocon)||publicUrl(n.hocon)),path+'.hocon must reference a JSON file or HTTPS URL.')
 }
 const router=manifest.llm_router?.base_url
 add(publicUrl(router)||publicUrl(manifest.llm_router?.byok_router),'Provide an HTTPS or local development model router.')
 if(publicUrl(router)&&router.startsWith('http:'))warnings.push('Loopback router for local development. Use the hosted site origin for public release.')
 if(manifest.llm_router?.mock)warnings.push('The router declares deterministic demo responses.')
 add(['open','closed'].includes(manifest.peer_policy?.mode),'Set peer_policy.mode to open or closed.')
 add(Array.isArray(manifest.allowed_peers)&&manifest.allowed_peers.every(publicUrl),'allowed_peers must be an array of valid URLs.')
 if(/"(?:api_key|apikey|password|authorization|access_token|secret)"\s*:\s*"[^"]+"/i.test(JSON.stringify([manifest,graph])))errors.push('Possible credential field. Remove private values from public files.')
 if(graph===undefined)warnings.push('Manifest only. Add a network to verify its agents and actions.')
 else if(!graph||!Array.isArray(graph.tools)||!graph.tools.length)errors.push('Network tools must be a nonempty array.')
 else try{
  const entry=networks.find(n=>n&&graph.tools.some(t=>t?.name===n.front_man&&!t?.toolbox))
  add(entry,'No front_man matches an agent in this network.')
  const network=new AgentNetwork(graph,entry?.name||'check')
  const result=validateNetwork(network)
  errors.push(...result.errors)
  if(entry)add(network.findFrontMan()===entry.front_man,'front_man does not match the runtime entry point.')
  const actions=manifest.actions?.agentTools
  const seen=new Set()
  for(const t of graph.tools){
   add(text(t?.name)&&!seen.has(t.name),'Every tool needs a unique name.')
   seen.add(t?.name)
   if(t?.toolbox?.startsWith('website_'))add(Array.isArray(actions)&&actions.includes(t.toolbox.slice(8))&&text(manifest.actions.module),'Register '+t.toolbox+' in actions.agentTools and provide actions.module.')
   for(const ref of t?.tools||[])if(typeof ref==='string'&&ref.startsWith('website_'))add(graph.tools.some(a=>a?.name===ref&&a.toolbox===ref),'Missing toolbox definition for '+ref+'.')
  }
 }catch(e){errors.push('Network parsing failed. '+e.message)}
 return {errors:[...new Set(errors)],warnings}
}
