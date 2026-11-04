import '../../../../scripts/windows-user-info-shim.cjs';
import {createServer} from 'vite';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
export default async function setup(){
 process.env.TESSERA_GRAPH_PATH=`.tmp/shortcuts-baseline-${Date.now()}.sqlite`;
 const source=resolve('apps/web/src/main.tsx').replaceAll('\\','/'),style=resolve('apps/web/src/style.css').replaceAll('\\','/');
 const server=await createServer({root:resolve('apps/web'),configFile:resolve('vite.config.ts'),plugins:[{name:'immutable-shortcuts-baseline',enforce:'pre',load(id){const path=id.split('?')[0]?.replaceAll('\\','/');if(path===source||path===style)return readFileSync(resolve('openspec/changes/add-keyboard-shortcuts-dialog/evidence/baseline',path===source?'apps/web/src/main.tsx':'apps/web/src/style.css'),'utf8');}}],server:{host:'127.0.0.1',port:4180,strictPort:true}});
 await server.listen();return async()=>{await server.close();};
}
