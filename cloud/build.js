import '../kit-build.js'
import {mkdir,cp,readFile,writeFile} from 'node:fs/promises'
import {runtimeBundles} from './bundle.js'
const bundles=runtimeBundles()
const local=!process.env.SUBDOMAIN
const domain=process.env.SUBDOMAIN
const db=process.env.DATABASE_ID
if(!local&&(!/^[a-z0-9-]+$/.test(domain)||!db||!/^[a-f0-9-]{36}$/.test(db)))throw Error('Supply a workers.dev subdomain and D1 UUID')
const names=['rescuemesh','rescuemesh-lotus','rescuemesh-river','rescuemesh-cedar']
const origins=names.map((n,i)=>local?'http://127.0.0.1:'+(8787+i):'https://'+n+'.'+domain+'.workers.dev')
import {partners} from '../facilities.js'
const peers=partners.map((site,i)=>({...site,origin:origins[i+1]}))
for(const [i,name] of names.entries()){
 const dir=(local?'.cloud':'.release')+'/'+name
 await mkdir(dir,{recursive:true})
 for(const f of ['runtime','runtime.js','agents.js','collaboration.js','bridge.html','site-actions.js','style.css','manrope.woff2','Lucide-LICENSE','Manrope-LICENSE',...(i?[]:['town.svg','story.js','app.js','map.js','icons.js'])]){
  await cp(f,dir+'/'+f,{recursive:true})
 }
 if(!i){await cp('kit',dir+'/kit',{recursive:true,filter:p=>!p.endsWith('.test.js')});await cp('cloud/ui.js',dir+'/storage.js');await cp('cloud/ledger.js',dir+'/ledger.js')}
 let html=await readFile(i?'cloud/recipient.html':'index.html','utf8')
 if(i){
  await cp('cloud/recipient.js',dir+'/recipient.js')
  html=html.replaceAll('{{name}}',peers[i-1].name).replaceAll('{{dispatch}}',origins[0])
 }else{
  html=html.replace('<html lang=en>','<html lang=en data-cloud="true">').replaceAll('Local demo','Public demo').replace('Local simulation','Sample data').replace('Local AI','Plan review')
 }
 if(bundles){
  await writeFile(dir+'/runtime/dispatch-engine.js',bundles.engine)
  await writeFile(dir+'/runtime/intake-bridge.js',bundles.bridge)
  await writeFile(dir+'/bridge.html',(await readFile('bridge.html','utf8')).replace('action-bridge.js','intake-bridge.js'))
  await writeFile(dir+'/agents.js',(await readFile('agents.js','utf8')).replace('./runtime/engine.js','./runtime/dispatch-engine.js'))
  html=html.replace('<link rel=stylesheet','<link rel=modulepreload href=/runtime/dispatch-engine.js fetchpriority=low><link rel=stylesheet')
 }
 await writeFile(dir+'/index.html',html.replace('<link rel=stylesheet','<link rel=preload href=/manrope.woff2 as=font type=font/woff2 crossorigin><link rel=stylesheet'))
 const headers=`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/
  Content-Security-Policy: base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'
/kit/*
  Content-Security-Policy: base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'
/bridge*
  Content-Security-Policy: base-uri 'none'; object-src 'none'; frame-ancestors ${origins[0]}; script-src 'self'
`
 await writeFile(dir+'/_headers',headers)
 const action=(await readFile('site-actions.js','utf8')).replace('http://127.0.0.1:4173',origins[0])
 await writeFile(dir+'/site-actions.js',action)
 const cfg={name,main:'../cloud/worker.js',compatibility_date:'2025-06-01',workers_dev:true,preview_urls:false,assets:{directory:'./'+name,binding:'ASSETS'},vars:{DISPATCH:origins[0],PEERS:JSON.stringify(peers)}}
 if(!i||!local){
  cfg.d1_databases=[{binding:'DB',database_name:'rescuemesh-demo',database_id:local?'00000000-0000-0000-0000-000000000001':db}]
  if(!local&&!i)cfg.ai={binding:'AI'}
 }
 await writeFile((local?'.cloud':'.release')+'/'+name+'.json',JSON.stringify(cfg,null,2))
}
console.log(origins)
