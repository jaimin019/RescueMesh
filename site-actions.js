const empty={type:'object',properties:{},additionalProperties:false}
const count={type:'object',properties:{meals:{type:'integer',minimum:1,maximum:500}},required:['meals'],additionalProperties:false}
export function registerActions(actions){
 if(document.getElementById('stats')){
  for(const [name,description,inputSchema,effect] of [
   ['get_rescue_status','Read current allocation, approval and active driver counts.',empty,'read'],
   ['preview_allocation','Calculate a proposed meal count using available drivers and the current recipients without changing the page.',count,'read'],
   ['set_meal_count','Change this local donation and clear its previous approval. Does not book transport or reserve meals.',count,'irreversible']
  ])actions.register({name,description,inputSchema,effect,execute:args=>import('./app.js').then(app=>app.dispatchAction(name,args))})
 }else{
  actions.register({name:'get_capacity',description:'Read the current published capacity of this recipient.',inputSchema:empty,effect:'read',
   ...(['/bridge','/bridge.html'].includes(location.pathname)?{availability:'bridge',callerOrigins:['http://127.0.0.1:4173']}:{}),
   async execute(_,context){
    const r=await fetch('/intake.json',{signal:context.signal,cache:'no-store'})
    if(!r.ok)throw Error('Capacity unavailable')
    return (await r.json()).metadata.recipient
   }})
 }
}
