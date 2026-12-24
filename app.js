const hosted=document.documentElement.dataset.cloud==='true'
const persistent=hosted&&new URLSearchParams(location.search).get('demo')!=='1'
let approvalReady=!persistent
if(persistent){
 const warn=feature=>{
  const note=document.createElement('p')
  note.setAttribute('role','alert')
  note.textContent=feature+' unavailable. Reload to retry. You can still preview routes.'
  document.getElementById('stats').after(note)
 }
 import('./storage.js').then(()=>{approvalReady=true;$('approve').disabled=approved||!!dispatchAction('get_rescue_status',{}).unmatched}).catch(()=>warn('Saving approvals'))
 import('./ledger.js').catch(()=>warn('Donation reservations'))
}
import {publish,discover,plan,reviewScenario} from './runtime.js'
const $=id=>document.getElementById(id),dialog=document.querySelector('dialog'),form=document.querySelector('form')
const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const names=['Anya','Ravi','Noor','Dev']
let donor='Garden Hotel',total=120,minutes=45,off=new Set(),approved=false,sites=[
{name:'Eastside Pantry',capacity:50,time:12,x:462,y:82},
{name:'Hope Kitchen',capacity:40,time:19,x:140,y:101},
{name:'Sunrise Shelter',capacity:30,time:26,x:395,y:266}]

