# Tasks

## 1. Preconditions
- [x] 1.1 Freeze scope and prior dependencies, validate planning, obtain fresh PRE and actual machine PRE. Verify pnpm exec openspec validate unify-directional-arrow-icons --strict and pnpm phase:pre.
- [x] 1.2 Create the requested live demo via existing semantic API and prove shared UUIDs. Verify evidence/demo-result.json contains all three event kinds and verified=true.

## 2. Presentation
- [x] 2.1 Add BDD and smallest failing SVG/orientation SSR contract before production. Verify pnpm test tests/unit/directional-arrow-icons.test.tsx records RED.
- [x] 2.2 Implement the shared rotated SVG and replace all application navigation/disclosure button arrows. Verify pnpm test tests/unit/directional-arrow-icons.test.tsx tests/unit/block-content-view.test.tsx and pnpm test:e2e tests/e2e/directional-arrow-icons.spec.ts --retries=0.

## 3. Acceptance
- [x] 3.1 Execute real UI folding/feed/route regressions, BDD, unchanged pinned parity, full verify and desktop smoke against current build. Verify pnpm test:e2e tests/e2e/directional-arrow-icons.spec.ts tests/e2e/journal-feed-layout.spec.ts tests/e2e/block-content-folding.spec.ts tests/e2e/project-journals.spec.ts tests/e2e/project-routes.spec.ts --retries=0; pnpm test:bdd --tags @directional-icons; pnpm test:parity; pnpm verify; pnpm build:desktop; pnpm test:desktop tests/desktop/project-journals.spec.ts --retries=0.
- [x] 3.2 Verify requirements/evidence and obtain fresh POST and actual machine POST. Verify pnpm phase:post.
- [x] 3.3 Sync/archive after all exit criteria; lock handoff and validate closure. Verify pnpm exec openspec validate --all --strict and pnpm check:phase-gate.

## 4. POST finding repair
- [x] 4.1 Preserve initial POST FAIL; obtain fresh bounded PRE/actualPRE, add child-count missing-SVG RED, replace only its visual glyph and rerun exact graph/identity contract. Verify pnpm phase:pre and pnpm test:e2e tests/e2e/directional-arrow-icons.spec.ts --retries=0.

- [x] 4.2 Preserve pointer-interception FAIL, obtain fresh PRE for a reserved counter/max gutter in the same main.tsx button, retain all click assertions and prove normal/narrow pointer access and unchanged graph. Verify pnpm phase:pre and pnpm test:e2e tests/e2e/directional-arrow-icons.spec.ts --retries=0.
