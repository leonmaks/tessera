import assert from "node:assert/strict";import {Given,When,Then,After}from "@cucumber/cucumber";import {createRemoteApi,createRemoteApiServer}from "../../../packages/remote-api/src/index.js";
import type { AddressInfo } from "node:net";
interface ObservedMeta { readonly kind?: string; readonly operation?: string; readonly secret?: unknown }
interface W{api?:ReturnType<typeof createRemoteApi>;called?:boolean;error?:unknown;authzDenied?:boolean;observed?:ObservedMeta;base?:string;status?:number;body?:unknown;graphOp?:boolean;close?:()=>Promise<void>;}
After({ tags: "@remote-api" }, async function (this: W) { await this.close?.(); });
Given("a remote semantic API",function(this:W){this.api=createRemoteApi(async()=>{this.called=true;});});
Given("a remote semantic API with a size limit of {int} bytes",function(this:W,n:number){this.api=createRemoteApi(async()=>{this.called=true;},n);});
Given("a remote semantic API with an authorization hook",function(this:W){this.api=createRemoteApi(async()=>{this.called=true;},{authz:async()=>{this.authzDenied=true;return false;}});});
Given("a remote semantic API requiring end-to-end encryption",function(this:W){this.api=createRemoteApi(async()=>{this.called=true;},{requireE2EE:true,verifiedKeys:new Set()});});
Given("a remote semantic API with an observability hook",function(this:W){this.api=createRemoteApi(async()=>{this.called=true;},{observe:(meta:ObservedMeta)=>{this.observed=meta;}});});
Given("a remote semantic API over HTTP",async function(this:W){await openHttp(this,{});});
Given("a remote semantic API over HTTP with a size limit",async function(this:W){await openHttp(this,{maxBytes:8});});
When("a caller submits a raw mutation",async function(this:W){try{await this.api!.invoke({operation:"raw.datom",payload:{},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller submits a payload larger than the limit",async function(this:W){try{await this.api!.invoke({operation:"block.update",payload:{content:"this payload string is far longer than eight bytes"},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller lacking permission submits a write operation",async function(this:W){try{await this.api!.invoke({operation:"block.update",payload:{uuid:"u",content:"c"},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller submits an operation without a verified encryption key",async function(this:W){try{await this.api!.invoke({operation:"block.update",payload:{uuid:"u",content:"c"},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller submits a write operation with a malformed payload",async function(this:W){try{await this.api!.invoke({operation:"block.update",payload:{bogus:true},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller submits a valid operation",async function(this:W){await this.api!.invoke({operation:"block.update",payload:{uuid:"u",content:"c"},scopes:["graph:write"]});});
When("a caller submits a valid semantic operation over HTTP",async function(this:W){await httpGraph(this,{operation:"block.update",payload:{uuid:"u",content:"c"},scopes:["graph:write"]});});
When("a caller submits a raw mutation over HTTP",async function(this:W){await httpGraph(this,{operation:"raw.datom",payload:{},scopes:["graph:write"]});});
When("a caller submits an oversized payload over HTTP",async function(this:W){await httpGraph(this,{operation:"block.update",payload:{content:"this payload string is far longer than eight bytes"},scopes:["graph:write"]});});
When("a caller requests the OpenAPI document",async function(this:W){const res=await fetch(`${this.base}/api/v1/openapi.json`,{method:"GET"});this.status=res.status;this.body=await res.json();});
Then("the remote API rejects it before dispatch",function(this:W){assert.ok(this.error,"expected the remote API to reject the request");assert.equal(this.called,undefined,"dispatch must not be reached");});
Then("the authorization hook denies the request before dispatch",function(this:W){assert.equal(this.authzDenied,true,"authorization hook must be consulted before dispatch");assert.equal(this.called,undefined);});
Then("the remote API records bounded metadata without secret values",function(this:W){assert.ok(this.observed,"observability hook must be invoked on a request");assert.equal(this.observed!.secret,undefined,"metadata must not include secret values");});
Then("the HTTP transport returns 200 and delegates the operation",function(this:W){assert.equal(this.status,200);assert.equal(this.graphOp,true,"dispatch must be reached via the semantic gate");});
Then("the HTTP transport rejects it with a fail-closed status before dispatch",function(this:W){assert.ok(this.status===400||this.status===413,`expected a fail-closed status, got ${this.status}`);assert.equal(this.graphOp,undefined,"dispatch must not be reached");});
Then("the HTTP transport serves a contract that describes the versioned route and no raw datom write path",function(this:W){assert.equal(this.status,200);const doc=this.body as {paths?:Record<string,unknown>};assert.ok(doc?.paths?.["/api/v1/graph"],"contract must describe /api/v1/graph");assert.ok(!JSON.stringify(doc).toLowerCase().includes("raw.datom"),"contract must not include a raw datom write path");});

async function openHttp(w: W, opts: { maxBytes?: number }): Promise<void> {
  const { server } = createRemoteApiServer(async () => { w.graphOp = true; }, opts.maxBytes !== undefined ? { maxBytes: opts.maxBytes } : undefined);
  await new Promise<void>((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const address = server.address() as AddressInfo;
  w.base = `http://127.0.0.1:${address.port}`;
  w.close = () => new Promise<void>((resolve) => server.close(() => resolve()));
}
async function httpGraph(w: W, body: unknown): Promise<void> {
  const res = await fetch(`${w.base}/api/v1/graph`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  w.status = res.status;
  w.body = await res.json().catch(() => undefined);
}