import { openBrowserEditorRuntime } from '@tessera-ts/graph-worker/browser-editor-runtime';
import { z } from 'zod';

const schema = z.strictObject({ id: z.string(), graphName: z.string(), command: z.unknown().optional(),
  query: z.strictObject({ name: z.string().min(1), input: z.unknown() }).optional(), close: z.literal(true).optional()
}).refine(value => [value.command !== undefined, value.query !== undefined, value.close !== undefined].filter(Boolean).length <= 1, 'AMBIGUOUS_BROWSER_REQUEST');
const pageCreate = z.strictObject({ kind: z.literal('page.create'), title: z.string() });
self.addEventListener('message', event => {
  void (async () => {
    const request = schema.parse(event.data); const runtime = await openBrowserEditorRuntime({ graphName: request.graphName });
    if (request.close) { await runtime.close(); self.postMessage({ id: request.id, ok: true }); return; }
    if (request.query) { self.postMessage({ id: request.id, ok: true, result: await runtime.query(request.query.name, request.query.input) }); return; }
    if (request.command !== undefined) {
      const flat = pageCreate.safeParse(request.command);
      if (flat.success) { self.postMessage({ id: request.id, ok: true, ...await runtime.createPage(flat.data.title), rawHandleExposed: false }); return; }
      self.postMessage({ id: request.id, ok: true, result: await runtime.execute(request.command) }); return;
    }
    self.postMessage({ id: request.id, ok: true, backend: runtime.backend, filename: runtime.filename, rawHandleExposed: false });
  })().catch(error => self.postMessage({ id: typeof event.data?.id === 'string' ? event.data.id : 'invalid', ok: false, error: error instanceof Error ? error.message : String(error) }));
});
