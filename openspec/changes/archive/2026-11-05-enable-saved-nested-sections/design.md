# Design

## Context
См. proposal.md. Domain TypeScript interfaces describe recursion, but runtime detailsContent validator currently rejects known nested details; the user-approved extension needs additive recursive validation. renderer schema restricts body to paragraph/heading and compatibility projection makes nested sections atomic. Existing nativeEmptyRowNavigation permits details/detailsContent ancestors and remains unchanged. The accepted leading-row regression exposes a first service IMG not preceded by BR; add display:contents only for img.ProseMirror-separator:first-child:has(+br). Existing between-BR selector remains intact.

## Goals / Non-Goals
Goals: safe recursive saved content editable; real-key navigation and rendered-caret evidence at every empty position; all existing semantic guarantees. Non-goals: new nested insertion/paste policy, arbitrary legacy content editability, custom cursor engine, graph/protocol version changes. CSS scope is restricted to the first service IMG immediately before BR. Existing canonical validator gains strict nested-details recursion only.

## Decisions
1. Recursively validate the existing exact summary/body shape using the current inline mark allowlist. A safe body child is paragraph/heading or recursively safe details. Keep whole unsafe outer subtree as original fallback, rather than partially parsing and losing structure. Editor schema body becomes (paragraph | heading | details)+. Domain factors the existing exact details validator into a lazy recursive schema and admits it only in detailsContent children; known malformed nested attrs remain rejected, opaque unknown remains opaque. Alternative opaque-all retains current bug/limitation; permissive arbitrary block* risks destructive normalization.
2. Native arrow and typography extensions remain unchanged dependencies; narrowly extend existing CSS service-IMG correction to initial IMG before BR. Tests use public DOM selection plus physical keys, screenshot native caret with existing <=1devicepx criterion, inspect actual menu fields and computed rendered text owner. No invisible characters/canonical service nodes or private PM mutation.
3. Existing local disclosure map keyed by PM positions already recurses. Test inner and outer controls, caret relocation and no canonical open writes; styles use existing caret-row selection.
4. Mutations remain UI intent→graph-client→worker semantic block.content.set(expectedRevision,operationId)→atomic commit→one immutable publication; autosave/stale rejection/retry/undo paths retained. UI has no graph authority; no domain imports browser/React changes.

## Risks / Trade-offs
- Nested unsafe descendants: recursive validation must reject whole enclosing shape losslessly; unit/property tests include malformed/opaque deep descendants.
- Nested body visibility or focus: physical UI and Electron tests for parent/child disclosure, navigation and save/restart.
- Heading summaries render an inner heading: measurements target rendered owner, not an inherited outer style. Compare only equal typography within a row.
- Deep finite JSON already validated by canonical schema. Property corpus depths1…6 and UI depths1…3 exercise recursion; no arbitrary new depth limit or persisted format introduced.

## Migration Plan
No data migration/version/backfill. Rollback renderer restriction restores read-only display while retaining canonical nested payload. Prior archived fixes and their reports are frozen dependencies. User explicit decision is recorded in evidence/operator-decision.md; fresh PRE reviews this separate feature handoff before production.


Acceptance repair: first UI30pass3fail preserved (one shared trace-output ENOENT, two actual leading caret mismatches). RCA experiments prove first-child service IMG is outside old br+img rule. New CSS probe on8title/body/ordinary/H2/default/custom combinations produces equal caret height with identical row height and canonical snapshots. No experimental CSS/glyph/line-height changes enter production; only first-separator display:contents. Use distinct explicit Playwright output folders; do not change timeout, seed, expected positions or1px tolerance. Fresh repair PRE and actual gate required before CSS edit.

BDD setup RCA repair: Cucumber first cold Given exceeds5000ms while steady fixtures fit. Instrumentation shows two full page loads, with initial unobserved go(/) taking0.85…1.65s; semantic commands13…31ms. Only isolated BDD direct-transport setup seeds before its first browser navigation, eliminating the redundant blank-app load. Final journal navigation, visible editor/section counts, all snapshot/font/geometry/caret assertions and5000ms deadline remain unchanged. Browser/Electron fixture paths retain initial HTTP/auth bootstrap. Production3files unchanged after PRE-R3; fresh read-only repair PRE reviews helper+steps only.
