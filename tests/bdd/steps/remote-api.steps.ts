import assert from "node:assert/strict";import {Given,When,Then}from "@cucumber/cucumber";import {createRemoteApi}from "../../../packages/remote-api/src/index.js";
interface ObservedMeta { readonly kind?: string; readonly operation?: string; readonly secret?: unknown }
interface W{api?:ReturnType<typeof createRemoteApi>;called?:boolean;error?:unknown;authzDenied?:boolean;observed?:ObservedMeta;}
Given("a remote semantic API",function(this:W){this.api=createRemoteApi(async()=>{this.called=true;});});
Given("a remote semantic API with a size limit of {int} bytes",function(this:W,n:number){this.api=createRemoteApi(async()=>{this.called=true;},n);});
// The createRemoteApi options surface (authz / requireE2EE / observe) does not exist yet in
// 8.3, so these are cast to the current `number | undefined` parameter and stay red until the
// 8.4 surface lands.
Given("a remote semantic API with an authorization hook",function(this:W){this.api=createRemoteApi(async()=>{this.called=true;},{authz:async()=>{this.authzDenied=true;return false;}} as unknown as number);});
Given("a remote semantic API requiring end-to-end encryption",function(this:W){this.api=createRemoteApi(async()=>{this.called=true;},{requireE2EE:true} as unknown as number);});
Given("a remote semantic API with an observability hook",function(this:W){this.api=createRemoteApi(async()=>{this.called=true;},{observe:(meta:ObservedMeta)=>{this.observed=meta;}} as unknown as number);});
When("a caller submits a raw mutation",async function(this:W){try{await this.api!.invoke({operation:"raw.datom",payload:{},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller submits a payload larger than the limit",async function(this:W){try{await this.api!.invoke({operation:"block.update",payload:{content:"this payload string is far longer than eight bytes"},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller lacking permission submits a write operation",async function(this:W){try{await this.api!.invoke({operation:"block.update",payload:{uuid:"u",content:"c"},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller submits an operation without a verified encryption key",async function(this:W){try{await this.api!.invoke({operation:"block.update",payload:{uuid:"u",content:"c"},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller submits a write operation with a malformed payload",async function(this:W){try{await this.api!.invoke({operation:"block.update",payload:{bogus:true},scopes:["graph:write"]});}catch(e){this.error=e;}});
When("a caller submits a valid operation",async function(this:W){await this.api!.invoke({operation:"block.update",payload:{uuid:"u",content:"c"},scopes:["graph:write"]});});
Then("the remote API rejects it before dispatch",function(this:W){assert.ok(this.error,"expected the remote API to reject the request");assert.equal(this.called,undefined,"dispatch must not be reached");});
Then("the authorization hook denies the request before dispatch",function(this:W){assert.equal(this.authzDenied,true,"authorization hook must be consulted before dispatch");assert.equal(this.called,undefined);});
Then("the remote API records bounded metadata without secret values",function(this:W){assert.ok(this.observed,"observability hook must be invoked on a request");assert.equal(this.observed!.secret,undefined,"metadata must not include secret values");});