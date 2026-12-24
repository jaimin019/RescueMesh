import {Engine} from './runtime/engine.js'
const $=id=>document.getElementById(id)
const manifest=await (await fetch('/agent-manifest.json')).json()
const entry=manifest.networks[0]
const {metadata}=await (await fetch(entry.hocon)).json()
$('brand').textContent=manifest.brand
$('count').textContent=metadata.recipient?.capacity??metadata.donor.meals
$('unit').textContent=metadata.recipient?'Open meal slots':'Meals available'
$('description').textContent=entry.description
$('network').href=entry.hocon
$('q').placeholder=entry.sample_queries[0]
$('ask').onsubmit=async e=>{
 e.preventDefault()
 $('ask').inert=true
 try{
  const engine=new Engine()
  engine.onConsent=async()=> 'decline'
  await engine.loadTop()
  const reply=await engine.run($('q').value)
  try{
   const row=JSON.parse(reply)
   $('answer').textContent=row.name+' · '+(row.capacity??row.meals)+' '+$('unit').textContent.toLowerCase()
  }catch{$('answer').textContent=reply}
  $('q').value=''
 }catch{$('answer').textContent='Check the manifest, network and server.'}
 finally{$('ask').inert=false}
}
