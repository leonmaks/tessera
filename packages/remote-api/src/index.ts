import { z } from "zod";

export interface ApiRequest {
  readonly operation: string;
  readonly payload: unknown;
  readonly scopes: readonly string[];
}

export interface ApiObservation {
  readonly kind: "invoke";
  readonly operation: string;
  readonly ok: boolean;
  /** Bounded metadata only — never payload or secret values. */
  readonly scopes: readonly string[];
}

export interface RemoteApiOptions {
  readonly maxBytes?: number;
  /** Authorization hook consulted before dispatch; return false to deny. */
  readonly authz?: (request: ApiRequest) => boolean | Promise<boolean>;
  /** When set, fail closed unless a verified encryption key is present. */
  readonly requireE2EE?: boolean;
  /** Verified end-to-end encryption keys accepted by the boundary. */
  readonly verifiedKeys?: ReadonlySet<string>;
  /** Bounded observability hook invoked after each handled request (no secret values). */
  readonly observe?: (meta: ApiObservation) => void;
}

const queryPayload = z.strictObject({
  name: z.enum(["query.simple", "query.datalog", "query.custom", "query.pull"]),
  input: z.unknown()
});

// Per-operation semantic payload schemas. Each requires the mandatory fields of the semantic
// operation and rejects malformed payloads (empty, unknown-only, wrong-typed) before dispatch.
const writeSchemas: Readonly<Record<string, z.ZodType<unknown>>> = {
  "block.update": z.object({ uuid: z.string(), content: z.string() }),
  "block.delete": z.object({ uuid: z.string() }),
  "page.create": z.object({ uuid: z.string(), title: z.string() }),
  "property.define": z.object({ name: z.string() }),
  "property.set": z.object({ entity: z.string(), attribute: z.string(), value: z.unknown() }),
  "class.define": z.object({ name: z.string() }),
  "class.extend": z.object({ className: z.string(), parent: z.string() }),
  "class.assign": z.object({ entity: z.string(), className: z.string() }),
  "task.set": z.object({ task: z.string() }),
  "task.cycle": z.object({ task: z.string() }),
  "task.complete": z.object({ task: z.string() }),
  "journal.get": z.object({ date: z.string() })
};
const writeOperations = new Set(Object.keys(writeSchemas));

function maxBytesOf(options: number | RemoteApiOptions | undefined): number {
  if (typeof options === "number") return options;
  return options?.maxBytes ?? 65536;
}

export function createRemoteApi(dispatch: (operation: string, payload: unknown) => Promise<unknown>, options?: number | RemoteApiOptions) {
  const maxBytes = maxBytesOf(options);
  const opts = typeof options === "number" ? {} : options;
  const authz = opts?.authz;
  const requireE2EE = opts?.requireE2EE === true;
  const verifiedKeys = opts?.verifiedKeys ?? new Set<string>();
  const observe = opts?.observe;

  async function record(operation: string, scopes: readonly string[], ok: boolean): Promise<void> {
    if (observe) observe({ kind: "invoke", operation, ok, scopes: [...scopes] });
  }

  return {
    async invoke(request: ApiRequest) {
      const { operation, payload, scopes } = request;
      if (operation.startsWith("raw.")) {
        await record(operation, scopes, false);
        throw new Error("RAW_MUTATION_FORBIDDEN");
      }
      let encoded: Uint8Array;
      try {
        encoded = new TextEncoder().encode(JSON.stringify(payload));
      } catch {
        await record(operation, scopes, false);
        throw new Error("INVALID_PAYLOAD");
      }
      if (encoded.length > maxBytes) {
        await record(operation, scopes, false);
        throw new Error("PAYLOAD_TOO_LARGE");
      }

      let delegateOperation: string;
      let delegatePayload: unknown;
      let read: boolean;
      if (operation === "query") {
        if (!scopes.includes("graph:read")) {
          await record(operation, scopes, false);
          throw new Error("FORBIDDEN");
        }
        const query = queryPayload.parse(payload);
        delegateOperation = query.name;
        delegatePayload = query.input;
        read = true;
      } else {
        const schema = writeSchemas[operation];
        if (schema === undefined) {
          await record(operation, scopes, false);
          throw new Error("UNKNOWN_OPERATION");
        }
        const parsed = schema.safeParse(payload);
        if (!parsed.success) {
          await record(operation, scopes, false);
          throw new Error("INVALID_PAYLOAD");
        }
        if (!scopes.includes("graph:write")) {
          await record(operation, scopes, false);
          throw new Error("FORBIDDEN");
        }
        if (requireE2EE && verifiedKeys.size === 0) {
          await record(operation, scopes, false);
          throw new Error("E2EE_FAIL_CLOSED");
        }
        delegateOperation = operation;
        delegatePayload = parsed.data;
        read = false;
      }

      if (read === false && authz) {
        const allowed = await authz(request);
        if (allowed !== true) {
          await record(operation, scopes, false);
          throw new Error("FORBIDDEN");
        }
      }
      try {
        const result = await dispatch(delegateOperation, delegatePayload);
        await record(operation, scopes, true);
        return result;
      } catch (err) {
        await record(operation, scopes, false);
        throw err;
      }
    }
  };
}

export { createRemoteApiServer, type RemoteApiServerOptions } from "./http.js";
export { remoteSemanticOpenApi, type RemoteSemanticOpenApi } from "./openapi.js";
export type { Server as HttpServer } from "node:http";