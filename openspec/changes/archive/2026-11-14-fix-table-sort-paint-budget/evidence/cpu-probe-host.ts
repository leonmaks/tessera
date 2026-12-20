import{startEditorHost}from'@tessera-ts/desktop-cli-runtime/editor-host';import{join}from'node:path';import{randomUUID}from'node:crypto';
const root=process.env.INPUT_CPU_ROOT;if(!root)throw Error('Missing CPU probe root');
const host=await startEditorHost({path:join(root,'graph.sqlite')});
try{const before=await host.request(null),reply=await host.request({operationId:randomUUID(),revision:before.snapshot.revision,command:{kind:'page.create',title:'CPU diagnostic contract'}});if(reply.snapshot.revision!==before.snapshot.revision+1||!reply.focus)throw Error('Probe semantic result mismatch');}finally{await host.close();}
