import {publish} from '../runtime.js'
export function documents(base,site,partners){
 const peers=site?[]:partners.map(p=>p.origin)
 const name=site?'intake':'dispatch'
 const description=site?'Report vegetarian meal capacity':'Collect available meal capacity from registered recipients'
 const graph=site?publish(site.name,site.capacity):{metadata:{description},tools:[{
  name,function:{description},instructions:'Call each partner once. Return only a JSON array of the exact partner objects you received. Omit unavailable sites.',
  tools:partners.map(p=>p.origin+'/recipient_'+p.port)
 }]}
 graph.llm_config={model_name:'mock-1'}
 const manifest={brand:site?.name||'RescueMesh',networks:[{name,front_man:name,hocon:'./'+name+'.json',description,sample_queries:['What capacity is available?']}],
 llm_router:{base_url:base+'/v1',mock:true,publisher_funded:false},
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
 if(site)manifest.networks.push({...manifest.networks[0],name:'recipient_'+site.port})
 return {'agent-manifest.json':manifest,[name+'.json']:graph,'links.json':{version:1,networks:{}}}
}
