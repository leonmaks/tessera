import {startEditorHost} from '@tessera-ts/desktop-cli-runtime/editor-host';
import{randomUUID}from'node:crypto';
import{writeFileSync}from'node:fs';
import{resolve,join}from'node:path';
const root=process.env.PC_LAB_ROOT,mode=process.env.PC_LAB_MODE;
if(!root||!mode||!['transport','postcommit','commit'].includes(mode))throw Error('Missing lab scope');
const host=await startEditorHost({path:join(resolve(root),'graph.sqlite')});
try{
 const before=await host.request(null),operationId=randomUUID(),started=Date.now();let rejected=false,error='';
 try{await host.request({operationId,revision:before.snapshot.revision,command:{kind:'page.create',title:`PC laboratory ${mode}`}});}catch(e){rejected=true;error=String(e);}
 const rejectedAt=Date.now();if(!rejected)throw Error('Injected delay did not cause rejection');
 const after=await host.request(null),snapshotAt=Date.now(),pages=after.snapshot.pages.filter(p=>p.content===`PC laboratory ${mode}`);
 if(pages.length!==1||after.snapshot.revision!==before.snapshot.revision+1)throw Error('Semantic operation not exactly once');
 // Transport fault can still own its scheduled response after the snapshot returned.
 if(mode==='transport'){const remaining=started+29000-Date.now();if(remaining>0)await new Promise(done=>setTimeout(done,remaining));}
 // Let the worker's overdue observational heartbeat run before orderly shutdown.
 await new Promise(done=>setTimeout(done,500));
 writeFileSync(join(root,'result.json'),JSON.stringify({mode,operationId,started,rejectedAt,snapshotAt,error,beforeRevision:before.snapshot.revision,afterRevision:after.snapshot.revision,page:pages[0],rejected,kind:'synthetic classifier qualification; no historical cause claim'},null,2)+'\n',{flag:'wx'});
}finally{await host.close();}
