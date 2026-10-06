import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { createImportExport, type PortableDocument } from "../../../packages/import-export/src/index.js";
interface World {
  document?: PortableDocument;
  markdown?: string;
  error?: unknown;
  io?: ReturnType<typeof createImportExport>;
}
Given("a graph block {string} contains a reference to page {string}", function (this: World, _block: string, page: string) { this.document = createImportExport().importMarkdown(`- Discuss [[${page}]]`); });
Given("a graph block {string} has property {string} set to page {string}", function (this: World, _block: string, key: string, value: string) { this.document = createImportExport().importMarkdown(`- ${key}:: [[${value}]]`); });
Given("a graph block {string} contains tag {string}", function (this: World, _block: string, tag: string) { this.document = createImportExport().importMarkdown(`- Work on #${tag}`); });
Given("a graph block {string} contains an asset link to {string}", function (this: World, _block: string, asset: string) { this.document = createImportExport().importMarkdown(`- see ![logo](${asset})`); });
Given("an import configured with a depth limit of 2", function (this: World) { this.io = createImportExport({ maxDepth: 2 }); });
When("the graph is exported to Logseq-compatible Markdown", function (this: World) { this.markdown = (this.io ?? createImportExport()).exportMarkdown(this.document!); });
When("the Markdown is imported into a new graph", function (this: World) { this.document = (this.io ?? createImportExport()).importMarkdown(this.markdown!); });
When("importing input nested deeper than the limit", function (this: World) { try { this.io!.importMarkdown("      - too deep"); } catch (error) { this.error = error; } });
Then("the normalized graph still contains the same semantic reference", function (this: World) { assert.equal(this.document!.blocks[0]!.inline.some(node => node.kind === "page-ref" && node.title === "Architecture"), true); });
Then("the normalized graph still contains property {string} with value {string}", function (this: World, key: string, value: string) { const block = this.document!.blocks[0]!; assert.equal(block.properties.some(p => p.key === key && p.rawValue === `[[${value}]]`), true); });
Then("the normalized graph still contains a tag {string}", function (this: World, tag: string) { assert.equal(this.document!.blocks[0]!.inline.some(node => node.kind === "tag" && node.title === tag), true); });
Then("the normalized graph still contains the same asset reference", function (this: World) { assert.equal(this.document!.assets.includes("assets/logo.png"), true); });
Then("import SHALL fail with a deterministic import-limit error", function (this: World) { assert.ok(this.error instanceof Error); assert.match(String(this.error), /IMPORT_LIMIT/); });
