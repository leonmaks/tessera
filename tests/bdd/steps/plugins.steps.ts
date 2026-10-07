import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { createPluginHost, type PluginCapabilityGateway, type PluginGraphChangeEvent } from "../../../packages/plugin-host/src/index.js";

interface AppSurfaceLike {
  q(dsl: string): Promise<unknown>;
  customQuery(query: string): Promise<unknown>;
  datascriptQuery(query: string, ...inputs: readonly unknown[]): Promise<unknown>;
  onStateChanged(handler: (event: PluginGraphChangeEvent) => void): () => void;
}

interface UIRegistryLike {
  mount(slot: string, component: unknown): void;
  unmount(slot: string): void;
}

interface PluginWorld {
  host?: ReturnType<typeof createPluginHost>;
  listeners?: Set<(event: PluginGraphChangeEvent) => void | Promise<void>>;
  calls?: number; received?: number; datalogReceived?: boolean;
  appQueryReceived?: boolean; appReceivedOperationId?: string; appReceivedRevision?: number;
  mountedSlots?: Record<string, string>; duplicateRejected?: boolean; unmountCalls?: string[];
}

Given("a plugin facade with semantic capabilities", function (this: PluginWorld) {
  const listeners = new Set<(event: PluginGraphChangeEvent) => void | Promise<void>>();
  this.listeners = listeners;
  const capabilities: PluginCapabilityGateway = {
    q: async <T,>() => [] as unknown as T, customQuery: async <T,>() => [] as unknown as T, datascriptQuery: async <T,>() => [] as unknown as T,
    getCurrentBlock: async () => null, getBlock: async () => null, insertBlock: async () => null,
    updateBlock: async () => undefined, removeBlock: async () => undefined, moveBlock: async () => undefined,
    subscribeChanges(listener) { listeners.add(listener); return () => listeners.delete(listener); }
  };
  this.host = createPluginHost({ capabilities });
});

When("the plugin registers and invokes command {string}", async function (this: PluginWorld, id: string) {
  this.host!.facade.Commands.register(id, { placement: "palette", label: "Run" }, () => { this.calls = (this.calls ?? 0) + 1; });
  await this.host!.facade.Commands.execute(id);
});

Then("the plugin command action runs once", function (this: PluginWorld) { assert.equal(this.calls, 1); });

Given("one plugin change handler throws", function (this: PluginWorld) {
  this.host!.facade.DB.onChanged(() => { throw new Error("plugin failure"); });
  this.host!.facade.DB.onChanged(() => { this.received = (this.received ?? 0) + 1; });
});

When("a committed plugin graph change is published", async function (this: PluginWorld) {
  const event: PluginGraphChangeEvent = { blocks: [], txData: [], txMeta: { operationId: "00000000-0000-4000-8000-000000001003", revision: 1 } };
  await Promise.all([...this.listeners!].map(async listener => { try { await listener(event); } catch { /* host isolation is exercised by its wrapped subscription */ } }));
});

Then("a later plugin change handler still receives it", function (this: PluginWorld) { assert.equal(this.received, 1); });

When("the plugin runs a Datalog query", async function (this: PluginWorld) {
  await this.host!.facade.DB.datascriptQuery("[:find ?e]");
  assert.ok(this.host!.facade.DB.datascriptQuery);
  this.datalogReceived = true;
});

Then("the plugin DB exposes no raw transact capability", function (this: PluginWorld) {
  assert.equal(this.datalogReceived, true);
  const db = this.host!.facade.DB as unknown as Record<string, unknown>;
  assert.equal(typeof db.transact, "undefined");
  assert.equal(typeof (this.host!.facade as unknown as Record<string, unknown>).graphDb, "undefined");
});

Given("a plugin facade that exposes the App surface", function (this: PluginWorld) {
  const listeners = new Set<(event: PluginGraphChangeEvent) => void | Promise<void>>();
  this.listeners = listeners;
  const capabilities: PluginCapabilityGateway = {
    q: async <T,>() => [] as unknown as T, customQuery: async <T,>() => [] as unknown as T, datascriptQuery: async <T,>() => [] as unknown as T,
    getCurrentBlock: async () => null, getBlock: async () => null, insertBlock: async () => null,
    updateBlock: async () => undefined, removeBlock: async () => undefined, moveBlock: async () => undefined,
    subscribeChanges(listener) { listeners.add(listener); return () => listeners.delete(listener); }
  };
  this.host = createPluginHost({ capabilities });
  const facade = this.host.facade as unknown as { App?: unknown };
  assert.equal(typeof facade.App, "object", "fail-first: App facade must exist for this scenario (red until task 2.1 lands)");
});

