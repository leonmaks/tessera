# Design

## Context
См. proposal.md. Feature18 уже предоставляет рекурсивную canonical validation и editor body grammar paragraph|heading|details. insertRichSection пока проверяет depth1 и вставляет после top-level row; существующий block toolbar вызывает эту единственную команду. CSS/native cursor/navigation остаются read-only зависимостями.

## Goals / Non-Goals
Goals: вложенная вставка в актуальную позицию курсора без потери фрагментов/marks/styles, default new title/body, one intention, reusable menu and semantic queue. Non-goals: block node inside inline-only title, new per-section panel, paste nesting, domain/protocol/schema/CSS/navigation changes, graph block creation.

## Decisions
1. Проверять collapsed TextSelection и paragraph/heading. Допустим top-level depth1 либо цепочка doc/(details/detailsContent)+/row; table/list/column/fallback и title не подходят. Контекст вычисляется по актуальному EditorState при активации команды. Причина недоступности объясняет нужный body text target.
2. Для nested body заменить только текущую textblock на left(ifnonempty), fresh details(summary,body paragraph), right. Cut immutable inline fragments at parentOffset preserves marks/links/hardBreaks and row attrs; retain exactly one right continuation even if empty. Pos newsection = rowStart+leftSize, title caret = pos+2. Top-level branch retains original after-row semantics and trailing paragraph rule. Alternative insert-after-row violates user caret request; wrapping whole row changes ownership of content.
3. Один doc-changing PM transaction с существующими closeHistory/sectionEditMeta и local openAt. Новый section attrs open отсутствует, initial local visibility true; after reload saved absent-open follows existing closed default. Other section state maps through transaction; no persisted disclosure change. New title/body have no inherited row or stored inline styles; selection resets to fresh empty title.
4. Existing toolbar action stays singular with same accessible name. Only available nested tooltip changes to «Вставить вложенную секцию в позиции курсора». Pointer and keyboard activation use the current live editor selection, preserve block/pass ownership and focus new title. Source marks and heading row style remain solely on split fragments.
5. Mutation flow UI command→existing autosave/settle semantic block.content.set(graphId,expectedRevision,operationId)→sole worker validation/atomic commit→one publication. No raw graph writes, renderer authority or domain platform imports. Existing stale/retry/undo behavior retained and tested on complete nested draft.
6. For an editable empty title, the existing section export boundary materializes the canonical empty inline array when ProseMirror omits it. The temporary read-only draft preview can render before the worker fills schema defaults. Do not change the opaque fallback payload, add placeholder text, or change graph validation.

## Risks / Trade-offs
- Splitting a marked run or hardBreak: smallest failing real-PM unit test, fixed-seed depth1…6 arbitrary split invariants and exact UI canonical expected document.
- Native menu focus might reset position: pointer/keyboard tests anchor caret before action, inspect new title selection and continued typing at its offset0.
- Edge positions and empty headings: explicit fragments/continuation rules, schema validity checks and unit/UI cases.
- Existing title-disabled tests previously named generic nesting: clarify their actual title target only; assertions/seeds/tolerances stay unchanged. Body permission is the explicit new operator decision.
- BDD cold startup: isolated direct semantic transport seeds before one final browser load from the start. Browser/Electron keep HTTP/auth bootstrap; use unique ordinary pages per test to avoid accumulating visible fixture cards. Heavy runners execute sequentially with separate output dirs.5000ms and1px remain unchanged; no retries to mask failures.

## Migration Plan
No migration/version/backfill or canonical format change. Rollback disables body insertion only, retaining feature18 ability to read/edit already-valid nested data. Prior archives and unrelated dirty paths frozen. Production scope only2files. A required failure stops progression; after two deterministic repair failures perform RCA before another production edit. Final actual PRE/POST, verified sole-delta sync and non-overwriting archive with distinct fresh archive check are mandatory.
