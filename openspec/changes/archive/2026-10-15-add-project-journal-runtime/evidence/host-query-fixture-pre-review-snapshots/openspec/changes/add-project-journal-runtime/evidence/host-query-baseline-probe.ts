import { startEditorHost } from './host-query-frozen-baseline-host.js';
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { randomUUID } from 'node:crypto';
const path = join(mkdtempSync(join(tmpdir(),'tessera-baseline-host-')),'graph.sqlite');
const owner = await startEditorHost({path}); const remote = await startEditorHost({path});
try { const ready = await owner.request(null); const page = await owner.request({operationId:randomUUID(),revision:ready.snapshot.revision,command:{kind:'page.create',title:'Search host'}});
const block = await owner.request({operationId:randomUUID(),revision:page.snapshot.revision,command:{kind:'block.insert',parent:page.focus,content:'retainedquery'}});
for(const host of [owner,remote]) console.log(JSON.stringify({owned:host.owned,result:await host.request({kind:'query',name:'search.keyword',input:{term:'retainedquery'}}),block:block.focus,revision:(await host.request(null)).snapshot.revision}));
} finally { await remote.close(); await owner.close(); }
