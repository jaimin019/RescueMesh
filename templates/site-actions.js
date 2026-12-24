export async function registerActions(actions){
 const manifest=await (await fetch('/agent-manifest.json')).json()
 const entry=manifest.networks[0]
 actions.register({
  name:manifest.actions.agentTools[0],description:entry.description,effect:'read',
  inputSchema:{type:'object',properties:{},additionalProperties:false},
  ...(['/bridge.html','/bridge'].includes(location.pathname)?{availability:'bridge',callerOrigins:manifest.actions.callerOrigins}:{}),
  async execute(){
   const r=await fetch(entry.hocon,{cache:'no-store'})
   if(!r.ok)throw Error('Network unavailable')
   const {metadata}=await r.json()
   return metadata.recipient||metadata.donor
  }
 })
}
