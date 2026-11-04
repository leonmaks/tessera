import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
const root=process.cwd(),dir='tests/fixtures/parity/rich-editor-section',checkout=resolve('.reference/logseq');
const sourceFiles=[`${dir}/native_oracle.cljs`,`${dir}/shadow-merge.edn`,`${dir}/compile-native.ps1`,'upstream/baseline.json','.reference/logseq/src/main/frontend/worker/undo_redo.cljs','.reference/logseq/src/main/frontend/worker/sync/apply_txs.cljs'];
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const signature=createHash('sha256').update(JSON.stringify(sourceFiles.map(p=>[p,hash(p)]))).digest('hex');
const executable=resolve(checkout,'static/section-native-oracle.cjs'),manifest=resolve('.reference/section-native-oracle/build-manifest.json');
let cached;try{cached=JSON.parse(readFileSync(manifest,'utf8'));}catch{/* compile below */}
if(!existsSync(executable)||cached?.signature!==signature||cached?.outputSHA256!==hash(executable)){
 if(process.platform!=='win32')throw new Error('Native fixture compiler requires the provisioned Windows ClojureTools runtime on this host');
 const output=execFileSync('pwsh',['-NoProfile','-File',resolve(dir,'compile-native.ps1')],{cwd:root,encoding:'utf8',timeout:240000,windowsHide:true,maxBuffer:8*1024*1024});process.stderr.write(output);
 mkdirSync(dirname(manifest),{recursive:true});writeFileSync(manifest,JSON.stringify({signature,outputSHA256:hash(executable),sourceFiles},null,2));
}
const fixture=readFileSync(resolve(dir,'fixture.json'));
const output=execFileSync(process.execPath,[executable,fixture.toString('base64')],{cwd:checkout,encoding:'utf8',timeout:60000,windowsHide:true,maxBuffer:8*1024*1024});
const observables=JSON.parse(output.trim().split(/\r?\n/).at(-1));
process.stdout.write(JSON.stringify({provenance:{engine:'pinned-shadow-native-worker',commit:JSON.parse(readFileSync('upstream/baseline.json','utf8')).commit,adapterSHA256:hash(`${dir}/native_oracle.cljs`),compiledSHA256:hash(executable)},observables})+'\n');
