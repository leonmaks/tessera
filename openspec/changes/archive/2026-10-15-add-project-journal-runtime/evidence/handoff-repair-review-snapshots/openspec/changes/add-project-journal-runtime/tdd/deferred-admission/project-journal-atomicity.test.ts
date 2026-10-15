import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';

// Admission uses the existing, validated semantic boundary. A rejected command is
// an observable missing capability, rather than a missing module or runner.
it('PJ18 creates one event and its owned blocks in a single acknowledged revision', async () => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const before = await runtime.read();
    const event = randomUUID();
    const notes = randomUUID();
    const body = randomUUID();
    const reply = await runtime.execute({
      operationId: randomUUID(), revision: before.revision,
      command: { kind: 'event.capture.create', event, eventKind: 'note',
        recordingDate: '2031-03-19', fields: { notes, body }, projects: [] },
    });
    expect(reply.snapshot.revision).toBe(before.revision + 1);
    expect(reply.snapshot.pages).toEqual(expect.arrayContaining([expect.objectContaining({ uuid: event })]));
    expect(reply.snapshot.blocks).toEqual(expect.arrayContaining([
      expect.objectContaining({ uuid: notes, page: event, parent: event }),
      expect.objectContaining({ uuid: body, page: event, parent: notes }),
    ]));
  } finally { await runtime.close(); }
});
