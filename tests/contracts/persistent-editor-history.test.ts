import {it, expect} from 'vitest';
import {randomUUID} from 'node:crypto';
import {createRichTable, plainTextToDocument} from '@tessera-ts/domain';
import {createGraphDatabase} from '../../packages/graph-db/src/index.js';
import {createEditorRuntime} from '../../packages/graph-worker/src/editor-runtime.js';
import {id, injectedOwner, legacy, pathFor} from '../support/project-journal-runtime.js';

it('restores both stacks in order and keeps the original empty table and operation boundaries', async () => {
  const path = pathFor();
  let runtime = createEditorRuntime(path);
  const reopen = async () => {
    await runtime.close();
    runtime = createEditorRuntime(path);
    return runtime.read();
  };
  try {
    const page = (await legacy(runtime, {kind:'page.create', title:'Persistent history'})).focus!;
    const original = {type:'doc', schema:1, content:[createRichTable({rows:1, columns:1, headers:'none'})]};
    const block = (await legacy(runtime, {kind:'block.insert', parent:page, content:'', document:original})).focus!;
    await legacy(runtime, {kind:'block.content.settle', uuid:block, document:plainTextToDocument('')});
    const undone = (await legacy(runtime, {kind:'history.undo'})).snapshot;
    expect(undone.blocks.find(entry => entry.uuid === block)?.document).toEqual(original);
    expect(await reopen()).toEqual(undone);

    const redo = (await legacy(runtime, {kind:'history.redo'})).snapshot;
    expect(redo.revision).toBe(undone.revision + 1);
    expect(redo.blocks.some(entry => entry.uuid === block)).toBe(false);
    expect(await reopen()).toEqual(redo);

    const restored = (await legacy(runtime, {kind:'history.undo'})).snapshot;
    const entity = restored.blocks.find(entry => entry.uuid === block)!;
    const before = undone.blocks.find(entry => entry.uuid === block)!;
    expect(entity).toMatchObject({uuid:block, parent:before.parent, page, order:before.order, document:original});
    expect(restored.revision).toBe(redo.revision + 1);
    await legacy(runtime, {kind:'page.rename', uuid:page, title:'Changed after undo'});
    const newBranch = await runtime.read();
    expect(newBranch.canRedo).toBe(false);
    expect(await reopen()).toEqual(newBranch);
  } finally { await runtime.close(); }
});

it('keeps restored history and graph unchanged when an owned fact conflicts', async () => {
  const path = pathFor();
  let runtime = createEditorRuntime(path);
  try {
    const page = (await legacy(runtime, {kind:'page.create', title:'Original'})).focus!;
    await legacy(runtime, {kind:'page.rename', uuid:page, title:'User title'});
    await runtime.close();
    const db = createGraphDatabase({path, clock:{now:Date.now}, uuid:{next:randomUUID}});
    try {
      await db.transact({operationId:id(), source:'system', assertions:[
        {kind:'fact.replace', entity:page, attribute:':outliner/content', value:'Foreign title'},
      ]});
    } finally { await db.close(); }
    runtime = createEditorRuntime(path);
    const before = await runtime.read();
    expect(before.canUndo).toBe(true);
    await expect(legacy(runtime, {kind:'history.undo'})).rejects.toThrow('HISTORY_CONFLICT');
    expect(await runtime.read()).toEqual(before);
    await runtime.close();
    runtime = createEditorRuntime(path);
    expect(await runtime.read()).toEqual(before);
  } finally { await runtime.close(); }
});

it('does not consume another history entry when a persisted operation ID is replayed after reopen', async () => {
  const path = pathFor();
  let runtime = createEditorRuntime(path);
  try {
    const page = (await legacy(runtime, {kind:'page.create', title:'A'})).focus!;
    await legacy(runtime, {kind:'page.rename', uuid:page, title:'B'});
    const undoId = id();
    const undo = {kind:'history.undo'};
    const first = await runtime.execute({operationId:undoId, revision:(await runtime.read()).revision, command:undo});
    expect(first.snapshot.pages.find(entry => entry.uuid === page)?.content).toBe('A');
    await legacy(runtime, {kind:'history.redo'});
    const before = await runtime.read();
    await runtime.close();
    runtime = createEditorRuntime(path);
    await runtime.execute({operationId:undoId, revision:before.revision, command:undo});
    expect(await runtime.read()).toEqual(before);

    const accepted = (await legacy(runtime, undo)).snapshot;
    expect(accepted.pages.find(entry => entry.uuid === page)?.content).toBe('A');
    expect(accepted.revision).toBe(before.revision + 1);
  } finally { await runtime.close(); }
});

it('starts history at the first new edit of a legacy graph and survives a rejected inverse write', async () => {
  const path = pathFor();
  const options = {path, clock:{now:Date.now}, uuid:{next:randomUUID}};
  const legacyDb = createGraphDatabase(options);
  const page = id();
  try {
    await legacyDb.transact({operationId:id(), source:'editor', assertions:[
      {kind:'entity.create', uuid:page},
      {kind:'fact.set', entity:page, attribute:':outliner/kind', value:'page'},
      {kind:'fact.set', entity:page, attribute:':outliner/content', value:'Legacy'},
    ]});
  } finally { await legacyDb.close(); }

  const db = createGraphDatabase(options);
  let reject = false;
  let runtime = injectedOwner(new Proxy(db, {get(target, key) {
    if (key === 'transact' && reject) return async () => { throw new Error('injected write failure'); };
    const value: unknown = Reflect.get(target, key);
    return typeof value === 'function' ? value.bind(target) : value;
  }}));
  try {
    expect(await runtime.read()).toMatchObject({canUndo:false, canRedo:false});
    const accepted = (await legacy(runtime, {kind:'page.rename', uuid:page, title:'Current'})).snapshot;
    reject = true;
    await expect(legacy(runtime, {kind:'history.undo'})).rejects.toThrow('injected write failure');
    expect(await runtime.read()).toEqual(accepted);
    await runtime.close();
    runtime = createEditorRuntime(path);
    expect(await runtime.read()).toEqual(accepted);
    const reverted = (await legacy(runtime, {kind:'history.undo'})).snapshot;
    expect(reverted).toMatchObject({canUndo:false, canRedo:true, revision:accepted.revision + 1});
    expect(reverted.pages.find(entry => entry.uuid === page)?.content).toBe('Legacy');
  } finally { await runtime.close(); }
});

it('rejects a persisted creation with missing ownership before an inverse can run', async () => {
  const path = pathFor();
  const db = createGraphDatabase({path, clock:{now:Date.now}, uuid:{next:randomUUID}});
  const uuid = id(), attribute = ':outliner/kind';
  try {
    await db.transact({
      operationId:id(), source:'editor',
      assertions:[{kind:'entity.create', uuid}, {kind:'fact.set', entity:uuid, attribute, value:'page'}],
      metadata:{'tessera.outlinerHistory':{
        version:1, kind:'push', created:[], retained:[],
        patches:[{key:JSON.stringify([uuid,attribute]), before:{uuid,attribute,values:[]}, after:{uuid,attribute,values:['page']}}],
      }},
    });
  } finally { await db.close(); }
  const reopened = createEditorRuntime(path);
  try {
    await expect(reopened.read()).rejects.toThrow('Invalid editor history creation');
  } finally { await reopened.close(); }
});
