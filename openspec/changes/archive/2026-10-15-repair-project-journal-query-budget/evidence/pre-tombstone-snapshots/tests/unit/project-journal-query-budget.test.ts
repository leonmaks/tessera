import { expect, it } from 'vitest';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { pathFor, project, capture, identity, journal, rows, record, legacy, doc } from '../support/project-journal-runtime.js';

it('QB01 concrete PJ40 workload retains full tree, journal and rich snapshot at unchanged query bounds', async()=>{
  const runtime=createEditorRuntime(pathFor());
  try {
    const p=await project(runtime,'P');const q=await project(runtime,'Q','initiative',p);const events=[];
    for(let i=0;i<36;i++){await project(runtime,`Tree ${i}`,'project',p);const e=await capture(runtime,'meeting',[p]);events.push(e);await legacy(runtime,{kind:'block.content.set',uuid:e.body,document:doc(`Row ${i}`)});}
    const before=await runtime.read();const graphId=(await identity(runtime)).graphId;
    const tree=record(await runtime.query('workspace.projects.tree',{graphId}));expect(rows(tree.nodes)).toHaveLength(38);expect(rows(tree.nodes).find(n=>n.uuid===q)).toMatchObject({parent:p});expect(tree.snapshot).toEqual(before);
    for(const scope of [{kind:'all'},{kind:'project',uuid:p}]){
      const frame=await journal(runtime,scope,{from:'2016-01-01',to:'2036-12-31'});expect(rows(frame.rows)).toHaveLength(36);expect(new Set(rows(frame.rows).map(r=>r.eventUuid))).toEqual(new Set(events.map(e=>e.uuid)));expect(frame.snapshot).toEqual(before);
    }
    expect(await runtime.read()).toEqual(before);
  }finally{await runtime.close();}
});
