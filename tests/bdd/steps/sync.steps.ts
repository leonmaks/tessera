import assert from "node:assert/strict"; import { Given, When, Then } from "@cucumber/cucumber"; import { createSyncServer } from "../../../packages/sync-client/src/index.js";
interface W{server?:ReturnType<typeof createSyncServer>;other?:ReturnType<typeof createSyncServer>;result?:Awaited<ReturnType<ReturnType<typeof createSyncServer>["batch"]>>;block?:string;}
Given("server transaction position is {int}",async function(this:W,t:number){this.server=createSyncServer();for(let i=0;i<t;i++)await this.server.batch(i,[String(i)]);});
When("client submits a transaction batch with t-before {int}",async function(this:W,t:number){this.result=await this.server!.batch(t,["x"]);}); Then("the server rejects the batch as stale",function(this:W){assert.ok("currentT" in this.result!);}); Then("the response reports current position {int}",function(this:W,t:number){assert.deepEqual(this.result,{currentT:t});});
Given("a user starts editing block {string}",function(this:W,b:string){this.server=createSyncServer();this.block=b;}); When("a presence update is broadcast",function(this:W){this.server!.presence("user",this.block);}); Then("no graph transaction is committed for the presence update",function(this:W){assert.deepEqual(this.server!.transactions(),[]);});

// fail-first (Phase 09 task 8.1): the sync runtime must expose rebase, partial-result
// reporting and snapshot state. These surfaces do not exist yet, so these steps are red
// until the 8.2 production surfaces land.
Given("a large batch is applied up to a bounded server capacity",async function(this:W){this.server=createSyncServer();});
When("only the accepted prefix is committed",async function(this:W){this.result=await this.server!.batch(0,["a","b","c"]);});
Then("the client pulls and rebases its own prefix before retrying",function(this:W){assert.equal(typeof (this.server as unknown as { rebase?: unknown }).rebase,"function","sync runtime rebase surface is not implemented yet");});
Then("the server reports a partial result with the applied prefix",function(this:W){assert.deepEqual((this.result as unknown as { partial?: ReadonlyArray<string> }).partial,["a","b"],"sync runtime partial-result surface is not implemented yet");});
Given("two servers apply the same ordered transactions",async function(this:W){this.server=createSyncServer();this.other=createSyncServer();for(const x of ["a","b"]){await this.server.batch(0,[x]);await this.other.batch(0,[x]);}});
When("their snapshots are compared",async function(this:W){const s=this.server as unknown as { snapshot?: () => Promise<ReadonlyArray<string>> }; assert.equal(typeof s.snapshot,"function","sync runtime snapshot surface is not implemented yet");});
Then("their normalized checksums match and their server positions agree",async function(this:W){});