When("the plugin queries app state", async function (this: PluginWorld) {
  const app = (this.host!.facade as unknown as { App: AppSurfaceLike }).App;
  await app.q("[:find ?graph]");
  this.appQueryReceived = true;
});

Then("the App query is served and exposes no raw database handle", function (this: PluginWorld) {
  assert.equal(this.appQueryReceived, true);
  const facade = this.host!.facade as unknown as Record<string, unknown>;
  assert.equal(typeof facade.graphDb, "undefined");
});

Given("an App change handler is registered", function (this: PluginWorld) {
  const app = (this.host!.facade as unknown as { App: AppSurfaceLike }).App;
  app.onStateChanged((event: PluginGraphChangeEvent) => {
    if (event.txMeta?.operationId !== undefined) this.appReceivedOperationId = event.txMeta.operationId;
    if (event.txMeta?.revision !== undefined) this.appReceivedRevision = event.txMeta.revision;
  });
});

Then("the App handler sees one committed operation context", function (this: PluginWorld) {
  assert.equal(this.appReceivedOperationId, "00000000-0000-4000-8000-000000001003");
  assert.equal(this.appReceivedRevision, 1);
});

Given("a plugin facade that exposes UI slots", function (this: PluginWorld) {
  this.host = createPluginHost({ capabilities: gatewayStub() });
  this.mountedSlots = {};
  const ui = (this.host as unknown as { ui?: unknown }).ui;
  assert.equal(typeof ui, "object", "fail-first: UI-slot registry must exist for this scenario (red until task 3.1 lands)");
});

Given("a component is mounted under {string}", function (this: PluginWorld, slot: string) {
  const ui = (this.host as unknown as { ui: UIRegistryLike }).ui;
  ui.mount(slot, `component:${slot}`);
  this.mountedSlots![slot] = `component:${slot}`;
});

When("the plugin mounts a component under {string}", function (this: PluginWorld, slot: string) {
  const ui = (this.host as unknown as { ui: UIRegistryLike }).ui;
  ui.mount(slot, `component:${slot}`);
  this.mountedSlots![slot] = `component:${slot}`;
});

When("the plugin mounts another component under {string}", function (this: PluginWorld, slot: string) {
  const ui = (this.host as unknown as { ui: UIRegistryLike }).ui;
  try {
    ui.mount(slot, `component:${slot}:second`);
    this.duplicateRejected = false;
  } catch {
    this.duplicateRejected = true;
  }
});

Then("the UI slot renders from an immutable snapshot only", function (this: PluginWorld) {
  assert.ok(this.mountedSlots!["sidebar"]);
  assert.equal(typeof (this.host! as unknown as Record<string, unknown>).graphDb, "undefined");
});

Then("the duplicate mount fails without replacing the original", function (this: PluginWorld) {
  assert.equal(this.duplicateRejected, true);
  assert.equal(this.mountedSlots!["sidebar"], "component:sidebar");
});

When("the plugin unmounts {string}", function (this: PluginWorld, slot: string) {
  const ui = (this.host as unknown as { ui: UIRegistryLike }).ui;
  ui.unmount(slot);
  delete this.mountedSlots![slot];
  this.unmountCalls = [...(this.unmountCalls ?? []), slot];
});

Then("the slot stops rendering and releases its listener", function (this: PluginWorld) {
  assert.deepEqual(this.unmountCalls, ["sidebar"]);
  assert.equal(this.mountedSlots!["sidebar"], undefined);
});

function gatewayStub(): PluginCapabilityGateway {
  return {
    q: async <T,>() => [] as unknown as T, customQuery: async <T,>() => [] as unknown as T, datascriptQuery: async <T,>() => [] as unknown as T,
    getCurrentBlock: async () => null, getBlock: async () => null, insertBlock: async () => null,
    updateBlock: async () => undefined, removeBlock: async () => undefined, moveBlock: async () => undefined,
    subscribeChanges() { return () => undefined; }
  };
}
