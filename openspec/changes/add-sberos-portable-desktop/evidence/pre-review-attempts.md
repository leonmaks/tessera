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

## Attempt 6 — re-booking of the frozen map (defect found by measurement in the booking pass)

Found while booking implementation evidence, before any POST report existed and before any control-plane file was
tampered with. Machine re-measurement of all fourteen `reviewedArtifacts` entries of the attempt-5 report against the
working tree printed four `STALE` lines and ten `MATCH` lines. Three of the four are the point:

| Path | Booked (attempt 5) | Measured | Why it had to change |
| --- | --- | --- | --- |
| `scripts/package-desktop.mjs` | `39853f382962194683e2c325527c1fcfe44ec35b8b5b6dc79183127b6c56079c` | `3e3016c113e60e1e2d078770abdabf8680b2cd02711ec676ca1ecdcafb08f7d5` | task 4.2 parameterization, listed in `IMPLEMENTATION_SCOPE` |
| `docs/DESKTOP.md` | `b535c580f4c7e87e2616c0de6f1a102bbfa14638bac6d0c2ef74da7c8e8b6a79` | `0934c17fa41b9297a4ddafdaf4f86e7667352b8d17e260e5d540387db46b44ba` | task 4.6 pointer, listed in `PROCESS_CONTROL_SCOPE` |
| `docs/DEPLOY-PORTABLE.md` | `42bec7ba3416fc9170dce65897377b082e5dc6d3bdca4e1d102e273a12a72b65` | `33106c98b351813961eae9c722f23acac1e6b8b6097ab593e82b81a31c60ce11` | task 4.7 stale-path correction, listed in `PROCESS_CONTROL_SCOPE` |

The fourth `STALE` is `docs/phase-control/CURRENT_PHASE.md`, which the standing rule already covers: its entry is
re-measured after the `PHASE_STATUS` flip. The finding is therefore narrow and structural: **the frozen map included
three files that this carrier's own scope sections oblige it to edit.** Because `--post` validates the PRE report too
(`scripts/phase-quality-gate.mjs:229`) and `docs/PHASE-QUALITY-GATES.md:94` states «The machine gate recomputes every
listed SHA-256 fingerprint. A stale report is FAIL» without exception, `pnpm phase:post` would have printed three
`stale fingerprint` findings and failed for every possible implementation — an ungreenable criterion, not a quality
signal.

Two repairs were considered and rejected on the record:

1. **Revert the three files to their booked bytes.** Rejected because tasks 4.2, 4.6 and 4.7 require those exact edits;
   reverting them would delete required behavior and documentation to satisfy a hash, which inverts the purpose of the
   gate.
2. **Overwrite the three entries with the new digests in the attempt-5 report.** Rejected because making a fingerprint
   stop matching its reviewed bytes, in the same file whose verdict is the permission to proceed, is the alteration of
   review evidence `AGENTS.md` forbids («Review reports … MUST NOT be altered only to obtain PASS») — regardless of who
   types the hex.

Operator decision, verbatim: «Ремонт в объёме + свежий PRE (рекомендую)». Consequence, recorded as design D6: the
frozen map keeps only planning inputs and the two entries the standing rule already re-measures; `scripts/package-desktop.mjs`,
`docs/DESKTOP.md` and `docs/DEPLOY-PORTABLE.md` leave it, and their pre-change state is proven by `BASE_COMMIT`
`3afddf531f887c7ddf7c10cc38f1b9ad47450009` plus the behavioral baseline in `evidence/windows-baseline-manifest.md`
(identical Windows regular-file manifest `894f064fbb8454ea74ac9b572edb1aa8402654b471ca6c8121cd463ad1733c1f` before and
after parameterization). They return to a fingerprint map in the POST report, where implementation is finished and the
comparison is meaningful. `PHASE_STATUS` goes back to `PLANNING` for one fresh read-only pass over the corrected
planning set and then forward again; attempt 5 stays above as the record that it was issued, now superseded rather than
erased, and the `mustFix` history of attempts 1–4 is unchanged.

