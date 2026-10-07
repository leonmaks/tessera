# phase-13-remote-api

Phase 13 (Remote semantic API and hardening) opens the versioned HTTP packaging
surface for the already-qualified transport-neutral semantic operation gate
(`packages/remote-api`): `POST /api/v1/graph` over `node:http`, a served OpenAPI
contract, and contract/security-failure tests. The gate itself (raw-datom denial,
scopes, size limits, authz, E2EE fail-closed, bounded observability) is unchanged
and already green; this change ships and contracts the missing Phase 13 roadmap
exit ("OpenAPI/contract tests") without weakening the fail-closed boundary.