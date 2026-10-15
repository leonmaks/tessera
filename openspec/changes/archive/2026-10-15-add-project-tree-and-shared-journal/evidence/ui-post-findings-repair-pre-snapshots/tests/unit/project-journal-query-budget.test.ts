import { expect, it, beforeAll, afterAll } from 'vitest';
import type { EditorSnapshot } from '@tessera-ts/domain';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { pathFor, project, capture, identity, journal, rows, record, legacy, doc } from '../support/project-journal-runtime.js';

let runtime: ReturnType<typeof createEditorRuntime> | undefined;
let fixture: {p:string;q:string;events:string[];before:EditorSnapshot;graphId:unknown} | undefined;
beforeAll(async()=>{
  runtime=createEditorRuntime(pathFor());
  const p=await project(runtime,'P');const q=await project(runtime,'Q','initiative',p);const events:string[]=[];
  for(let i=0;i<36;i++){await project(runtime,`Tree ${i}`,'project',p);const e=await capture(runtime,'meeting',[p]);events.push(e.uuid);await legacy(runtime,{kind:'block.content.set',uuid:e.body,document:doc(`Row ${i}`)});}
  fixture={p,q,events,before:await runtime.read(),graphId:(await identity(runtime)).graphId};
},60000);
afterAll(async()=>{await runtime?.close();});
it('QB01 concrete PJ40 workload retains full tree, journal and rich snapshot at unchanged query bounds', async()=>{
    expect(fixture).toBeDefined();const {p,q,events,before,graphId}=fixture!;const owner=runtime!;
    const tree=record(await owner.query('workspace.projects.tree',{graphId}));expect(rows(tree.nodes)).toHaveLength(38);expect(rows(tree.nodes).find(n=>n.uuid===q)).toMatchObject({parent:p});expect(tree.snapshot).toEqual(before);
    for(const scope of [{kind:'all'},{kind:'project',uuid:p}]){
      const frame=await journal(owner,scope,{from:'2016-01-01',to:'2036-12-31'});expect(rows(frame.rows)).toHaveLength(36);expect(new Set(rows(frame.rows).map(r=>r.eventUuid))).toEqual(new Set(events));expect(frame.snapshot).toEqual(before);
    }
    expect(await owner.read()).toEqual(before);
});
