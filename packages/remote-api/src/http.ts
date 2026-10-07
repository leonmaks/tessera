import { createServer, type Server, type IncomingMessage, type ServerResponse } from "node:http";
import { createRemoteApi } from "./index.js";
import { remoteSemanticOpenApi } from "./openapi.js";

const GRAPH_PATH = "/api/v1/graph";
const OPENAPI_PATH = "/api/v1/openapi.json";

export interface RemoteApiServerOptions {
  readonly maxBytes?: number;
}

/** Returns the raw `createRemoteApi` error code from any thrown value (always a string code). */
function errorCode(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Versioned HTTP transport for the fail-closed semantic operation gate.
 *
 * Exposes `POST /api/v1/graph` (decode JSON, enforce the body size cap, map
 * `createRemoteApi.invoke` failures to `400`/`413`, delegate only to the injected
 * dispatch) and `GET /api/v1/openapi.json` (the OpenAPI contract, which advertises
 * no raw datom write path). The transport never constructs a graph write and never
 * touches the database; it exposes no raw datom mutation surface.
 */
export function createRemoteApiServer(
  dispatch: (operation: string, payload: unknown) => Promise<unknown>,
  options?: RemoteApiServerOptions,
): { server: Server; openapi: typeof remoteSemanticOpenApi } {
  const maxBytes = options?.maxBytes ?? 65536;
  const api = createRemoteApi(dispatch);

  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const answer = (status: number, value: unknown): void => {
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(value));
    };
    const url = (req.url ?? "").split("?")[0];

    if (req.method === "GET" && url === OPENAPI_PATH) {
      answer(200, remoteSemanticOpenApi);
      return;
    }
    if (req.method !== "POST" || url !== GRAPH_PATH) {
      answer(404, { error: "NOT_FOUND" });
      return;
    }

    void (async () => {
      let size = 0;
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        const buffer = Buffer.from(chunk as Uint8Array);
        size += buffer.length;
        if (size > maxBytes) {
          answer(413, { error: "PAYLOAD_TOO_LARGE" });
          return;
        }
        chunks.push(buffer);
      }
      let body: unknown;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        answer(400, { error: "INVALID_PAYLOAD" });
        return;
      }
      if (
        body === null ||
        typeof body !== "object" ||
        !("operation" in body) ||
        !("payload" in body) ||
        !("scopes" in body)
      ) {
        answer(400, { error: "INVALID_PAYLOAD" });
        return;
      }
      const { operation, payload, scopes } = body as { operation: string; payload: unknown; scopes: readonly string[] };
      if (typeof operation !== "string" || !Array.isArray(scopes)) {
        answer(400, { error: "INVALID_PAYLOAD" });
        return;
      }
      try {
        const value = await api.invoke({ operation, payload, scopes });
        answer(200, value);
      } catch (err) {
        answer(errorCode(err) === "PAYLOAD_TOO_LARGE" ? 413 : 400, { error: errorCode(err) });
      }
    })();
  });

  return { server, openapi: remoteSemanticOpenApi };
}