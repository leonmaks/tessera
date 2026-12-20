import{startEditorHost}from'@tessera-ts/desktop-cli-runtime/editor-host';
import{randomUUID,createHash}from'node:crypto';
import{readFileSync,writeFileSync,appendFileSync,copyFileSync,constants}from'node:fs';
import{resolve,join}from'node:path';
const rawRoot=process.env.PC_CAPTURE_ROOT;if(!rawRoot)throw Error('Missing capture root');
const root=resolve(rawRoot),source=resolve('openspec/changes/fix-table-sort-paint-budget/evidence/menu-create-retained-graph.sqlite'),target=join(root,'graph.sqlite');
const sha=(file:string)=>createHash('sha256').update(readFileSync(file)).digest('hex'),expected='edf69585a9b2e752e3a2f47938bcf9adc582766f27b5ed09178e7c7ea8c51c6b';
if(sha(source)!==expected)throw Error('Historical graph drift');copyFileSync(source,target,constants.COPYFILE_EXCL);if(sha(target)!==expected)throw Error('Copy mismatch');
const begun=Date.now(),deadline=begun+120000,host=await startEditorHost({path:target});
const attempts:Record<string,unknown>[]=[],record=(item:Record<string,unknown>)=>{attempts.push(item);appendFileSync(join(root,'progress.jsonl'),JSON.stringify(item)+'\n');};
let status='NO_REPRO_NO_ACCEPTANCE',failure:unknown,drain:unknown;
try{
 let current=await host.request(null);if(current.snapshot.revision!==57)throw Error('Unexpected seed initialization revision');
 for(let index=0;index<150;index++){
  if(Date.now()>=deadline){status='BOUND_REACHED_NO_ACCEPTANCE';break;}
  const operationId=randomUUID(),title=`PC causal capture ${index.toString().padStart(3,'0')}`,revision=current.snapshot.revision,start=Date.now();
  try{
   const reply=await host.request({operationId,revision,command:{kind:'page.create',title}});
   if(reply.snapshot.revision!==revision+1||!reply.focus||reply.snapshot.pages.filter(p=>p.content===title&&p.uuid===reply.focus).length!==1)throw Error('Semantic creation/revision mismatch');
   record({index,operationId,revision,start,finish:Date.now(),status:'COMPLETED',nextRevision:reply.snapshot.revision,focus:reply.focus});current=reply;
  }catch(error){
   status='ERROR_CAPTURED_NO_ACCEPTANCE';failure={index,operationId,revision,start,finish:Date.now(),status:'ERROR',error:String(error)};record(failure as Record<string,unknown>);
   // Read once to observe eventual state; never retry the mutation.
   try{const readStart=Date.now(),after=await host.request(null);drain={start:readStart,finish:Date.now(),revision:after.snapshot.revision,pages:after.snapshot.pages.filter(p=>p.content===title)};}catch(readError){drain={error:String(readError),at:Date.now()};}
   break;
  }
 }
}catch(error){status='INFRASTRUCTURE_ERROR';failure=String(error);}
finally{
 try{await host.close();}catch(closeError){status='CLEANUP_ERROR';failure={prior:failure,closeError:String(closeError)};}
 if(sha(source)!==expected){status='HISTORICAL_SOURCE_DRIFT';failure='Historical graph changed';}
 writeFileSync(join(root,'result.json'),JSON.stringify({kind:'bounded natural semantic workload, not acceptance',status,begun,finished:Date.now(),maximumOperations:150,workloadDeadlineMs:120000,attempts,failure,drain,sourceSha256:sha(source)},null,2)+'\n',{flag:'wx'});
}
// Exit0 means the capture harness completed, not that every API operation passed.
