export function networkView(anchor){
 const view=document.createElement('aside')
 view.className='mesh'
 view.innerHTML='<div class="line"><h2>Agent activity</h2><small role="status">Ready to connect</small></div><div class="nodes"></div><details hidden><summary>Connection history</summary><ol></ol></details>'
 anchor.before(view)
 const status=view.querySelector('small'),nodes=view.querySelector('.nodes')
 const peers=new Map(),history=view.querySelector('ol')
 let start=null
 function record(label,detail){
  if(start===null)return
  const line=document.createElement('li')
  line.textContent=((performance.now()-start)/1000).toFixed(2)+'s · '+label+' · '+detail
  history.append(line)
  history.parentElement.hidden=false
 }
 function update(key,label,detail,state='idle'){
  let el=peers.get(key)
  if(!el){
   el=document.createElement('div')
   el.innerHTML='<i></i><div><b></b><span></span></div>'
   nodes.append(el)
   peers.set(key,el)
   el.title=key==='dispatch'?'Browser coordinator':key
   if(key!=='dispatch'){
    const link=document.createElement('a')
    link.href=location.protocol+'//'+key+'/'
    link.target='_blank';link.rel='noopener noreferrer'
    link.textContent='↗';link.setAttribute('aria-label','Open '+label+' in a new tab')
    el.append(link)
   }
   nodes.style.setProperty('--peers',Math.max(1,peers.size-1))
  }
  record(label,detail)
  el.dataset.state=state
  el.querySelector('b').textContent=label
  el.querySelector('span').textContent=detail
 }
 const dispatch=(detail,state='busy')=>update('dispatch','Dispatch',detail,state)
 dispatch('Ready','idle')
 const labels=new Map()
 function directory(entries){
  for(const p of entries){
   const host=p.origin?new URL(p.origin).host:'127.0.0.1:'+p.port
   labels.set(host,p.name)
   update(host,p.name,'Awaiting consent')
  }
 }
 function peer(host,detail,state){update(host,labels.get(host)||host,detail,state)}
 function event(d){
  if(!labels.has(d.peerOrigin))return
  if(d.kind==='remote_fetch'&&d.phase==='start')peer(d.peerOrigin,'Loading network','busy')
  if(d.kind==='remote_call'&&d.phase==='start')peer(d.peerOrigin,'Reading capacity','busy')
  if(d.kind==='consent'&&d.decision==='declined')peer(d.peerOrigin,'Declined','blocked')
  if(d.status==='error')peer(d.peerOrigin,'Unavailable','blocked')
 }
 function finish(rows){
  for(const [host,name] of labels){
   if(peers.get(host).dataset.state==='blocked')continue
   const row=rows.find(r=>r.name===name)
   peer(host,row?row.capacity+' slots verified':'No verified result',row?'ok':'blocked')
  }
  dispatch(rows.length+' sites connected',rows.length?'ok':'blocked')
  status.textContent='Capacity check · '+((performance.now()-start)/1000).toFixed(1)+'s'
 }
 window.addEventListener('replanned',({detail:d})=>{
  dispatch(d.reassigned+(d.reassigned===1?' trip reassigned':' trips reassigned'),d.left?'blocked':'ok')
  status.textContent=d.left?d.left+' meals unmatched':'Replanned · Review required'
 })
 return {dispatch,directory,event,finish,begin(){
  start=performance.now();history.replaceChildren();nodes.replaceChildren();labels.clear();peers.clear();status.textContent='Checking partner sites';dispatch('Discovering partners')
 }}
}
