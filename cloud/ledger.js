import {donationDraft} from './app.js'
const panel=document.createElement('aside')
panel.className='ledger'
panel.innerHTML=`<div class="line"><h2>Donation reservations</h2><button id="saveDraft" class="primary">Save donation</button></div>
<div class="body"><p>Save a separate snapshot for 24 hours. The preview above does not reserve slots or change saved holds. Use sample pickup names only. Shared demo holds last up to 10 minutes. No deliveries are booked.</p>
<div class="line"><select aria-label="Saved donations" id="records"></select><button id="reloadLedger">Refresh</button></div>
<p id="txStatus" role="status"></p><div id="receipt"></div></div>`
document.querySelector('article').after(panel)
const $=id=>panel.querySelector('#'+id)
const records=$('records'),receipt=$('receipt'),message=$('txStatus')
const key='rescuemesh-ledger-key'
let selected='',busy=false,list=[],timer
function node(tag,text,parent){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
}
async function request(action,body={}){
 let token=localStorage.getItem(key)
 if(!token){token=crypto.randomUUID();localStorage.setItem(key,token)}
 const res=await fetch('/donations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,...body,action}),signal:AbortSignal.timeout(12000)})
 const result=await res.json()
 if(!res.ok)throw Error(result.message||'Could not verify the change. Refresh before retrying.')
 return result
}
async function execute(fn){
 if(busy)return
 busy=true;panel.inert=true;message.textContent='Checking records…'
 try{await fn()}catch(e){message.textContent=e.message+' Refresh to check the latest state.'}
 finally{busy=false;panel.inert=false}
}
function render(){
 clearTimeout(timer)
 receipt.replaceChildren()
 records.replaceChildren()
 for(const r of list)records.add(new Option(r.label+' · '+r.meals+' meals · '+r.state+' · '+r.id.slice(0,6),r.id))
 records.hidden=!list.length
 const r=list.find(item=>item.id===selected)||list[0]
 if(!r)return
 records.value=selected=r.id
 const time=ms=>new Date(ms).toLocaleTimeString()
 const live=r.expires>Date.now()
 const stale=r.expires>0&&!live
 node('h3',r.label+' · '+(stale?'Expired':r.state),receipt)
 node('p',r.meals+' meals · '+r.minutes+' min · '+r.active.length+' drivers'+(live?' · Held until '+time(r.expires):''),receipt)
 function control(parent,label,action,index){
  const btn=node('button',label,parent)
  btn.dataset.tx=action
  btn.onclick=()=>{
   const prompt={reserve:'Hold available slots across the six sample recipients, including Lotus, Riverbank and Cedar? Partial holds are possible.',retry:'Recalculate using available slots without extending this hold?',withdraw:'Simulate this recipient withdrawing and automatically reassign available slots?',driver:'Cancel this driver for this reservation and reassign available trips?',cancel:'Cancel this donation and release all held slots?',delete:'Delete this record and release its slots?'}
   if(!confirm(prompt[action]))return
   execute(async()=>{
    const updated=await request(action,{id:r.id,version:r.version,index})
    await refresh(updated.deleted?'Record removed.':'Updated from shared inventory.')
   })
  }
 }
 if(live){
  node('b',(r.meals-r.left)+' held · '+r.left+' unmatched',receipt)
  for(const t of r.rows){
   const line=node('div','',receipt);line.className='trip'
   node('span',t.name+' · '+t.count+' meals · '+t.driver,line)
   control(line,'Recipient withdraws','withdraw',t.i)
   control(line,'Cancel driver','driver',t.i)
  }
  timer=setTimeout(()=>execute(()=>refresh('Hold ended.')),Math.min(610000,r.expires-Date.now()+500))
 }
 const buttons=node('div','',receipt);buttons.className='trip'
 if(r.state==='Draft')control(buttons,'Reserve capacity','reserve')
 if(live&&r.left)control(buttons,'Retry unmatched','retry')
 if(live||r.state==='Draft')control(buttons,'Cancel donation','cancel')
 control(buttons,'Delete','delete')
 const history=node('details','',receipt)
 node('summary','Reservation history',history)
 for(const event of r.events.slice().reverse())node('p',time(event.at)+' · '+event.text,history)
}
async function refresh(note=''){
 list=await request('list')
 render()
 message.textContent=note||(!list.length?'No donations saved yet.':'')
}
records.onchange=()=>{selected=records.value;render();message.textContent=''}
$('reloadLedger').onclick=()=>execute(()=>refresh())
$('saveDraft').onclick=()=>execute(async()=>{
 const draft=donationDraft()
 const pending='rescuemesh-pending:'+JSON.stringify(draft)
 let id=sessionStorage.getItem(pending)||crypto.randomUUID()
 sessionStorage.setItem(pending,id)
 const saved=await request('create',{...draft,id})
 selected=saved.id
 await refresh('Draft saved. Reserve capacity to hold slots.')
 sessionStorage.removeItem(pending)
 panel.scrollIntoView({block:'nearest'})
})
if(localStorage.getItem(key))execute(()=>refresh())
else{records.hidden=true;message.textContent='No donations saved yet.'}
