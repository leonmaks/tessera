import { expect, it } from "vitest";
import { remoteSemanticOpenApi } from "../../packages/remote-api/src/index.js";

// fail-first (Phase 13 task 2.2): the OpenAPI contract for /api/v1 must describe the
// versioned semantic route, its request/response shape, and must not advertise a raw
// datom write path.
it("documents the versioned semantic route and request shape", () => {
  expect(remoteSemanticOpenApi.openapi).toBe("3.0.3");
  expect(remoteSemanticOpenApi.paths).toBeTruthy();
  expect(remoteSemanticOpenApi.paths["/api/v1/graph"]).toBeTruthy();
  const post = remoteSemanticOpenApi.paths["/api/v1/graph"].post as {
    requestBody?: { content?: { "application/json"?: { schema?: { $ref?: string } } } };
  };
  expect(post).toBeTruthy();
  expect(post.requestBody?.content?.["application/json"]?.schema?.$ref).toBeTruthy();
});

it("maps fail-closed errors to documented statuses in the contract", () => {
  const graph = remoteSemanticOpenApi.paths["/api/v1/graph"] as {
    post?: {
      responses?: { "413"?: unknown; "400"?: unknown; "200"?: unknown };
    };
  };
  expect(graph.post?.responses?.["200"]).toBeTruthy();
  expect(graph.post?.responses?.["400"]).toBeTruthy();
  expect(graph.post?.responses?.["413"]).toBeTruthy();
});

it("declares no raw datom mutation operation anywhere in the contract", () => {
  const rawPath = JSON.stringify(remoteSemanticOpenApi).toLowerCase();
  expect(rawPath).not.toContain("raw.datom");
  expect(rawPath).not.toContain("/raw");
});