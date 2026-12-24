import {dispatchAction} from './app.js'
const $=id=>document.getElementById(id)
const tour=new URLSearchParams(location.search).get('demo')==='1'
function openPlan(){
 $('welcome').hidden=true
 scrollTo(0,0)
 $('run').focus({preventScroll:true})
}
$('openPlan').onclick=openPlan
$('home').onclick=()=>tour?location.assign('/#dispatch'):openPlan()
if(['#dispatch','#partner'].includes(location.hash)&&!tour)openPlan()

if(tour){
 document.body.classList.add('tour')
 document.querySelector('.skip').href='#nextStep'
 document.querySelector('.skip').textContent='Skip to demo action'
 $('welcome').hidden=true
 $('guide').hidden=false
 document.title='Guided rescue · RescueMesh'
 const next=$('nextStep')
 const facts=()=>dispatchAction('get_rescue_status',{})
 function show(step,title,copy,action,run){
  $('step').textContent='GUIDED DEMO   /   '+step+' OF 4'
  $('prompt').textContent=title
  $('explain').textContent=copy
  next.textContent=action
  next.removeAttribute('aria-disabled')
  next.onclick=run
 }
 function start(){
  dispatchAction('set_meal_count',{meals:180})
  show(1,'Find room for 60 more meals','Three recipients can take 120 of 180 meals. Allow each partner read to check extra capacity, or decline to see the limits. This demo never books a trip.','Check partner sites →',connect)
 }
 async function connect(){
  next.setAttribute('aria-disabled','true');next.onclick=null
  next.textContent='Checking sites…'
  try{await $('run').onclick()}catch{
   show(1,'Capacity check interrupted','Check your connection and try again.','Retry',connect)
   return
  }
  const f=facts()
  show(2,f.allocated+' of 180 meals matched',$('networkNote').textContent+'. '+
   (f.unmatched?f.unmatched+' still need a destination or driver. ':'All meals fit the proposed routes. ')+
   'What happens if Anya cancels?', 'Cancel Anya’s trip',cancel)
 }
 function toggleDriver(){
  document.querySelector('#drivers button').click()
  return facts()
 }
 function cancel(){
  const f=toggleDriver()
  show(3,f.unmatched?f.unmatched+' meals need another trip':'The remaining drivers have it covered',
   'Dispatch recalculated routes for '+f.drivers+' drivers. '+document.querySelector('.recovery').textContent,
   'Bring Anya back',restore)
 }
 function restore(){
  const f=toggleDriver()
  show(4,f.unmatched?f.unmatched+' meals still unmatched':'All 180 meals have a proposed route',
   f.allocated+' meals across '+f.trips+' trips. '+(f.unmatched?'Try checking the partner sites again. ':'A dispatcher would review the plan before reserving capacity. ')+
   'No reservations were made.','Try again',()=>location.reload())
  $('exitTour').textContent='Open dispatch'
 }
 start()
}