import {icon} from './icons.js'
import {colors,renderMap} from './map.js'
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)))
let previous=[],recovery=''
const notice=document.createElement('aside')
notice.className='recovery'
notice.setAttribute('role','status')
$('drivers').parentNode.before(notice)
function draw(event){
 const active=names.filter(n=>!off.has(n)),{rows,left}=plan(total,minutes,sites,active,previous)
 if(event){
  const changes=rows.filter(r=>r.driver&&previous.find(o=>o.i===r.i)?.driver!==r.driver)
  recovery=event.name+(event.cancel?' cancelled. ':' returned. ')+
   (changes.length?changes.map(r=>r.driver+' → '+r.name+' ('+r.count+' meals)').join(' · ')+'. ':'No new assignments. ')+
   (left?left+' meals still need a trip. Restore a driver or check partner capacity.':'All meals covered. Review the revised plan.')
  notice.textContent=recovery
  window.dispatchEvent(new CustomEvent('replanned',{detail:{left,reassigned:changes.length}}))
 }else{recovery='';notice.textContent=''}
 previous=rows
 const trips=rows.filter(r=>r.count).length
 window.currentFacts=reviewScenario(total,minutes,sites,active,approved)
 $('advice').textContent='Check your plan for bottlenecks and get a suggested next step.'
 $('title').textContent=donor
 $('state').textContent=left?'Needs attention':approved?'Approved':'Ready for review'
 $('state').className=left?'warn':''
 $('stats').innerHTML=[['utensils','Vegetarian meals',total,''],['package-check','Meals allocated',total-left,' / '+total],['truck','Drivers assigned',trips,' / '+active.length],['clock-3','Delivery window',minutes,' min']].map(([i,k,v,u])=>'<div><span>'+icon(i)+'</span><div><small>'+k+'</small><b>'+v+'<em>'+u+'</em></b></div></div>').join('')
 renderMap(rows)
 $('rows').innerHTML=rows.map(s=>`<div class=row><i style="background:${s.count?colors[s.i]:'#81908d'}">${s.i+1}</i><div>${safe(s.name)}<div class=sub>${s.driver||'Unassigned'} · ${s.time} min · limit ${s.capacity}</div></div><b>${s.count} <small>meals</small></b></div>`).join('')
 $('drivers').innerHTML=names.map(n=>`<div class=row><span class=avatar>${n[0]}</span><div>${n}<div class=sub>${off.has(n)?'Unavailable':rows.some(s=>s.driver===n)?'Assigned':'Standby'}</div></div><button aria-label="${off.has(n)?'Restore':'Cancel'} ${n}">${off.has(n)?'Restore':'Cancel'}</button></div>`).join('')
 document.querySelectorAll('#drivers button').forEach((b,i)=>b.onclick=()=>{const focused=document.activeElement===b;const n=names[i];if(off.has(n))off.delete(n);else off.add(n);approved=false;draw({name:n,cancel:off.has(n)});if(focused)document.querySelectorAll("#drivers button")[i].focus({preventScroll:true})})
 $('message').className=left?'warn':''
 $('message').innerHTML=icon(left?'circle-alert':'circle-check')+(left?left+' meals unmatched. Check drivers and capacity.':approved?'Approved locally. No messages sent.':'All meals matched within the delivery window.')
 $('approve').disabled=!approvalReady||!!left||approved
 $('approve').innerHTML=approved?icon('check')+' Plan approved':'Approve plan '+icon('arrow-right')
}
$('approve').onclick=()=>{
 if(hosted&&!confirm('Save the approved meal, driver and timing totals for this browser for 24 hours? No booking or message will be sent.'))return
 approved=true;draw()
 if(hosted)window.dispatchEvent(new CustomEvent('approved',{detail:dispatchAction('get_rescue_status',{})}))
}
$('reset').onclick=()=>location.reload()
$('closeBtn').onclick=()=>dialog.close()
function openForm(title,fields,button,action){
$('heading').textContent=title;$('fields').innerHTML=fields;$('submitBtn').textContent=button;$('error').textContent=''
const submit=$('submitBtn')
submit.disabled=false
form.onsubmit=async e=>{
 e.preventDefault()
 if(submit.disabled)return
 submit.disabled=true
 const current=form.onsubmit
 try{
  await action(Object.fromEntries(new FormData(form)),()=>dialog.open&&current===form.onsubmit)
  if(current===form.onsubmit){dialog.close();draw()}
 }catch(err){if(current===form.onsubmit)$('error').textContent=err.message}
 finally{if(current===form.onsubmit)submit.disabled=false}
}
dialog.showModal()
}
const field=(name,label,v,num=false)=>`<label>${label}<input required name="${name}" value="${v}" ${num?'type=number min=1 max=500':'maxlength=120'}></label>`
$('edit').onclick=()=>openForm('Edit donation',field('d','Pickup',safe(donor))+field('n','Vegetarian meals',total,true)+field('m','Minutes available',minutes,true),'Recalculate',v=>{if(!v.d.trim())throw Error('Enter a pickup');donor=v.d.trim();total=+v.n;minutes=+v.m;approved=false})
$('home').onclick=()=>scrollTo({top:0,behavior:'smooth'})
$('expand').onclick=()=>{
 const full=$('map').parentNode.classList.toggle('expanded')
 $('expand').innerHTML=icon(full?'minimize':'maximize-2')
 $('expand').setAttribute('aria-label',full?'Close expanded map':'Expand map')
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.expanded'))$('expand').click()})
let guest=null,registered=[]
const preview=document.createElement('aside')
preview.className='partnerPreview'
preview.hidden=true
preview.innerHTML='<span role="status"></span><button>Remove preview</button>'
document.querySelector('article').before(preview)
const key=name=>name.normalize('NFKC').trim().toLowerCase()
function setPartners(rows){
 registered=rows
 const known=[...sites.slice(0,3),...rows]
 if(guest&&known.some(s=>key(s.name)===key(guest.name)))guest=null
 sites.splice(3,Infinity,...rows,...(guest?[guest]:[]))
 preview.hidden=!guest
 preview.firstChild.textContent=guest?guest.name+' · '+guest.capacity+' slots · '+guest.time+' min · '+(guest.url?'Published snapshot':'RescueKit sample')+'. Preview only. Shared reservations exclude this partner.':''
 approved=false
 draw()
}
preview.querySelector('button').onclick=()=>{guest=null;setPartners(registered);$('add').focus({preventScroll:true})}
function addGuest(data,time){
 const row=publish(data.name,data.capacity).metadata.recipient
 if(!Number.isInteger(time)||time<1||time>500)throw Error('Enter a trip duration from 1 to 500 minutes.')
 if([...sites.slice(0,3),...registered].some(s=>key(s.name)===key(row.name)))throw Error('This recipient is already in the plan.')
 if(registered.length>=6)throw Error('This directory is full.')
 guest={...row,time,url:data.url}
 setPartners(registered)
}
function partnerForm(sample){
 const intro=sample?'<p>'+safe(sample.name)+' · '+sample.capacity+' sample slots from RescueKit.</p>':
 field('url','Intake network',hosted?'':'http://127.0.0.1:4174/intake')+'<p>Use an HTTPS address ending in /intake or a local starter. Only the manifest and capacity data are read.</p>'
 openForm('Preview a partner',intro+field('t','Estimated minutes',9,true)+'<p>One temporary recipient per tab. This replaces any previous preview. Shared reservations use registered sites only.</p>'+(hosted?'<a href="/kit/">Create a RescueKit sample ↗</a>':''),sample?'Add to preview':'Read published capacity',async(v,active)=>{
  const data=sample||await discover(v.url)
  if(active())addGuest(data,+v.t)
 })
}
$('add').onclick=()=>partnerForm()
if(hosted&&location.hash==='#partner'&&new URLSearchParams(location.search).get('demo')!=='1'){
 try{
  const sample=JSON.parse(sessionStorage.getItem('rescue-preview'))
  sessionStorage.removeItem('rescue-preview')
  if(sample)partnerForm(publish(sample.name,sample.capacity).metadata.recipient)
 }catch{$('networkNote').textContent='Recreate the sample in RescueKit.'}
}
$('partners').onclick=async()=>{
 let partners
 try{
  const response=await fetch('/directory',{signal:AbortSignal.timeout(8000)})
  if(!response.ok)throw Error()
  partners=(await response.json()).partners
 }catch{$('networkNote').textContent='Directory unavailable. Try again.';return}
 openForm('Partner directory',hosted?'<p>Read-only sample sites. Run the network to request their capacity.</p>'+partners.map(p=>'<a class=row target=_blank rel=noopener href="'+p.origin+'/">'+safe(p.name)+' ↗</a>').join(''):'<p>Each recipient publishes its own capacity. Open a site to update it, then run the network.</p>'+partners.map(p=>'<a class=row target=_blank rel=noopener href="'+(p.origin||"http://127.0.0.1:"+p.port)+'/">'+safe(p.name)+' · '+p.time+' min '+icon('external-link')+'</a>').join('')+'<p>Use RescueKit to publish a new partner.</p>','Run network',()=>setTimeout(()=>$('run').click(),50))
}
$('kit').onclick=()=>{
 if(hosted){location.assign('/kit/');return}
 openForm('RescueKit',field('name','Organization','Community Kitchen')+field('c','Meal capacity',65,true)+field('t','Trip in minutes',14,true)+'<p>Publish a temporary site on this Mac and list it in the partner directory. Up to six sites including the two examples.</p><button type=button id=download>Download intake.json</button>','Publish local partner',async v=>{
  publish(v.name,+v.c)
  const r=await fetch('/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:v.name,capacity:+v.c,time:+v.t})})
  if(!r.ok)throw Error('Use a unique name and check the six-site limit.')
  $('networkNote').textContent='Partner added · Run network'
 })
 $('download').onclick=()=>{
  try{
   const v=Object.fromEntries(new FormData(form))
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(publish(v.name,+v.c),null,2)]))
   a.download='intake.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }catch(e){$('error').textContent=e.message}
 }
}
window.addEventListener('allocation',event=>setPartners(event.detail))
draw()

export function dispatchAction(name,{meals}){
 const change=name==='set_meal_count'
 const requested=name==='get_rescue_status'?total:meals
 if(!Number.isInteger(requested)||requested<1||requested>500)throw Error('Enter 1–500 whole meals.')
 if(change){
  total=requested
  approved=false
  draw()
 }
 const active=names.filter(n=>!off.has(n))
 const {left,rows}=plan(requested,minutes,sites,active)
 const withExtraDriver=plan(requested,minutes,sites,[...active,'Extra']).left
 const withExtraSite=plan(requested,minutes,[...sites,{capacity:60,time:1}],active).left
 return {withExtraDriver,withExtraSite,meals:requested,allocated:requested-left,unmatched:left,drivers:active.length,
  trips:rows.filter(r=>r.count).length,minutes,approved:name==='get_rescue_status'&&approved}
}

export function donationDraft(){
 return {label:donor,meals:total,minutes,active:names.filter(n=>!off.has(n))}
}
