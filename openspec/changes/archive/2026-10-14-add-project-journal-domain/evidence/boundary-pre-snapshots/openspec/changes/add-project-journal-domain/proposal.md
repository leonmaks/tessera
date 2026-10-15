# Proposal

## Why

Shared events need typed project hierarchy and many-to-many links independent of content parentage. Pure domain planning must be verified before runtime and renderer integration.

## What Changes

- Add pure typed schema registry and semantic planners for groups/projects/initiatives and meeting/task/note pages.
- Validate cycles, cardinality, exact membership additions/removals, name/schema collisions, calendar dates, literal local time, field roles and supported promotions.
- Plan task facets through existing task semantics and admitted structural composition; no second mutable graph.

## Capabilities

### New Capabilities

- `project-journal-domain`: pure typed project/event command planning.

### Modified Capabilities

None; dependency contracts remain required.

## Impact

Depends on independently completed `add-project-journal-composition`. Phase04 production is pure domain code and public exports; exact files frozen at its handoff. Related PJ02–12/18–21/24–28/41–42/46–47/55–57 remain required in umbrella TDD. Actual pinned property/reference/task observables are required; new project names/kinds are Tessera product semantics. Additive EAV bootstrap only on explicit mutation; reserved UUID conflicts reject all changes. No destructive migration or dependency update; rollback preserves new graph facts. Own PRE/POST/archive, then separately reviewed runtime handoff.
