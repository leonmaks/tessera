import { describe, expect, it, vi } from "vitest";
import type { UUID } from "../../packages/domain/src/index.js";
import { createAuthoritativeQueryService } from "../../packages/graph-worker/src/index.js";

const block = (uuid: string, text: string) => ({ uuid: uuid as UUID, attributes: { ":block/content": [text] } });

describe("worker-backed keyword search (phase 09)", () => {
  it("indexes committed blocks from a fresh authoritative scan and orders by score then uuid", async () => {
    const scan = vi.fn(async () => [
      block("00000000-0000-4000-8000-000000000502", "hello world"),
      block("00000000-0000-4000-8000-000000000501", "hello hello graph"),
    ]);
    const queries = createAuthoritativeQueryService({ scan });
    await expect(queries.query("search.keyword", { term: "hello" })).resolves.toEqual([
      { uuid: "00000000-0000-4000-8000-000000000501", score: 2 },
      { uuid: "00000000-0000-4000-8000-000000000502", score: 1 },
    ]);
  });

  it("reflects committed changes on the next search because each query scans authoritative state", async () => {
    let content = "old term";
    const scan = vi.fn(async () => [block("00000000-0000-4000-8000-000000000501", content)]);
    const queries = createAuthoritativeQueryService({ scan });
    await expect(queries.query("search.keyword", { term: "old" })).resolves.toEqual([{ uuid: "00000000-0000-4000-8000-000000000501", score: 1 }]);
    content = "new term";
    await expect(queries.query("search.keyword", { term: "old" })).resolves.toEqual([]);
    await expect(queries.query("search.keyword", { term: "new" })).resolves.toEqual([{ uuid: "00000000-0000-4000-8000-000000000501", score: 1 }]);
  });

  it("enforces a deterministic result limit", async () => {
    const scan = vi.fn(async () => [
      block("00000000-0000-4000-8000-000000000501", "hello"),
      block("00000000-0000-4000-8000-000000000502", "hello"),
      block("00000000-0000-4000-8000-000000000503", "hello"),
    ]);
    const queries = createAuthoritativeQueryService({ scan });
    await expect(queries.query("search.keyword", { term: "hello", limit: 2 })).resolves.toEqual([
      { uuid: "00000000-0000-4000-8000-000000000501", score: 1 },
      { uuid: "00000000-0000-4000-8000-000000000502", score: 1 },
    ]);
  });

  it("rejects malformed search input deterministically", async () => {
    const queries = createAuthoritativeQueryService({ scan: vi.fn(async () => []) });
    await expect(queries.query("search.keyword", { term: "", limit: 2 })).resolves.toEqual([]);
    await expect(queries.query("search.keyword", { term: "hello", limit: -1 })).rejects.toThrow();
  });

  it("keeps keyword search functional without a semantic provider", async () => {
    const scan = vi.fn(async () => [block("00000000-0000-4000-8000-000000000501", "hello")]);
    const queries = createAuthoritativeQueryService({ scan });
    await expect(queries.query("search.keyword", { term: "hello" })).resolves.toEqual([{ uuid: "00000000-0000-4000-8000-000000000501", score: 1 }]);
    await expect(queries.query("search.semantic", { query: "hello", maxCandidates: 2, maxEmbeddingBatch: 2 })).rejects.toThrow("NO_SEMANTIC_PROVIDER");
  });

  it("enforces semantic candidate and embedding batch limits", async () => {
    const scan = vi.fn(async () => []);
    const bounded = createAuthoritativeQueryService({ scan }, undefined, { candidates: async (_query: string, limits: { maxCandidates: number; maxEmbeddingBatch: number }) => Array.from({ length: limits.maxEmbeddingBatch + 1 }, () => ({ uuid: "00000000-0000-4000-8000-000000000501", score: 1 })) });
    await expect(bounded.query("search.semantic", { query: "hello", maxCandidates: 2, maxEmbeddingBatch: 1 })).rejects.toThrow("SEMANTIC_BATCH_LIMIT");
    const capped = createAuthoritativeQueryService({ scan }, undefined, { candidates: async () => Array.from({ length: 3 }, (_value, index) => ({ uuid: `00000000-0000-4000-8000-0000000005${index}`, score: 1 })) });
    await expect(capped.query("search.semantic", { query: "hello", maxCandidates: 2, maxEmbeddingBatch: 5 })).rejects.toThrow("SEMANTIC_CANDIDATE_LIMIT");
    const ok = createAuthoritativeQueryService({ scan }, undefined, { candidates: async () => [{ uuid: "00000000-0000-4000-8000-000000000501", score: 1 }] });
    await expect(ok.query("search.semantic", { query: "hello", maxCandidates: 2, maxEmbeddingBatch: 5 })).resolves.toEqual([{ uuid: "00000000-0000-4000-8000-000000000501", score: 1 }]);
  });
});