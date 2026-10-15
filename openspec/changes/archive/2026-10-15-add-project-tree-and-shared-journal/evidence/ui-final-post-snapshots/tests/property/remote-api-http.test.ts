import { expect, it, vi } from "vitest";
import fc from "fast-check";
import type { AddressInfo } from "node:net";
import { createRemoteApiServer } from "../../packages/remote-api/src/index.js";

// fail-first (Phase 13 task 3.2): the versioned HTTP transport must fail closed in security:
// for every malformed/raw/oversized semantic request, dispatch is never reached and the HTTP
// response is never 200. This pins the boundary before production code lands.
const operation = fc.constantFrom("raw.datom", "block.update", "block.delete", "page.create", "property.set", "task.complete", "unknown.op");
const payload = fc.oneof(fc.constant({}), fc.constant({ bogus: true }), fc.constant(null), fc.constant([1, 2, 3]), fc.constant({ uuid: "u", content: "x" }));
const scopes = fc.constantFrom(["graph:write"], ["graph:read"], []);
const oversized = fc.constant("this payload string is far longer than eight bytes");

it("never reaches graph authority and never returns 200 for a malformed/raw/oversized request", async () => {
  await fc.assert(
    fc.asyncProperty(operation, payload, scopes, oversized, async (op, bodyPayload, scopeSet, long) => {
      const dispatch = vi.fn(async () => "ok");
      const { server } = createRemoteApiServer(dispatch, { maxBytes: 8 });
      await new Promise<void>((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
      const { port } = server.address() as AddressInfo;
      const target = op === "block.update" && long.length > 8 && typeof bodyPayload === "object" && bodyPayload !== null;
      const body = target
        ? { operation: "block.update", payload: { content: long }, scopes: scopeSet }
        : { operation: op, payload: bodyPayload, scopes: scopeSet };
      const res = await fetch(`http://127.0.0.1:${port}/api/v1/graph`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      await new Promise<void>((resolve) => server.close(() => resolve()));
      expect(res.status).not.toBe(200);
      expect(dispatch).not.toHaveBeenCalled();
    }),
    { numRuns: 50 }
  );
});