import {readFile,readdir,writeFile} from 'node:fs/promises'
const files={}
for(const folder of ['templates','runtime']){
 for(const file of await readdir(folder,{recursive:true,withFileTypes:true})){
  if(!file.isFile())continue
  const path=file.parentPath+'/'+file.name
  files[path.replace(/^templates\//,'')]=await readFile(path,'utf8')
 }
}
files['bridge.html']=await readFile('bridge.html','utf8')
files['links.json']='{"version":1,"networks":{}}'
await writeFile('kit/starter.json',JSON.stringify(files))
