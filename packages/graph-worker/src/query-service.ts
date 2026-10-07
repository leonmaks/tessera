import type { GraphEntityProjection } from "@tessera-ts/graph-db";
import { projectGraph, type GraphEdge } from "@tessera-ts/graph-projection";
import { createQueryEngine, type Fact, type QueryLimits } from "@tessera-ts/query-engine";
import { createSearchIndex } from "@tessera-ts/search";
import { z } from "zod";
import type { GraphWorker } from "./contracts.js";

const simpleInput = z.strictObject({ query: z.string().trim().min(1) });
const datalogInput = z.strictObject({ query: z.string().trim().min(1), inputs: z.array(z.unknown()).default([]) });
const pullInput = z.strictObject({ entity: z.string().trim().min(1), attributes: z.array(z.string().trim().min(1)).min(1) });
const searchInput = z.strictObject({ term: z.string().trim(), limit: z.number().int().min(0).optional() });
const projectionInput = z.strictObject({ root: z.string().trim().min(1), maxNodes: z.number().int().min(1), maxEdges: z.number().int().min(0) });
const semanticInput = z.strictObject({ query: z.string().trim().min(1), maxCandidates: z.number().int().min(1), maxEmbeddingBatch: z.number().int().min(1) });

export interface AuthoritativeQueryReadPort {
  scan(pattern: unknown): Promise<readonly GraphEntityProjection[]>;
}

/** Boundary for optional semantic search; never required for keyword search to function. */
export interface SemanticSearchPort {
  candidates(query: string, limits: { readonly maxCandidates: number; readonly maxEmbeddingBatch: number }): Promise<readonly { uuid: string; score: number }[]>;
}

export interface AuthoritativeQueryService {
  query<T = unknown>(name: string, input: unknown): Promise<T>;
}

/** Builds every query from a fresh immutable scan of worker-owned graph authority. */
export function createAuthoritativeQueryService(read: AuthoritativeQueryReadPort, limits?: Partial<QueryLimits>, semantic?: SemanticSearchPort): AuthoritativeQueryService {
  return Object.freeze({
    async query<T>(name: string, raw: unknown): Promise<T> {
      const source = await read.scan(["*"]);
      if (name === "search.keyword") { const input = searchInput.parse(raw); return keywordSearch(source, input.term, input.limit) as Promise<T>; }
      if (name === "search.semantic") { const input = semanticInput.parse(raw); return semanticSearch(semantic, input) as Promise<T>; }
      if (name === "graph.projection") { const input = projectionInput.parse(raw); return graphProjection(source, input) as Promise<T>; }
      const engine = limits === undefined ? createQueryEngine({ facts: facts(source) }) : createQueryEngine({ facts: facts(source), limits });
      if (name === "query.simple") { const input = simpleInput.parse(raw); return engine.simple<T>(input.query); }
      if (name === "query.datalog") { const input = datalogInput.parse(raw); return engine.datalog<T>(input.query, ...input.inputs); }
      if (name === "query.custom") { const input = datalogInput.parse(raw); return engine.custom<T>(input.query, ...input.inputs); }
      if (name === "query.pull") { const input = pullInput.parse(raw); return engine.pull(input.entity, input.attributes) as Promise<T>; }
      throw new Error("UNKNOWN_QUERY");
    }
  });
}

/** Rebuildable keyword index built fresh from the authoritative scan on every query. */
function keywordSearch(source: readonly GraphEntityProjection[], term: string, limit: number | undefined): Promise<readonly { uuid: string; score: number }[]> {
  const index = createSearchIndex();
  index.rebuild(source.map(entity => ({ uuid: String(entity.uuid), text: textOf(entity) })));
  return Promise.resolve(index.search(term, limit));
}

/** Bounded deterministic neighborhood derived from entity references in authoritative state. */
function graphProjection(source: readonly GraphEntityProjection[], input: { readonly root: string; readonly maxNodes: number; readonly maxEdges: number }): Promise<{ nodes: readonly string[]; edges: readonly GraphEdge[] }> {
  const edges: GraphEdge[] = [];
  for (const entity of source) {
    for (const values of Object.values(entity.attributes)) {
      for (const value of values) {
        if (value && typeof value === "object" && "type" in value && value.type === "entity" && "uuid" in value) {
          edges.push({ from: String(entity.uuid), to: String((value as { type: "entity"; uuid: string }).uuid) });
        }
      }
    }
  }
  return Promise.resolve(projectGraph(input.root, edges, { maxNodes: input.maxNodes, maxEdges: input.maxEdges }));
}

/** Bounded semantic search delegates to an optional provider and enforces explicit resource limits. */
function semanticSearch(semantic: SemanticSearchPort | undefined, input: { readonly query: string; readonly maxCandidates: number; readonly maxEmbeddingBatch: number }): Promise<readonly { uuid: string; score: number }[]> {
  if (!semantic) return Promise.reject(new Error("NO_SEMANTIC_PROVIDER"));
  return semantic.candidates(input.query, { maxCandidates: input.maxCandidates, maxEmbeddingBatch: input.maxEmbeddingBatch }).then(candidates => {
    if (candidates.length > input.maxEmbeddingBatch) {
      throw new Error("SEMANTIC_BATCH_LIMIT");
    }
    if (candidates.length > input.maxCandidates) {
      throw new Error("SEMANTIC_CANDIDATE_LIMIT");
    }
    return candidates.slice(0, input.maxCandidates);
  });
}

/** Concatenate the string-valued attributes of an entity for keyword matching. */
function textOf(entity: GraphEntityProjection): string {
  return Object.values(entity.attributes).flat().filter((value): value is string => typeof value === "string").join(" ");
}

/** Query-only plugin capabilities; mutation capabilities remain separate semantic commands. */
export function createWorkerQueryCapabilities(worker: Pick<GraphWorker, "query">) {
  return Object.freeze({
    q: <T = unknown>(query: string) => worker.query<T>("query.simple", { query }),
    customQuery: <T = unknown>(query: string, ...inputs: readonly unknown[]) => worker.query<T>("query.custom", { query, inputs }),
    datascriptQuery: <T = unknown>(query: string, ...inputs: readonly unknown[]) => worker.query<T>("query.datalog", { query, inputs })
  });
}

function facts(entities: readonly GraphEntityProjection[]): readonly Fact[] {
  return entities.flatMap(entity => Object.entries(entity.attributes).flatMap(([attribute, values]) => values.map(value => ({ entity: entity.uuid, attribute, value: normalize(value) }))));
}

function normalize(value: unknown): unknown {
  return value && typeof value === "object" && "type" in value && "uuid" in value && (value as { type?: unknown }).type === "entity"
    ? String((value as { uuid: unknown }).uuid)
    : value;
}