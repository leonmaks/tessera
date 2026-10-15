/**
 * OpenAPI contract for the versioned remote semantic API transport.
 *
 * Documents the fail-closed semantic operation gate over `POST /api/v1/graph`.
 * The contract intentionally describes NO raw datom mutation path: every write is
 * a named semantic operation validated by `createRemoteApi`, and errors are mapped
 * to stable HTTP statuses (400 fail-closed rejects, 413 oversized bodies).
 */
export const remoteSemanticOpenApi = {
  openapi: "3.0.3",
  info: {
    title: "Tessera Remote Semantic API",
    version: "1.0.0",
    description: "Fail-closed remote boundary for authorized semantic graph operations.",
  },
  paths: {
    "/api/v1/graph": {
      post: {
        summary: "Invoke a scoped, semantic graph operation",
        operationId: "invokeGraphOperation",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ApiRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Semantic operation dispatched and resolved through graph authority",
            content: {
              "application/json": { schema: { type: "object", additionalProperties: true } },
            },
          },
          "400": {
            description: "Fail-closed rejection (RAW_MUTATION_FORBIDDEN, FORBIDDEN, E2EE_FAIL_CLOSED, UNKNOWN_OPERATION, INVALID_PAYLOAD)",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
          },
          "413": {
            description: "Request body exceeds the configured size limit",
            content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      ApiRequest: {
        type: "object",
        required: ["operation", "payload", "scopes"],
        properties: {
          operation: { type: "string", description: "Semantic operation name; never a raw datom mutation" },
          payload: { type: "object", description: "Operation payload, validated per-operation schema" },
          scopes: {
            type: "array",
            items: { type: "string", enum: ["graph:read", "graph:write"] },
            description: "Requested authorization scopes",
          },
        },
      },
      ErrorResponse: {
        type: "object",
        required: ["error"],
        properties: {
          error: { type: "string", description: "Stable fail-closed error code; no internal detail or secret value" },
        },
      },
    },
  },
} as const;

export type RemoteSemanticOpenApi = typeof remoteSemanticOpenApi;