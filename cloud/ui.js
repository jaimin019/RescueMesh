const key='rescuemesh-demo-id'
const summary=document.createElement('aside')
summary.className='chat'
summary.innerHTML='<h2>Last saved approval</h2><p id="saved"></p><button id="forget">Delete summary</button>'
document.querySelector('.advisor').after(summary)
const status=summary.querySelector('#saved'),forget=summary.querySelector('#forget')
async function update(action,values={}){
 try{
  let id=localStorage.getItem(key)
  if(!id&&action==='save'){
   id=crypto.randomUUID()
   localStorage.setItem(key,id)
  }
  if(!id){summary.hidden=true;return}
  const response=await fetch('/plans',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action,...values})})
  if(!response.ok)throw Error()
  const record=await response.json()
  if(action==='delete'||!record){localStorage.removeItem(key);summary.hidden=true;return}
  const {meals,trips,minutes}=action==='save'?values:record
  summary.hidden=false
  status.textContent=meals+' meals · '+trips+' trips · '+minutes+' min. Available to this browser for 24 hours. No booking was made.'
 }catch{
  summary.hidden=false
  status.textContent='Database unavailable. This page still works. Saved status could not be verified.'
 }
}
let pending=update('read')
forget.onclick=()=>{pending=pending.then(()=>update('delete'))}
window.addEventListener('approved',e=>{pending=pending.then(()=>update('save',{meals:e.detail.meals,minutes:e.detail.minutes,assigned:e.detail.allocated,trips:e.detail.trips}))})
