import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import type { UUID } from "../../../packages/domain/src/index.js";
import { createAuthoritativeQueryService } from "../../../packages/graph-worker/src/index.js";

interface World {
  service?: ReturnType<typeof createAuthoritativeQueryService>;
  result?: readonly { uuid: string; score: number }[];
  blocks: { uuid: string; text: string }[];
}

function projection(blocks: World["blocks"]) {
  return { scan: async () => blocks.map(block => ({ uuid: block.uuid as UUID, attributes: { ":block/content": [block.text] } })) };
}

Given("searchable blocks {string} and {string} contain {string}", function (this: World, a: string, b: string, text: string) {
  this.blocks = [{ uuid: a, text }, { uuid: b, text }];
  this.service = createAuthoritativeQueryService(projection(this.blocks));
});

Given("searchable block {string} contains {string}", function (this: World, a: string, text: string) {
  this.blocks = [{ uuid: a, text }];
  this.service = createAuthoritativeQueryService(projection(this.blocks));
});

When("block {string} is updated to {string}", function (this: World, a: string, text: string) {
  const found = this.blocks.find(block => block.uuid === a);
  if (found) found.text = text;
});

When("I keyword search {string}", async function (this: World, term: string) {
  this.result = await this.service!.query("search.keyword", { term });
});

Then("search results are {string}", function (this: World, values: string) {
  assert.deepEqual(this.result?.map(value => value.uuid), values.split(","));
});

Then("an updated block is no longer matched by its previous term {string}", async function (this: World, term: string) {
  const result = await this.service!.query("search.keyword", { term });
  assert.deepEqual(result, []);
});