Independently measured, and the reason this repair costs nothing in auditability: hashing the `BASE_COMMIT` blobs —
`git show 3afddf531f887c7ddf7c10cc38f1b9ad47450009:<path>` piped through SHA-256 — reproduces the attempt-5 value for
all three paths exactly (`scripts/package-desktop.mjs` 1628 bytes, `docs/DESKTOP.md` 5956 bytes,
`docs/DEPLOY-PORTABLE.md` 8510 bytes). The frozen map had recorded the pre-change bytes faithfully; Git already holds
the same bytes under a commit id that cannot be rewritten by this carrier, so removing those entries removes no proof.

The sixth review pass was instructed that the implementation already exists in the working tree — `deploy/Tessera.sh`,
the packaging parameterization, the new specs and the two deployment documents — and that its subject is the planning
set and the corrected freeze only, with the implemented code readable but not the thing being approved. Per design D6
consequence 2, its verdict is appended below verbatim **before** any fingerprint is captured, and this file is not edited
after the booking that follows; if a future step ever needs to change it, the answer is a fresh booking that drops the
file from the map, never a digest rewritten in place.

### Attempt 6 verdict, verbatim from the fresh read-only session

> VERDICT: PRE FAIL
>
> mustFix:
> 1. `design.md` D6 + `evidence/pre-review-attempts.md` («Recurring defect class…») — неправдивое утверждение о замере заморозки. D6: «Under the real test the frozen map holds … no task in any remaining group edits them, and **measurement confirms all of them still match their attempt-5 values**». Замер (node, sha256 по байтам рабочего дерева против `reviewedArtifacts`) даёт 7 STALE / 7 MATCH из 14: STALE — `design.md`, `tasks.md`, `evidence/pre-review-attempts.md`, `docs/DESKTOP.md`, `docs/DEPLOY-PORTABLE.md`, `docs/phase-control/CURRENT_PHASE.md`, `scripts/package-desktop.mjs`. То есть 4 из одиннадцати «оставленных» записей значения попытки 5 НЕ совпадают (в т.ч. сам `design.md` — несовпадение принципиальное: D6 живёт внутри файла, который отпечатывает).
> 2. Там же — счётчики расходятся внутри одного раздела. D6: «exactly those three no longer match … the other ten still match» (3+10=13 при 14), а соседний абзац `pre-review-attempts.md` прямо пишет «printed four STALE lines and ten MATCH lines», четвёртый — `CURRENT_PHASE.md`; в задаче 8.4 проверка «a deliberate tamper with one of the **ten** remaining entries» при том, что по D6 карта содержит одиннадцать записей (измерено: MAP_ENTRIES=14, минус три исключения = 11). Число «десять» нигде не описывает реально существующее множество.
> 3. `evidence/pre-review-attempts.md` остаётся в замороженной карте, хотя сам же обязуется измениться ПОСЛЕ букинга: последняя строка — «**Verdict is appended below verbatim once the pass issues it; nothing is booked in advance.**». Правило D6 («a task of this carrier naming the file as an edit target» + две записи стоячего правила) такой файл не ловит, а `fingerprintProvenance` разрешает постбукинговый пересъём только для `tasks.md` и `CURRENT_PHASE.md`. Итог — ровно тот класс дефекта, который D6 чинит: `--post` (`scripts/phase-quality-gate.mjs:229`) напечатает stale fingerprint для файла находок. Нужен либо явный порядок («отпечатки снимаются после дописки вердикта, после чего файл более не правится»), либо исключение файла из карты.
> 4. `tasks.md` 3.3 — невыполнимая команда проверки: `pnpm test:desktop -g &quot;unwritable&quot;`. Подстроки `unwritable` нет ни в одном имени файла ни в одном заголовке спекта `tests/desktop` (grep `unwritable|Unwritable`: No matches; добавленный спектр называется `startup failure: graph path cannot be created because its parent is a regular file`, `tests/desktop/client.spec.ts:207`), а сама задача предписывает нулевой прогон считать провалом селектора. Фактически проверялось другим селектором — `evidence/implementation-run-2026-10-10.md:44` цитирует `pnpm test:desktop -g &quot;graph path cannot be created&quot;`; забуканный критерий этому не соответствует.
> 5. `tasks.md` 5.5 — адрес строки более ложен: «the packaged spec at `tests/desktop/client.spec.ts:320` copies `dist/releases/Tessera-win32-x64`»; измерено — этот спек на :335 (сдвиг на 8 строк из-за вставки 3.3 на :207). Проверенные чтением адреса `:10`, `:199`, `:203` истинны, `playwright.electron.config.ts` globalSetup действительно не имеет (единственная строка конфига: `testDir`, `workers: 1`, `reporter: 'list'`).
>
> advisories:
> - `deploy/probe-sberos-linux.sh` оставлен в карте, но группа 1 исполняет его на ноутбуке; если прогон вскроет дефект самого опросника, его правка снова упрётся в stale fingerprint (D6 это не покрывает). Стоит зафиксировать заранее.
> - D6/задачи пишут команду как `--platform linux --arch x64`, а `docs/DESKTOP.md:15` — как позиционный `node scripts/package-desktop.mjs linux-x64`; обе формы реализация принимает (`scripts/package-desktop.mjs:16-20`), но в артефактах две формулировки одной команды.
> - Задаче 8.5 достаточно проверить `--audit`; полезно добавить после флипа `--pre`/пересъём по правилу `docs/PHASE-QUALITY-GATES.md:98`, иначе stale-запись `CURRENT_PHASE.md` всплывёт только на POST.
> - `evidence/operator-decisions-2026-10-10.md` (финальный абзац «Planning-only so far … Nothing in `apps/**`, `packages/**` or `scripts/**` differs from `BASE_COMMIT») точечно-датирован и был верен на чекпойнте, но сейчас читается как ложный; ссылка на раскрытие реализации не помешала бы. Санкционирующая цитата «Ремонт в объёме + свежий PRE (рекомендую)» забронирована в `pre-review-attempts.md` — как D6 и обещает, здесь корректно.
>
> Что проверено измерением
> - `node scripts/phase-quality-gate.mjs --audit` → `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k` + `GATE_STATUS: PASS` (exit 0).
> - `node scripts/phase-quality-gate.mjs --pre` → `GATE_STATUS: FAIL` с семью находками `stale fingerprint for`: `openspec/.../design.md`, `openspec/.../tasks.md`, `openspec/.../evidence/pre-review-attempts.md`, `docs/DESKTOP.md`, `docs/DEPLOY-PORTABLE.md`, `docs/phase-control/CURRENT_PHASE.md`, `scripts/package-desktop.mjs` — единственные находки, т.е. ремонтируемый дефект подтверждён дословно.
> - node: sha256 всех 14 записей карты (MAP_ENTRIES=14) и sha256 blob'ов `git show 3afddf531f887c7ddf7c10cc38f1b9ad47450009:<path>` — совпали с забуканными значениями для всех трёх путей: `scripts/package-desktop.mjs` 1628 B `39853f38…`, `docs/DESKTOP.md` 5956 B `b535c580…`, `docs/DEPLOY-PORTABLE.md` 8510 B `42bec7ba…` (blob'ы LF, поэтому сравнение с рабочим деревом 2733/6315/8617 B корректно даёт «изменено»). Хеш-доказательство Git истинно.
> - Чтение/grep: `scripts/phase-quality-gate.mjs:132/156/224/229`, `docs/PHASE-QUALITY-GATES.md:94` (цитата про recomputes/stale FAIL именно на 94) и `:98` (ordering rule), `package.json` (`verify` = boundaries && specs && phase-gate && typecheck && test; `test:bdd`/`test:desktop`/`test:e2e` — cucumber/Playwright CLI, `--tags`/`--format`/`--workers`/`--retries`/`-g` поддерживает), `check-boundaries.mjs:31` = «Architecture boundaries: OK», `check-specs.mjs:31` = «Specs: OK (N capabilities)».
> - Честность: `docs/DESKTOP.md:13` сохраняет «Only Windows x64 is qualified here» и добавляет «nothing here claims a second qualified platform»; `docs/DEPLOY-SBEROS.md:135-137` «Executed on Linux / Nothing yet.» + `:143` «Not executed on Linux (documented, not proven)»; grep по `deploy/` не нашёл `--no-sandbox`/`--no-zygote` ни в одном лончере; `evidence/` не содержит `host-probe-*.txt`/`sandbox-branch.md`/`run-*.md` (отчёт оператора не получен, плановые артефакты); манифест-даджест `894f064fbb8454ea74ac9b572edb1aa8402654b471ca6c8121cd463ad1733c1f` реально стоит в `windows-baseline-manifest.md:14,30`. Четыре тега `@portable` в фиче есть. Листинг `.tar.gz` и сборочные прогоны — unverifiable-read-only.
>
> Самоаттестация: явная строка-метка модели моей сессии мне не показана; единственный честный сигнал — конфигурация этого хоста (Qwen-класс). Поэтому записываю без повышения ровно REVIEW_MODEL-пол: Qwen3.8-Flash-Next-262k → tier 2 по маппингу гейта (`modelTier`: подстрока `qwen` → 2), сравнение в гейте через `>=`; tier 3/4 не заявляю. Подлинность бэкенда из собственной (тем более read-only) сессии аттестовать нельзя — это метаданные доказательства, а не разрешение ослаблять гейт.

### Repair of each mustFix (no criterion weakened)

| mustFix | Ремонт | Измеренная проверка |
| --- | --- | --- |
| 1 | Ложное утверждение удалено из D6 целиком; вместо него — запрет таким утверждения быть и узкое, проверяемое: значения снимаются машинно после последней правки планинг-сета и с этого момента не меняются, кроме двух записей стоячего правила. Дайджесты трёх исключённых файлов вынесены из `design.md` в эту таблицу, потому что файл не может отпечатывать собственный дайджест | Перечитывание D6 после правки; `node scripts/phase-quality-gate.mjs --pre` больше не содержит находки по `design.md` после пересъёма (фиксируется в букинге попытки 7) |
| 2 | Счётки приведены к одному реальному множеству: 14 всего, 4 STALE / 10 MATCH на момент замера, 11 остаются после трёх исключений; в задаче 8.4 «ten» заменено на «eleven» | `MAP_ENTRIES=14` (реально измерено ревьюером и повторено здесь); текст 8.1/8.4 перечитан |
| 3 | Файл остаётся в карте при явно порядка: вердикты дописываются ДО снятия отпечатков (как попытки 1–5), после букинга файл не правится; при будущей необходимости правки — исключающий шаг D6, а не правка дайджеста. Обязывающая фраза заменена этим абзацем | Предыдущая фраза-обещание удалена (её больше нет в файле); D6 следствие 2 |
| 4 | Критерий не ослаблен: вместо `-g "unwritable"` → другой селектор, заголовок спекта дополнен словом `unwritable` (`startup failure: graph path cannot be created because its parent is a regular file (unwritable location)`), прежняя подстрока сохранена, поэтому проводка BDD не тронута | `pnpm test:desktop -g "unwritable"` → `Running 1 test using 1 worker`, `1 passed (5.9s)` (`dist/mf4-grep.log`); тег-гейт `@portable` перепрогоняется тем же составом |
| 5 | Цитата адреса обновлена на измеренную (`client.spec.ts:335`), с явной причиной сдвига (вставка спекта 3.3 на `:207`) и указанием, что обновлён адрес, а не критерий | `grep` по `Tessera-win32-x64` даёт строку 335 (`cpSync(resolve('dist/releases/Tessera-win32-x64'), …)`), спек на `:333` |

Advisories приняты к учёту: следствие 3 в D6 закрепляет, что исполнение замороженного файла не является его правкой (`deploy/probe-sberos-linux.sh`); задача 8.5 дополнена проверкой `--pre` после флипа по правилу `docs/PHASE-QUALITY-GATES.md:98`; `evidence/operator-decisions-2026-10-10.md` получил пометку «Point-in-time snapshot» с указателем на раскрытие реализации и Decision 3 с санкционирующей цитатой; расхождение формы команды (`--platform linux --arch x64` против позиционной `linux-x64`) устранено в `docs/DESKTOP.md` в пользу канонической флаговой формы, зафиксированной в задачах.

## Attempt 7 — booking of the corrected planning set (PRE PASS)

Seventh fresh read-only pass, called after all five attempt-6 mustFix were repaired and before any fingerprint of the
corrected map existed. The reviewer was told the implementation already exists in the working tree (`deploy/Tessera.sh`,
the packaging parameterization, the new specs, the two deployment documents) and that its subject is the corrected
planning set and the corrected freeze rule, not approval of that code. It was also told to expect
`node scripts/phase-quality-gate.mjs --pre` to answer **FAIL** at the moment it ran — the still-booked attempt-5 report
is what the gate reads, and seven of its fourteen entries are stale for two known reasons (three paths the corrected map
excludes, four paths the repair and the standing flip rule rewrite). Per design D6 consequence 2 this verdict is
appended here **before** any digest is captured, and this file is not edited after the booking that follows.

### Attempt 7 verdict, verbatim from the fresh read-only session

> VERDICT: PRE PASS
>
> mustFix: (none)
>
> advisories:
> 1. `tasks.md` 8.1 приводит «four `STALE` and ten `MATCH` out of fourteen» без временнóго маркера; повтор того же замера сегодня даёт 7 STALE / 7 MATCH (измерено мной). D6 обрамляет это «Recorded during the booking pass», а таблица ремонта — «на момент замера», поэтому ложным утверждение не является; пометка «at booking time» убрала бы двусмысленность.
> 2. Букинг попытки 7 перезапишет канонический путь `evidence/pre-implementation-gate.json`, где сейчас лежит забуканный PASS попытки 5 (гейт читает только этот путь). Стоит сначала сохранить отчёт попытки 5 отдельным файлом (прецедент `*-attempt1-fail.md`) и добавить её в `priorAttempts` — сейчас там только 1–4.
> 3. `evidence/implementation-run-2026-10-10.md:43` цитирует заголовок спекта до переименования (без «(unwritable location)») — датированный транскрипт, селектор в нём остаётся истинным, но одна аддендум-строка сняла бы вопрос.
> 4. Плановые артефакты группы 1 по-прежнему отсутствуют (`host-probe-*.txt`, `sandbox-branch.md`) — соответствует ожиданию; ни один документ ветку не называет.
>
> Что проверено измерением
> 1. **mustFix 1.** `design.md` D6 следствие 1 читается как запрет («No equality claim against attempt 5 for surviving entries») + узкое утверждение про машинный съём после последней правки. grep по планинг-сету (`still match|attempt-5 values|measurement confirms`) даёт только цитаты отвергнутой формулировки (verdict 6-й попытки, задачи 8.1/8.4) и утверждение о `BASE_COMMIT`-блобах. Оно истинно — пересчитал: `git show 3afddf5:<path>` → sha256 `39853f38…` (1628 B), `b535c580…` (5956 B), `42bec7ba…` (8510 B), побайтово равны значениям attempts 5 в карте. В `CURRENT_PHASE.md` фраз о равенстве текущих дайджестов забуканным нет (grep — нет совпадений).
> 2. **mustFix 2.** `Object.keys(reviewedArtifacts).length` = **14**; минус три исключения (`scripts/package-desktop.mjs`, `docs/DESKTOP.md`, `docs/DEPLOY-PORTABLE.md`) = **KEEP_COUNT=11**; имена из D6 («eleven entries stay …») совпали с этим множеством один-к-одному, включая `scripts/build-desktop.mjs` и `docs/phase-control/CURRENT_PHASE.md`. Замер KEEP/STALE сейчас: STALE ровно 4 из 11 (`design.md`, `tasks.md`, `evidence/pre-review-attempts.md`, `CURRENT_PHASE.md`) — ровно как утверждает следствие 1. `4+10=14` в 8.1 и «**eleven** remaining entries» в 8.4 — проверено чтением.
> 3. **mustFix 3.** Обязывающая фраза удалена: grep `nothing is booked in advance|Verdict is appended below verbatim once` по всем *.md — нет совпадений; порядок «вердикт → отпечатки» зафиксирован в следствии 2, следствие 3 про `deploy/probe-sberos-linux.sh` присутствует. Перебрал незакрытые задачи на объекты правки: 1.1–1.3 → `evidence/host-probe-<date>.txt`, `evidence/sandbox-branch.md`; 6.1–6.4 → `evidence/run-<date>.md`, `docs/VERIFICATION-LEDGER.md`, `docs/DEPLOY-SBEROS.md`; 6.5 → те же два документа; 7.1 → новый POST-отчёт + флипаемая запись контроля; 7.2 → `openspec/specs/desktop-cli-runtime/**` и перенос в archive (после `phase:post`, precedent «archived reports keep pre-archive paths»); 8.4 → `evidence/pre-implementation-gate.json`; 8.5 → `tasks.md` + `CURRENT_PHASE.md` (стоячее правило). Ни одна не называет файлом правки ни одну из одиннадцати замороженных записей.
> 4. **mustFix 4.** Выполнил `pnpm test:desktop -g "unwritable"` → `Running 1 test using 1 worker`, `ok 1 tests\desktop\client.spec.ts:207:1 › startup failure: graph path cannot be created because its parent is a regular file (unwritable location) (1.6s)`, `1 passed (4.5s)`, exit 0 — ровно один спек, не ноль. Прежняя подстрока сохранена в заголовке, поэтому BDD-проводка цела: `tests/bdd/features/desktop-cli-runtime.feature:86` вызывает `--grep "graph path cannot be created"`, а `tests/bdd/steps/portable-desktop.steps.ts:114,117` assert `/Running 1 test/` (пустой прогон не позеленит). Тегов `@portable` в фиче ровно 4 (:65,:72,:77,:83). Провенанс-лог `dist/mf4-grep.log` из таблицы ремонта существует.
> 5. **mustFix 5.** Чтением подтверждены все четыре адреса: `client.spec.ts:10` — лонч `dist/desktop/main.mjs`; `:199` — спек `startup failure: unavailable graph…`; `:203` — его пин `'Не сохранено'` (`:204` — `finally`); `:335` — `cpSync(resolve('dist/releases/Tessera-win32-x64'), install, …)` внутри спека `packaged:` (:333). Ложных цитат нет. Дополнительно: объявлений `test(` в `tests/desktop` — 25 (24 + новый), т.е. скоуп-оценка 5.5 верна.
> 6. **Тот же класс ошибки?** Нет. Ссылки гейта перепроверены: `phase-quality-gate.mjs:132/156/224/229`, `docs/PHASE-QUALITY-GATES.md:94` (про recomputes/stale FAIL) и `:98` (ordering rule, на которую ссылается 8.5). Счётчики арифметически сходятся (14=4+10; 14−3=11; 149/635 в `implementation-run` = baseline 145/619 + 4 сценария/16 шагов из `bdd-baseline.md`). Новых утверждений «измерено» без замера не нашёл; несуществующих файлов, кроме плановых артефактов группы 1/6, артефакты не цитируют (`dist/mf4-grep.log` есть).
> 7. **Честность квалификации.** `docs/DESKTOP.md:13` сохраняет «Only Windows x64 is qualified here»; :15 каноническая флаговая форма команды, :17 честно помечает позиционную (`linux-x64`) как принимаемую — реализация действительно так и делает (`scripts/package-desktop.mjs:18-21`). `docs/DEPLOY-SBEROS.md` :134-137 «Executed on Linux / Nothing yet.» + отдельный список «Not executed on Linux (documented, not proven)». grep по `deploy/**`: ни `--no-sandbox`, ни `--no-zygote`, ни opt-out-переменной (совпадений по `sandbox` вообще нет); опросник при этом печатает `unshare -Ur: OK|BLOCKED` (:18), `OK/MISS $lib` (:26), `EXEC_BLOCKED` (:36) — критерий 1.1 выполним. `docs/VERIFICATION-LEDGER.md:338`: «SberOS Linux x86_64 is not qualified and nothing in this carrier qualifies it».
> 8. **Гейты (дословно).** `node scripts/phase-quality-gate.mjs --audit`: `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k` / `GATE_STATUS: PASS` (exit 0). `node scripts/phase-quality-gate.mjs --pre`: `GATE_STATUS: FAIL` + 7 находок `stale fingerprint for`: `…/design.md`, `…/tasks.md`, `…/evidence/pre-review-attempts.md`, `docs/DESKTOP.md`, `docs/DEPLOY-PORTABLE.md`, `docs/phase-control/CURRENT_PHASE.md`, `scripts/package-desktop.mjs` (exit 1). Все семь объясняются старым отчётом попытки 5: три — исключаются из новой карты, четыре — правятся самим ремонтом/флипом; находок другого класса (missing report, model, scope drift, change does not exist) нет, `git status` целиком в пределах двух scope-секций.
>
> Самоаттестация идентичности: явной строки-метки модели моей сессии мне не показано; единственный честный сигнал — конфигурация этого хоста и поле `REVIEW_MODEL: Qwen3.8-Flash-Next-262k`. Записываю без повышения ровно этот класс: Qwen-класс → **tier 2** по маппингу гейта (`modelTier`: подстрока `qwen` → 2, сравнение `>=`); tier 3/4 не заявляю. Подлинность бэкенда из собственной (тем более read-only) сессии аттестовать нельзя — это метаданные доказательства, а не основание ослаблять гейт.

### Disposition of the four advisories (all folded in before fingerprints were taken)

1. **Applied.** `tasks.md` 8.1 теперь читается как «…out of fourteen**, measured at booking time (a repeat of the same
   measurement after the repair lands counts differently, by design — see design D6 consequence 1)». Двусмысленность,
   на которую указал ревьюер, снята прямо в формулировке критерия; сам замер и его числа не изменены.
2. **Applied.** Отчёт попытки №5 сохранён байт-в-байт в
   `openspec/changes/add-sberos-portable-desktop/evidence/pre-implementation-gate-attempt5-pass.md` машинным прогоном
   (`node dist/book-attempt5-archive.mjs`); SHA-256 скопированных байтов
   `29842be100edaf8fe27ba86b7a0203f16b7a92083deb6bd0a1856b94b8c718cc`, `reviewAttempt=5`, `gateStatus=PASS`,
   `entries=14` — пересчитаны из того же объекта, ручного переноса строк нет. Попытка №5 добавлена в `priorAttempts`
   нового отчёта рядом с 1–4 и 6.
3. **Applied.** В `evidence/implementation-run-2026-10-10.md` §1 добавлена аддендум-строка: транскрипт датированный,
   заголовок спекта там оставлен дословно до переименования, а использованный в нём селектор
   `-g "graph path cannot be created"` остаётся истинным, потому что эта подстрока в текущем заголовке сохранилась.
4. **No action.** Ревьюер подтвердил ожидание: артефакты группы 1 отсутствуют, потому что probe-отчёт с ноутбука ещё не
   получен, и ни один документ не называет ветку A/B/C. Это состояние квалификации, а не дефект.

Отпечатки одиннадцати оставшихся записей снимаются машинным прогоном сразу после этой дописки; попытка №7 не добавила
ни одного mustFix и, соответственно, седьмой формы класса дефектов — наоборот, она независимо переизмерила каждую из
пяти правок попытки №6, включая повторный запуск селектора 3.3.

## Recurring defect class across the six passes

All five failures were criteria defects rather than substance defects: a path or command taken from memory instead of
from a measurement, in five different shapes (package layout, build inputs, filter semantics, a line number, and a
recursive search whose own justification file matched). The recorded countermeasure, restated in the control record, is
that every path and command named in an exit criterion is executed or inspected on this host at the moment the
criterion is written. The sixth pass adds a sixth shape of the same class, one no test can catch because it lives in
the control record rather than in the code: an exit criterion that fingerprints a file the same carrier orders edited.
Countermeasure, stated precisely because the obvious version of it is wrong: before a PRE map is fingerprinted, each
candidate path is tested against **the tasks of that carrier** — anything a task names as an edit target (plus the two
entries the standing re-measure rule already covers) stays out of the freeze. Testing against the scope sections alone
would be wrong in the other direction: `IMPLEMENTATION_SCOPE` admits `openspec/changes/<carrier>/**` wholesale, so a
scope-membership rule would disqualify the proposal, design, tasks and delta spec — the exact artifacts being reviewed —
and leave a map that the gate rejects as empty (`scripts/phase-quality-gate.mjs:156` requires at least one fingerprinted
artifact). The workable distinction is task-named edit versus mere permission to edit, and it is written into design D6.

Attempt 6 also shows the countermeasure failing in its own authorship: the repair text contained a fresh claim of the
same kind («measurement confirms all of them still match»), untrue the moment the repair edited a fingerprinted file, and
a selector criterion copied from a spec title that did not contain the pattern it named. Both were caught by the
reviewer, not by any command — which is why the fifth line of defense exists and why the seventh pass is a separate fresh
read-only session rather than a re-reading by the session that wrote the defect.
