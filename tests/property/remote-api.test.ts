import { expect, it, vi } from "vitest";
import fc from "fast-check";
import { createRemoteApi } from "../../packages/remote-api/src/index.js";

// fail-first (Phase 09 task 8.3): every published remote write operation must be fail-closed
// under a malformed payload. The remote-api package does not yet validate per-operation
// payload schemas, so any malformed payload is currently dispatched; this property is red
// until task 8.4 introduces schema validation. Malformed payloads must never reach graph
// authority — that is the security contract this invariant pins.
const writeOperations = fc.constantFrom("block.update", "block.delete", "page.create", "property.set", "task.set", "task.cycle");
const malformedPayload = fc.oneof(fc.constant({}), fc.constant({ bogus: true }), fc.constant(null), fc.constant([1, 2, 3]));

it("rejects every malformed write payload before graph authority dispatch", async () => {
  await fc.assert(
    fc.asyncProperty(writeOperations, malformedPayload, async (operation, payload) => {
      const dispatch = vi.fn(async () => "ok");
      const api = createRemoteApi(dispatch);
      await expect(api.invoke({ operation, payload, scopes: ["graph:write"] })).rejects.toThrow();
      expect(dispatch).not.toHaveBeenCalled();
    }),
    { numRuns: 50 }
  );
});