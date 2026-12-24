import {networkView} from './collaboration.js'
const loadRuntime=()=>import('./runtime/engine.js')
async function directory(){
 const res=await fetch('/directory',{signal:AbortSignal.timeout(8000)})
 if(!res.ok)throw Error('Partner directory unavailable. Try again.')
 const data=await res.json()
 if(!Array.isArray(data.partners))throw Error('Invalid partner directory.')
 return data
}
const $=id=>document.getElementById(id)
const coordinator=!!$('stats')
if(!coordinator)$('panel').innerHTML='<aside class=bottom><div class=line><h2>Intake agent</h2><button id=run class=primary>Run network</button></div><div class=body><div id=feedback></div><details><summary>Execution trace</summary><pre id=log></pre></details><a href="/agent-manifest.json">View manifest</a></div></aside>'
const hosted=!!document.documentElement.dataset.cloud
const flow=coordinator?networkView(document.querySelector('article')):null
const btn=$('run'),log=$('log'),feedback=$('feedback')
async function engineAt(originUrl){
 const {Engine}=await loadRuntime()
 const engine=new Engine({originUrl})
 engine.onActionConfirm=async items=>confirm(items.map(i=>i.description+' '+i.origin+' '+JSON.stringify(i.arguments)).join('\n')+' Continue?')
 engine.trace.addEventListener('event',({detail:d})=>{
  flow?.event(d)
  if(d.phase!=='update')log.textContent+=[d.phase,d.kind,d.origin,d.agent,d.peerOrigin,d.decision,d.error].filter(Boolean).join(' · ')+'\n'
 })
 return engine
}
const allocation=detail=>window.dispatchEvent(new CustomEvent('allocation',{detail}))
btn.onclick=async()=>{
 if(btn.disabled)return
 btn.disabled=true
 if(coordinator)$('add').disabled=true
 flow?.begin()
 if(coordinator)allocation([])
 feedback.textContent='Checking published capacity…'
 log.textContent=''
 try{
 const engine=await engineAt(location.origin)
 const allowed=new Set()
 engine.onConsent=async info=>{
  if(!confirm('Read the published intake network from '+info.peerOrigin+'? It will run in this browser to check capacity.'))return 'decline'
  allowed.add(info.peerOrigin)
  return 'allow'
 }
  const entries=coordinator?(await directory()).partners:[]
  flow?.directory(entries)
  await engine.loadTop()
  const answer=await engine.run('Collect published capacity from all registered partners.')
  log.textContent+=answer+'\n'
  const data=JSON.parse(answer)
  let rows=[data]
  if(coordinator){
   if(!Array.isArray(data))throw Error('Invalid network response')
   rows=entries.flatMap(({name,port,time,origin})=>{
    const host=origin?new URL(origin).host:'127.0.0.1:'+port
    const result=engine.trace.events.find(e=>e.kind==='agent_result'&&e.origin===host&&e.agent==='intake')
    if(!allowed.has(host)||!result)return []
    const record=JSON.parse(result.text)
    const row=data.find(r=>r?.name===name&&record.name===name&&record.capacity===r.capacity)
    return row&&Number.isInteger(row.capacity)&&row.capacity>=0&&row.capacity<=500?[{name,capacity:row.capacity,time}]:[]
   })
   allocation(rows)
   flow.finish(rows)
   $('networkNote').textContent=rows.length+' of '+entries.length+' sites connected'
  }
  feedback.textContent=rows.map(r=>r.name+' · '+r.capacity+' meals').join('   /   ')||'No sites connected. Only sample recipients are active.'
 }catch(e){flow?.finish([]);feedback.textContent='Network incomplete. '+e.message;if(coordinator)$('networkNote').textContent='Connection failed · See activity'}
 finally{btn.disabled=false;if(coordinator)$('add').disabled=false}
}
async function initAdvisor(){
 const {installed,cloud,partners}=await directory()
 if(!btn.disabled&&!$('networkNote').textContent)flow.directory(partners)
 $('review').disabled=false
 $('mode').textContent=cloud?(installed?'Workers AI':'Planner preview'):installed?'Qwen3 · On device':'Setup required'
 $('review').onclick=async()=>{
  const facts=window.currentFacts
  $('review').disabled=true
  $('advice').textContent=cloud?'Checking allocation options…':'Reviewing the current plan on this Mac…'
  try{
   const advisor=await engineAt(location.origin+'/advisor')
   await advisor.loadTop()
   const result=await advisor.run(facts.prompt)
   log.textContent+='Advisor selection · '+result+'\n'
   if(facts===window.currentFacts)$('advice').textContent=facts.describe(result).replace('Local AI',cloud?'Workers AI':'Local AI')
  }catch(e){if(facts===window.currentFacts)$('advice').textContent=cloud?'AI unavailable. '+facts.describe(''):'Review unavailable. '+e.message}
  finally{$('review').disabled=false}
 }
}

