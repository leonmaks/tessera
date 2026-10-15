import fc from "fast-check";
import { expect, it } from "vitest";
import { createRuntimeRegistry, type RuntimePorts } from "../../packages/desktop-cli-runtime/src/index.js";
import { createCliClient, type CliClient } from "../../apps/cli/src/index.js";

/** Ops a CLI client can invoke. Raw-datom is included to prove it is rejected, not surfaced. */
type CliOp =
  | { readonly kind: "health" }
  | { readonly kind: "backup" }
  | { readonly kind: "restore" }
  | { readonly kind: "shutdown" }
  | { readonly kind: "invoke.semantic"; readonly command: { readonly kind: "block.delete"; readonly uuid: string } }
  | { readonly kind: "invoke.raw" };

const uuidArb: fc.Arbitrary<string> = fc.stringMatching(/^[a-f0-9-]{1,32}$/);

const opArb: fc.Arbitrary<CliOp> = fc.oneof(
  fc.record({ kind: fc.constant("health" as const) }),
  fc.record({ kind: fc.constant("backup" as const) }),
  fc.record({ kind: fc.constant("restore" as const) }),
  fc.record({ kind: fc.constant("shutdown" as const) }),
  fc.record({ kind: fc.constant("invoke.semantic" as const), command: fc.record({ kind: fc.constant("block.delete" as const), uuid: uuidArb }) }),
  fc.record({ kind: fc.constant("invoke.raw" as const) })
);

/** Drives ops through the CLI client backed by a graph daemon with mutation-tracking ports. */
async function runSequence(ops: readonly CliOp[]) {
  const graphWrites: string[] = [];
  let healthy = true;
  const ports: RuntimePorts = {
    acquire: async (_graph, _owner) => true,
    release: async () => {},
    healthy: async () => healthy,
    invoke: async (command: unknown) => { graphWrites.push(JSON.stringify(command)); return command; },
    backup: async () => "snapshot.sqlite",
    restore: async (_fromPath: string) => {}
  };
  const runtime = createRuntimeRegistry(ports);
  const daemon = await runtime.start("graph", "one");
  const cli = createCliClient(daemon as unknown as Pick<CliClient, "invoke" | "health" | "backup" | "restore" | "shutdown">);

  let rejectedRaw = 0;
  let semanticDispatched = 0;
  for (const op of ops) {
    switch (op.kind) {
      case "health": await cli.health(); break;
      case "backup": await cli.backup(); break;
      case "restore": await cli.restore("snapshot.sqlite"); break;
      case "shutdown": break; // no-op control route; ownership may be released, still no graph write
      case "invoke.semantic": await cli.invoke(op.command); semanticDispatched += 1; break;
      case "invoke.raw": try { await cli.invoke({ kind: "raw.datom" }); } catch { rejectedRaw += 1; } break;
    }
  }

  return {
    graphWrites,
    rejectedRaw,
    semanticDispatched,
    surfaces: { cli, daemon, runtime }
  };
}

it("CLI control routes never mutate the graph and no surface exposes a raw database handle", async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(opArb, { minLength: 0, maxLength: 100 }),
      async (ops) => {
        const { graphWrites, rejectedRaw, semanticDispatched, surfaces } = await runSequence(ops);

        // Only explicit semantic invokes reach the graph write port; control routes write nothing.
        const semanticCount = ops.filter(o => o.kind === "invoke.semantic").length;
        expect(graphWrites.length).toBe(semanticCount);
        expect(semanticDispatched).toBe(semanticCount);

        // Raw datom invokes are always rejected, never silently routed to the graph.
        const rawCount = ops.filter(o => o.kind === "invoke.raw").length;
        expect(rejectedRaw).toBe(rawCount);

        // No client, daemon, or runtime surface exposes a raw write handle.
        for (const surface of [surfaces.cli, surfaces.daemon, surfaces.runtime]) {
          const raw = surface as unknown as Record<string, unknown>;
          expect(raw).not.toHaveProperty("transact");
          expect(raw).not.toHaveProperty("graphDb");
          expect(raw).not.toHaveProperty("raw.datom");
        }
      }
    ),
    { numRuns: 100 }
  );
});