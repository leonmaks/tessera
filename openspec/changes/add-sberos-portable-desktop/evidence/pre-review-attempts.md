# PRE review attempts — add-sberos-portable-desktop

Five fresh read-only passes were run before anything was booked. Attempts 1–4 returned PRE FAIL and nothing was
booked; the control record (`docs/phase-control/CURRENT_PHASE.md`, comment on `PHASE_STATUS`) carries the same history
in prose. Attempt 5 returned PRE PASS with an empty mustFix list, and its report is
`openspec/changes/add-sberos-portable-desktop/evidence/pre-implementation-gate.json`.

Every pass ran under the same read-only contract: no file creation or edits, no mutating git commands, no builds or
packaging (nothing that writes into `dist/`), no test suites. Verbatim below are the blocking findings as issued.

## Attempt 1 — PRE FAIL (4 mustFix)

The report itself was delivered in session and is not reproduced here in full; the repair narrative in
`docs/phase-control/CURRENT_PHASE.md` records what it demanded, and the repairs it produced are visible in `design.md`
D2, `tasks.md` 2.1/3.3/4.x and the qualification wording of the delta:

- design D2 claimed `bsdtar` writes `.tar.gz` preserving Unix modes. False on this build host, and the then-planned
  check ("the tar listing shows the executable bit on the main binary") could never turn green.
- the BDD gate keyed on `pnpm test:bdd --name portable` covered one of three scenarios, and a filter matching nothing
  exits `0` — a falsely green run by construction.
- the ADDED scenario about an unwritable data location had no verifying task.
- the delta's first sentence and tasks 4.6 pre-claimed Linux qualification; `proposal.md` counted two ADDED
  requirements instead of three and placed an `apps/desktop/src/main.ts` edit inside carrier scope.

Three of those claims were re-measured on this host before being accepted (`tar.exe -tvf` listing `-rw-rw-rw-`;
Cucumber printing `0 scenarios` with exit `0`; the `mkdirSync` line at `editor-host.ts:37`).

## Attempt 2 — PRE FAIL (2 mustFix, verbatim)

> **mustFix 1** — `tasks.md` (4.3), citation-error + unattainable-check. Задача предписывает проверить «the number of
> members under `Tessera-linux-x64/web/` equals the file count under `dist/desktop/web`». Во-первых, пути
> `Tessera-linux-x64/web/` в пакете не существует: `@electron/packager` укладывает содержимое `dir: 'dist/desktop'` в
> `resources/app`, и фактически собранным этим хостом архив содержит ресурсы рендерера по префиксу
> `<pkg>/resources/app/web/`. Проверка по несуществующему префиксу соберёт 0 элементов против ненулевого числа файлов
> в `dist/desktop/web` → гейт красен по построению. Во-вторых, «number of members» включает записи-каталоги, которые
> bsdtar кладёт в архив … то есть даже с верным префиксом «участники vs файлы» не могут совпасть.
>
> **mustFix 2** — `tasks.md` (5.5), false-premise → falsely-green-check/unattainable. Команда `pnpm build:web` не
> производит ничего из того, что исполняет `pnpm test:desktop`: … Каждый десктоп-специаль запускает именно
> `dist/desktop/main.mjs`, а packaged-спека копирует `dist/releases/Tessera-win32-x64`;
> `playwright.electron.config.ts` не имеет globalSetup, который бы это собирал. На дереве с остатками прежней сборки
> пройдёт против бандла, собранного ДО правок 4.2, то есть заявленная цель 5.5 фактически никем не проверяется.

Advisories from this pass (all later applied): over-broad "no archive created here can deliver an executable binary"
(`.exe` members do get the bit), `sh deploy/Tessera.sh` versus the real invocation `sh Tessera.sh`, the `mkdirSync`
message naming the directory rather than the graph file, no isolation evidence anchor on sandbox branches A/B,
"byte-comparable ZIP" being undefined once timestamps differ, D3 counting four behaviors, and two measurements the
reviewer could not reproduce under its own read-only contract.

## Attempt 3 — PRE FAIL (1 mustFix, verbatim)

> **mustFix 1** — `tasks.md:15` (3.3), citation-error. Task 3.3 says "(the status keeps reporting unsaved state, as
> line 204 pins for the sibling case)", but the sibling spec's unsaved-state pin is at
> `tests/desktop/client.spec.ts:203` …; line 204 is `finally { await cleanup(app); }` and pins nothing. Under this
> contract later evidence is keyed to these numbers, so an off-by-one on a cited pin line blocks booking.

Advisories from this pass (all folded): a stale path claim already shipped in `docs/DEPLOY-PORTABLE.md` that no task
could legally touch (which produced the recorded PROCESS_CONTROL_SCOPE widening and tasks 4.7), and the unreconciled
historical BDD scenario totals, now handled by measuring a baseline in tasks 2.1.

## Attempt 4 — PRE FAIL (1 mustFix, verbatim)

> **mustFix 1** — `tasks.md:25` (4.7), unattainable-check. Критерий выхода сформулирован так: «verify the document no
> longer contains the `resources/app/dist/desktop/web` form anywhere (`findstr /s /m
> /c:"resources/app/dist/desktop/web" docs\*.md` must return nothing)». … Флаг `/s` рекурсивен, а
> `docs/phase-control/CURRENT_PHASE.md` содержит эту строку … в собственном обосновании расширения scope, где цитируется
> исправляемый путь. После выполнения 4.7 … критерий всё равно возвращает `docs\phase-control\CURRENT_PHASE.md`, то есть
> невыполним в принципе. Единственный путь «позеленеть» — вымарать точную цитату ложного пути из контрольной записи, что
> прямо противоречит правилу AGENTS.md о том, что записи/базовые значения нельзя менять ради PASS. Минимальный ремонт:
> сузить проверку до редактируемого файла.

This pass also stated no substance objection to the plan itself: it re-verified all fourteen `file:line` citations, the
packaged layout against the existing archive listing, the 24 desktop spec declarations, the delta counts (3 ADDED +
1 MODIFIED requirement, 9 scenarios), preservation of the frozen block, the scope union in both directions, and the
reachability of the cross-packaging premise (`status 200 len 122922610` for the pinned linux Electron archive). Its
single advisory — that the correction in `proposal.md` described the cross-shell spec as a byte-level round trip — was
folded before booking.

## Attempt 5 — PRE PASS

`VERDICT: PRE PASS`, `mustFix: (none)`, nine advisories. Eight were applied to the artifacts before their fingerprints
were taken (each one the reviewer's own named repair: MSYS path normalization and launcher placement in tasks 3.1, a
CRLF-free byte pin in tasks 3.2, `--retries=0` in tasks 5.3, naming the parity failure by its message in tasks 5.2, the
audit-mode clarification in tasks 5.6, dropping the unmeasurable `unzip` claim in design D2, the occurrence count in
tasks 4.7, and the cross-shell rewording in `proposal.md`). The ninth stays for implementation: any drift in the
Windows file manifest between packager runs is booked as evidence in `evidence/windows-baseline-manifest.md` rather
than removed by loosening the manifest criterion (tasks 4.2).

## Recurring defect class across the five passes

All four failures were criteria defects rather than substance defects: a path or command taken from memory instead of
from a measurement, in five different shapes (package layout, build inputs, filter semantics, a line number, and a
recursive search whose own justification file matched). The recorded countermeasure, restated in the control record, is
that every path and command named in an exit criterion is executed or inspected on this host at the moment the
criterion is written.
