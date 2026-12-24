const button=document.querySelector('#refresh'),count=document.querySelector('#amount'),statusText=document.querySelector('#statusText')
async function refresh(){
 button.disabled=true
 try{
  const res=await fetch('/intake.json',{cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!res.ok)throw Error()
  const {name,capacity}=(await res.json()).metadata.recipient
  if(name!==document.querySelector('#org').textContent||!Number.isInteger(capacity)||capacity<0)throw Error()
  count.textContent=capacity
  statusText.textContent='Checked at '+new Date().toLocaleTimeString()
 }catch{
  count.textContent='—'
  statusText.textContent='Could not confirm availability. Please refresh.'
 }finally{button.disabled=false}
}
button.onclick=refresh
refresh()
