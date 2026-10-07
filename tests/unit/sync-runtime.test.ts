import { expect, it } from "vitest"; import { createSyncClient, createSyncServer, normalizedChecksum } from "../../packages/sync-client/src/index.js";
it("rejects stale batches and client pulls before retry",async()=>{const server=createSyncServer(); await server.batch(0,["a"]); const client=createSyncClient(server); await expect(client.push(["b"])).resolves.toMatchObject({t:2}); expect(server.transactions()).toEqual(["a","b"]);});
it("keeps presence out of durable transactions",async()=>{const server=createSyncServer(); server.presence("u","block"); expect(server.transactions()).toEqual([]); expect(server.currentPresence()).toEqual([{userId:"u",editingBlockUuid:"block"}]);});
it("checksums normalized logical content",()=>expect(normalizedChecksum(["b","a"])).toBe(normalizedChecksum(["a","b"])));
// fail-first (Phase 09 task 8.1): the sync runtime must expose snapshot, rebase and
// explicit partial-result reporting. None of these surfaces exist yet, so these tests
// are red until the 8.2 production surfaces land.
it("exposes a server snapshot for checksum reconciliation",()=>{const server=createSyncServer(); expect(typeof (server as unknown as { snapshot?: unknown }).snapshot).toBe("function");});
it("exposes a client rebase helper for stale prefix recovery",()=>{const server=createSyncServer(); const client=createSyncClient(server); expect(typeof (client as unknown as { rebase?: unknown }).rebase).toBe("function");});
it("reports a partial result when only a bounded prefix of a batch applies",async()=>{const server=createSyncServer(); const batch=server.batch as unknown as (tBefore:number,txs:readonly string[])=>Promise<{partial:readonly string[];applied:number}>; await expect(batch(0,["a","b","c"])).resolves.toMatchObject({partial:["a","b"]});});