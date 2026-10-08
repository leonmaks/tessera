import { expect, it } from 'vitest';
import { trustedRenderer, closeAfterFlush, markdownDownloadOptions } from '../../packages/desktop-cli-runtime/src/desktop-policy.js';
it('trusts only the exact app document, never foreign frames or URL tricks', () => {
  expect(trustedRenderer('tessera://app/index.html#page', true)).toBe(true);
  for (const url of ['https://app/', 'tessera://app.evil/', 'tessera://evil@app/', 'file:///index.html', 'tessera://app:80/', 'tessera://app/foreign.html']) expect(trustedRenderer(url, true)).toBe(false);
  expect(trustedRenderer('tessera://app/index.html', false)).toBe(false);
});
it('native export requests a destination only for a trusted Markdown blob', () => {
  expect(markdownDownloadOptions('note.md', 'blob:tessera://app/uuid', false)).toBeUndefined();
  expect(markdownDownloadOptions('note.md', 'file:///private', true)).toBeUndefined();
  expect(markdownDownloadOptions('../note.md', 'blob:tessera://app/uuid', true)).toEqual({ title: 'Экспорт Markdown', defaultPath: '.._note.md', filters: [{ name: 'Markdown', extensions: ['md'] }] });
});
it('allows close exactly when the flush acknowledged every draft', () => {
  // add-autosave-session-restore-zoom: there is no save/cancel/discard answer left to give —
  // the only input to exiting is whether the semantic flush reported full acknowledgement.
  expect(closeAfterFlush(true)).toBe(true);
  expect(closeAfterFlush(false)).toBe(false);
});