if(coordinator)initAdvisor().catch(()=>{$('mode').textContent='Advisor unavailable'})
const chat=document.createElement('aside')
chat.className='chat'
chat.innerHTML='<form id="ask"><label for="question">Ask '+(coordinator?'dispatch':'intake')+'</label><input id="question" data-agent-check="input" required maxlength="220" autocomplete="off"><button class="primary" data-agent-check="send">Send</button></form><div id="answer" role="status"></div>'
const history=[]
let previewCount=null,revision=null
const answers=document.createElement('div')
answers.className='history'
chat.append(answers)
if(coordinator&&hosted){
 const note=document.createElement('small')
 note.textContent='Workers AI receives your question, recent turns and plan counts. Use sample data only.'
 chat.append(note)
}
if(coordinator)$('stats').after(chat)
else $('panel').before(chat)
$('question').placeholder=coordinator?'Try “What if we had 190 meals?” or “Set 190 meals”':'How many meals can you accept?'
for(const control of [btn,$('question'),$('review'),$('nextStep')].filter(Boolean)){
 for(const event of ['pointerenter','focus'])control.addEventListener(event,()=>loadRuntime().catch(()=>{}),{once:true})
}
$('ask').onsubmit=async e=>{
 e.preventDefault()
 const text=$('question').value.trim()
 if(!text||$('ask').inert)return
 $('ask').inert=true
 $('answer').textContent='Checking the site…'
 try{
 const engine=await engineAt(location.origin)
 const before=window.currentFacts
 if(revision!==before)previewCount=null
 const follow=previewCount&&!/\d|current|actual|status|reset|^(please )?(set|change|update)/i.test(text)
 const query=follow?'Preview '+previewCount+' meals':text
 flow?.dispatch('Reading plan')
 engine.onConsent=async info=>confirm('Read published capacity at '+info.peerOrigin+'?')?'allow':'decline'
  await engine.loadTop()
  const result=await engine.run(query)
  let answer=result
  if(!coordinator){
   try{const row=JSON.parse(result);if(row.name&&Number.isInteger(row.capacity))answer=row.name+' can accept '+row.capacity+' meals.'}catch{}
  }
  if(coordinator&&hosted&&/^(Preview only|Current plan|Updated)\./.test(result)){
   const {dispatchAction}=await import('./app.js')
   const count=result.startsWith('Preview only')?Number(result.match(/of (\d+) meals/)[1]):null
   const facts=dispatchAction(count?'preview_allocation':'get_rescue_status',{meals:count})
   const snapshot=window.currentFacts
   previewCount=count
   revision=snapshot
   flow.dispatch('Generating answer')
   const request={question:text,facts,preview:!!count,history:history.slice(-3)}
   try{
    const res=await fetch('/conversation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request),signal:AbortSignal.timeout(18000)})
    if(!res.ok)throw Error('Unavailable')
    const reply=(await res.json()).answer
    if(!reply)throw Error('Empty')
    answer=result+'\nAI suggestion · '+reply
   }catch{answer=result+'\nAI unavailable. Showing verified counts only.'}
   if(snapshot!==window.currentFacts)answer='The plan changed during this response. Ask again to review the new allocation.'
  }
  flow?.dispatch('Answered','ok')
  history.push({question:text,answer})
  if(history.length>4)history.shift()
  answers.replaceChildren()
  for(const turn of history.slice(0,-1)){
   const item=document.createElement('p')
   item.textContent=turn.question+' — '+turn.answer
   answers.append(item)
  }
  $('answer').textContent=answer
  const q=document.createElement('b')
  q.textContent=text
  $('answer').prepend(q)
  $('question').value=''
 }catch(e){flow?.dispatch('Unable to verify','blocked');$('answer').textContent='Unable to verify the result. '+e.message}
 finally{$('ask').inert=false}
}
