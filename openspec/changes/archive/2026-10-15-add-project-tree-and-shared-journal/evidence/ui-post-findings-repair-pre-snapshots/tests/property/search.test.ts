import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { UUID } from "../../packages/domain/src/index.js";
import { createAuthoritativeQueryService } from "../../packages/graph-worker/src/index.js";

function runSearch(blocks: readonly { uuid: string; text: string }[], term: string, limit: number) {
  const service = createAuthoritativeQueryService({ scan: async () => blocks.map(block => ({ uuid: block.uuid as UUID, attributes: { ":block/content": [block.text] } })) });
  return service.query<readonly { uuid: string; score: number }[]>("search.keyword", { term, limit });
}

describe("search rebuild equivalence (phase 09)", () => {
  it("returns a deterministic result set for identical authoritative state", async () => {
    await fc.assert(fc.asyncProperty(
      fc.array(fc.record({ uuid: fc.stringMatching(/^[0-9a-f]{1,8}$/), text: fc.string() }), { maxLength: 15 }),
      fc.string({ maxLength: 20 }),
      fc.nat(10),
      async (blocks, term, limit) => {
        const first = await runSearch(blocks, term, limit);
        const second = await runSearch(blocks, term, limit);
        expect(second).toEqual(first);
      }),
      { numRuns: 25 },
    );
  });

  it("keeps results bounded by the requested limit with deterministic uuid ordering", async () => {
    await fc.assert(fc.asyncProperty(
      fc.array(fc.record({ uuid: fc.stringMatching(/^[0-9a-f]{1,8}$/), text: fc.constant("match") }), { maxLength: 12 }),
      fc.nat(12),
      async (blocks, limit) => {
        const result = await runSearch(blocks, "match", limit);
        expect(result.length).toBeLessThanOrEqual(limit);
        const uuids = result.map(value => value.uuid);
        expect(uuids).toEqual([...uuids].sort());
      }),
      { numRuns: 25 },
    );
  });
});