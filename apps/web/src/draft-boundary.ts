import {editorDocumentToCanonical} from '@tessera-ts/domain';
// Shared edit and paste canonical boundary; worker validation stays strict.
// Legacy utility keeps its established three-band API; the codec adapter handles H1-H6.
export const headingFontSize = (level: number): number => level<=1?28:level===2?24:20;
export function canonicalizeEditorDocument(value: unknown): unknown {
  if(!value||typeof value!=='object'||Array.isArray(value)||!Array.isArray(Reflect.get(value,'content')))return value;
  const canonical=editorDocumentToCanonical(value);
  return JSON.stringify(canonical)===JSON.stringify(value)?value:canonical;
}
