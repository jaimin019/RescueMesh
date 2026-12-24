// Only transform generated Worker assets. Keep the reference runtime sources intact.
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
const executable=process.env.ESBUILD||['node_modules/.bin/esbuild','../../work/cloud/node_modules/.bin/esbuild'].find(path=>existsSync(path))
export function runtimeBundles(){
 if(!executable){
  if(process.env.SUBDOMAIN)throw Error('Install esbuild 0.28.2 or set ESBUILD to its executable path before release.')
  console.warn('Using separate runtime modules. Install esbuild to test the optimized build.')
  return null
 }
 const bundle=file=>execFileSync(executable,['runtime/'+file+'.js','--bundle','--format=esm','--target=es2022','--minify','--keep-names','--external:./generated/agent-runner.bundle.js','--legal-comments=inline'],{maxBuffer:5000000})
 return {engine:bundle('engine'),bridge:bundle('action-bridge')}
}
