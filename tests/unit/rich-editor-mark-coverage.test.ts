import { expect, it } from "vitest";
import { markSchema } from "@tessera-ts/domain";

// Red baseline for TESSERA-RICH-SAVE-BOUNDARY (design D1): the editor must not be able to
// produce any inline mark the canonical rich-document schema rejects. The allowed set is
// derived from the domain's markSchema at runtime — never duplicated as a literal here — so
// widening or narrowing the schema moves this guard automatically.
//
// The check consumes the SAME extension array the mounted editor uses: rich-block-editor.tsx
// builds its TipTap configuration through the `richBlockExtensions` factory exported by
// @tessera-ts/editor-ui. Bundled children (StarterKit.configure({ … })) are flattened the way
// TipTap itself resolves them — via the instance `config.addExtensions()` hook — so disabling a
// sub-extension (`code: false`) is observed exactly as the running editor observes it.

interface ExtensionLike {
  readonly name: string;
  readonly type?: string;
  readonly config?: { readonly addExtensions?: () => readonly unknown[] };
}

function* flatten(extensions: readonly unknown[]): Generator<{ readonly name: string; readonly type: string | undefined }> {
  for (const value of extensions) {
    const ext = value as ExtensionLike;
    yield { name: ext.name, type: ext.type };
    const add = ext.config?.addExtensions;
    if (typeof add === "function") yield* flatten(add.call(ext));
  }
}

it("exposes the block editor extension configuration as a single factory", async () => {
  const module = await import("../../packages/editor-ui/src/index.js");
  const factory = (module as unknown as Record<string, unknown>).richBlockExtensions;
  expect(typeof factory).toBe("function");
});

it("every mark the block editor configuration can produce is representable in the canonical schema", async () => {
  const module = await import("../../packages/editor-ui/src/index.js");
  const factory = (module as unknown as Record<string, unknown>).richBlockExtensions;
  expect(typeof factory).toBe("function");
  const configured = (factory as () => readonly unknown[])();
  const producible = [...flatten(configured)].filter(ext => ext.type === "mark").map(ext => ext.name);
  // A configuration that registers no marks at all would vacuously satisfy the contract below;
  // the shipped editor is known to carry at least bold/italic/strike, so pin non-emptiness.
  expect(producible.length).toBeGreaterThan(0);
  const unrepresented = producible.filter(name => !markSchema.safeParse(name === 'link' ? { type: name, attrs: { href: 'https://example.test/' } } : { type: name }).success);
  expect(unrepresented).toEqual([]);
});
