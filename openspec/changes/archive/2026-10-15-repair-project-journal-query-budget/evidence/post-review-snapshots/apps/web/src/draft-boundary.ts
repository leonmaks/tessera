// §3 defect (TESSERA-IMMEDIATE-SAVE-STATE-RESTORE-ZOOM): TipTap serializes every heading node
// with `attrs.level`, which the canonical rich-document schema forbids — the graph encodes
// heading depth through `attrs.style.fontSize` (≥28→H1, ≥24→H2, ≥20→H3, see domain
// depthToLevel). Without this boundary an H1/H2 edit (and a live editor shape observed under
// msedge even without toolbar use) became a permanently rejected draft: autosave rejected it on
// every retry and `command()` waits for the flush, so the whole action queue dead-locked.
// Normalizing at the draft/commit boundary keeps the editing surface honest while the graph
// validation itself stays exactly as strict as before.
export const headingFontSize = (level: number): number => (level <= 1 ? 28 : level === 2 ? 24 : 20);

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);

function normalizeNode(node: unknown): unknown {
  if (!isObject(node)) return node;
  let next: Json | undefined;
  if (node.type === 'heading' && isObject(node.attrs) && 'level' in node.attrs) {
    const { level, ...restAttrs } = node.attrs;
    const style = isObject(restAttrs.style) ? restAttrs.style : undefined;
    const fontSize = style && typeof style.fontSize === 'number' ? style.fontSize : headingFontSize(typeof level === 'number' ? level : 3);
    next = { ...node, attrs: { ...restAttrs, style: { ...(style ?? {}), fontSize } } };
  }
  const container = (next ?? node).content;
  if (Array.isArray(container)) {
    const children = container.map(normalizeNode);
    if (children.some((child, index) => child !== (container as unknown[])[index])) {
      next = next ?? { ...node };
      next.content = children;
    }
  }
  return next ?? node;
}

/** Rewrite editor-native shapes into the canonical document vocabulary. Unknown or invalid
 * input is returned untouched so schema validation at the save boundary still rejects it. */
export function canonicalizeEditorDocument(value: unknown): unknown {
  if (!isObject(value) || !Array.isArray(value.content)) return value;
  return normalizeNode(value);
}
