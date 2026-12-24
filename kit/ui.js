import {generate,validate,presets} from './core.js'

const $=id=>document.getElementById(id)
const wizard=$('builder'),json=obj=>JSON.stringify(obj,null,2)
let step=0
const read=()=>({role:wizard.elements.role.value,brand:$('brand').value,count:$('count').valueAsNumber,port:$('port').valueAsNumber,caller:$('caller').value.trim()})
function preview(){
 const v=read(),p=presets[v.role]
 $('sendPreview').hidden=$('previewNote').hidden=v.role!=='recipient'
 $('type').textContent=p.label
 $('quantity').textContent=v.role==='recipient'?'Available meal slots':'Surplus meals'
 $('title').textContent=v.brand.trim()||'Your organization'
 $('amount').textContent=Number.isInteger(v.count)?v.count:'—'
 $('units').textContent=p.unit
 $('agent').textContent=p.name
 $('tool').textContent=p.action
 $('sample').textContent=p.question
 $('answer').textContent=$('title').textContent+' · '+$('amount').textContent+' '+p.unit
 $('runline').textContent='node server.js  →  http://127.0.0.1:'+v.port
 try{$('code').textContent=json(generate(v));$('error').textContent=''}
 catch(e){$('code').textContent='Check the highlighted details.';$('error').textContent=e.message}
}
function show(){
 wizard.querySelectorAll('fieldset').forEach((el,i)=>{el.hidden=el.disabled=i!==step})
 document.querySelectorAll('.steps b').forEach((el,i)=>el.classList.toggle('active',i<=step))
 $('back').hidden=step===0
 $('next').disabled=false
 wizard.querySelector('fieldset:not([hidden]) h2').setAttribute('tabindex','-1')
 document.querySelectorAll('.steps b').forEach((el,i)=>el.setAttribute('aria-current',i===step?'step':'false'))
 $('next').textContent=step===2?'Download starter ZIP ↓':'Continue →'
 preview()
}
function save(name,content){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([content],{type:name.endsWith('.zip')?'application/zip':'application/json'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function files(){
 const {manifest,graph}=generate(read())
 const {errors}=validate(manifest,graph)
 if(errors.length)throw Error(errors.join(' '))
 return {'agent-manifest.json':json(manifest),[manifest.networks[0].name+'.json']:json(graph)}
}
$('sendPreview').onclick=()=>{
 try{
  const recipient=JSON.parse(files()['intake.json']).metadata.recipient
  sessionStorage.setItem('rescue-preview',json(recipient))
  location.assign('/#partner')
 }catch(err){$('error').textContent=err.message}
}
wizard.oninput=preview
$('back').onclick=()=>{step--;show()}
wizard.onsubmit=async e=>{
 e.preventDefault()
 try{
  if(step===0){generate({...read(),port:8090,caller:''});step++;show();wizard.querySelector('fieldset:not([hidden]) h2').focus();return}
  const custom=files()
  if(step===1){step++;show();wizard.querySelector('fieldset:not([hidden]) h2').focus();return}
  $('next').disabled=true;$('next').textContent='Packaging…'
  const role=read().role
  const [{zipSync,strToU8},r]=await Promise.all([import('./fflate.js'),fetch('/kit/starter.json',{signal:AbortSignal.timeout(30000)})])
  if(!r.ok)throw Error('Download unavailable. Please retry.')
  const contents={...await r.json(),...custom}
  const archive=zipSync(Object.fromEntries(Object.entries(contents).map(([name,value])=>[name,strToU8(value)])),{level:4})
  save('rescuekit-'+role+'.zip',archive)
 }catch(err){$('error').textContent=err.message}
 finally{$('next').disabled=false;if(step===2)$('next').textContent='Download starter ZIP ↓'}
}
for(const [id,i] of [['manifestDownload',0],['networkDownload',1]])$(id).onclick=()=>{
 try{save(...Object.entries(files())[i])}catch(e){$('error').textContent=e.message}
}
function load(){
 const {manifest,graph}=generate(read())
 $('m').value=json(manifest);$('g').value=json(graph)
 check()
}
function check(){
 const box=$('report')
 box.replaceChildren()
 const parse=id=>{try{return JSON.parse($(id).value)}catch{throw Error((id==='g'?'Network':'Manifest')+' is not valid JSON. Check quotes, commas and brackets.')}}
 try{
  const {errors,warnings}=validate(parse('m'),$('g').value.trim()?parse('g'):undefined)
  const title=document.createElement('strong')
  title.textContent=errors.length?errors.length+' issues found':'Structural checks passed'
  if(errors.length)title.className='bad'
  box.append(title)
  for(const message of [...errors,...warnings]){
   const line=document.createElement('p');line.textContent=message;box.append(line)
  }
 }catch(e){box.textContent=e.message}
}
$('check').onclick=check
$('load').onclick=()=>{try{load()}catch(e){$('report').textContent=e.message}}
$('inspect').onclick=()=>{load();location.hash='validate'}
for(const id of ['m','g']){
 $(id).oninput=()=>{$('report').textContent='Run validation again after editing.'}
 $(id+'f').onchange=async e=>{
  const f=e.target.files[0]
  if(!f)return
  if(f.size>1000000){$('report').textContent='Choose a JSON file under 1 MB.';return}
  $(id).value=await f.text();$(id).oninput()
 }
}
function navigate(){
 const tab=['validate','docs'].includes(location.hash.slice(1))?location.hash.slice(1):'build'
 for(const id of ['build','validate','docs'])$(id).hidden=id!==tab
 document.querySelectorAll('.tabs a').forEach(a=>a.classList.toggle('active',a.hash==='#'+tab))
 scrollTo(0,0)
}
window.onhashchange=navigate
show();navigate()
