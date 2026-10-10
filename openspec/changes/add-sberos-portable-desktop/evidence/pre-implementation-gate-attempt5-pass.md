# PRE gate report — attempt 5 (PRE PASS), retained verbatim

Сохранён отдельным файлом 2026-10-10 перед перезаписью канонического пути
`evidence/pre-implementation-gate.json` отчётом попытки №7: гейт читает только канонический путь, поэтому PASS
попытки №5 иначе пропал бы из репозитория (прецедент — `pre-implementation-gate-attempt1-fail.md` и
`pre-implementation-gate-attempt2-pass.md` в архивных носителях). Блок ниже — байт-в-байт содержимое
`evidence/pre-implementation-gate.json` на момент копирования; снят и записан машинным прогоном
(`node dist/book-attempt5-archive.mjs`), ни одна шестнадцатеричная строка не переносилась вручную.

SHA-256 скопированных байтов: `29842be100edaf8fe27ba86b7a0203f16b7a92083deb6bd0a1856b94b8c718cc`
reviewAttempt: `5`, gateStatus: `PASS`,
записей в `reviewedArtifacts`: `14` (пересчитано машинно из того же объекта).

Основание вытеснения: карта `reviewedArtifacts` попытки №5 отпечатывала три файла, которые задачи этого носителя
(4.2/4.6/4.7) обязаны править, из-за чего `pnpm phase:post` не мог позеленеть (design D6, попытка №6). Сам вердикт
остаётся в силе как выданный; здесь ничего не правилось — файл только скопирован.

```json
{
  "gateStatus": "PASS",
  "changeName": "add-sberos-portable-desktop",
  "phase": "11",
  "reviewerContext": "fresh-read-only",
  "reviewAttempt": 5,
  "priorAttempts": [
    {
      "attempt": 1,
      "verdict": "PRE FAIL",
      "mustFix": 4,
      "report": "openspec/changes/add-sberos-portable-desktop/evidence/pre-review-attempts.md"
    },
    {
      "attempt": 2,
      "verdict": "PRE FAIL",
      "mustFix": 2,
      "report": "openspec/changes/add-sberos-portable-desktop/evidence/pre-review-attempts.md"
    },
    {
      "attempt": 3,
      "verdict": "PRE FAIL",
      "mustFix": 1,
      "report": "openspec/changes/add-sberos-portable-desktop/evidence/pre-review-attempts.md"
    },
    {
      "attempt": 4,
      "verdict": "PRE FAIL",
      "mustFix": 1,
      "report": "openspec/changes/add-sberos-portable-desktop/evidence/pre-review-attempts.md"
    }
  ],
  "reviewSession": "Свежая отдельная read-only PRE-сессия (попытка №5), делегированный ревьюер без истории реализующей сессии и без истории четырёх предыдущих ревью; вызвана после ремонта планинг-сета по попыткам №1–№4 и до любой production-правки. Ревьюер работал только на чтение: ни создания/правок/удаления файлов, ни mutating git-команд, ни сборки/упаковки (ничего, что пишет в dist/), ни тестовых наборов в его сессии не выполнялось. На момент ревью evidence/pre-implementation-gate.json отсутствовал: PASS заранее не бронировался, fail-closed замер pnpm phase:pre дал ровно одну находку missing pre review report (транскрипт зафиксирован в комментарии PHASE_STATUS контрольной записи). Отчёты попыток №1–№4 ревьюеру переданы как данные для независимой оценки, а не как основание для принятия.",
  "reviewerModel": "Ревьюер аттестует только собственный класс и только в пределах подтверждаемого изнутри своей сессии: записанный пол ревью фазы 11 (REVIEW_MODEL) — Qwen3.8-Flash-Next-262k, то есть tier 2 по маппингу гейта (modelTier: подстрока qwen → 2), сравнение тинов в гейте идёт через >=. Ревьюер заявил, что метку интерфейса своей сессии он читает как Qwen-класс, что подлинность бэкенда из read-only контекста аттестовать нельзя, и что более высокий класс (tier 3/4) он не заявляет — берёт ровно записанный пол без повышения. По operator single-model политике (docs/PHASE-QUALITY-GATES.md, решения 2026-09-29 и 2026-10-08) ревью тем же стеком, что и реализация, допустим при свежем read-only контексте, честной самоаттестации и не ниже записанного пола.",
  "implementationModel": "docs/phase-control/CURRENT_PHASE.md записывает IMPLEMENTATION_MODEL: DeepSeek-V4-Flash-0731-262k (операторское назначение класса для стадии реализации фазы 11). Планинг-артефакты этого носителя написаны и отремонтированы текущей реализующей сессией, которая честно самоаттестуется не выше того же Qwen tier 2, что и ревьюер; подлинность собственного бэкенда изнутри сессии attestовать нельзя, поэтому класс модели для первой production-правки вынесен оператору на handoff-чекпойнте, а не presume. Метка модели — метаданные доказательства, а не разрешение обойти гейт: если аудит потребует повышения, гейт обязан ответить MODEL_SWITCH_REQUIRED.",
  "reviewerVerdict": "PRE PASS",
  "adjudication": [
    "Попытка №1, MF-1 (режимы tar) — CLOSED: design D2 переписан по замеру этого хоста (`tar.exe -tvf` после локальной упаковки показывает `-rw-rw-rw-`, `--mode` не поддерживается, при этом участникам `.exe` бит ставится — показательно `Tessera-win32-x64/Tessera.exe` как `-rwxrwxrwx`); невыполнимая проверка «исполняемый бит в листинге» из задач убрана, вместо неё честная последовательность `chmod -R go-w` + именованный `chmod +x` (main binary, crashpad handler, `chrome-sandbox` при наличии, все `*.so*`, лончер), бронируемая listing'ом в evidence/archive-modes.md и проверяемая исполнением на цели (§6).",
    "Попытка №1, MF-2 (ложно-зелёный BDD-гейт) — CLOSED: селектор переведён на тег `@portable` с обязательной проверкой «ровно четыре выбранных сценария» до чтения статусов, потому что замер дало `0 scenarios` при exit 0 как для `--name`, так и для `--tags`; набор сценариев пересобран (четыре) и каждый теперь имеет проверяющую задачу.",
    "Попытка №1, MF-3 (сценарий без проверяющей задачи) — CLOSED: добавлена задача 3.3 на desktop-контракте `tests/desktop/client.spec.ts` (родитель пути графа — обычный файл → детерминированный отказ создания каталога без прав администратора), с RED-веткой «остановиться, amend + свежий PRE», поскольку обе точки починки вне IMPLEMENTATION_SCOPE.",
    "Попытка №1, MF-4a/4b/4c (предъюринг квалификации, счётчики, объём) — CLOSED: первое предложение MODIFIED больше не объявляет Linux квалифицированным и прямо говорит «qualifies nothing by itself»; задача 4.6 сохраняет фразу «Only Windows x64 is qualified here» пока §6 не забронировал исполненные доказательства, а состояние квалификации бронируется в docs/VERIFICATION-LEDGER.md задачей 6.5 при любом исходе ветки; proposal считает три ADDED-требования и выносит apps/desktop/src/main.ts за объём носителя с явным требованием amend + свежий PRE.",
    "Попытка №2, MF-1 (несуществующий путь пакета и счётчики участников архива) — CLOSED: layout измерен на существующем ZIP (`Tessera-win32-x64/resources/app/web/index.html`, `.../web/assets/*`, плюс элементы-каталоги `drwxrwxrwx`), зафиксирован в design Context и перенесён в задачи 4.3/4.4 со сравнением множеств путей регулярных файлов и манифестом path+SHA-256 вместо побайтового равенства контейнера (архив хранит mtime участников).",
    "Попытка №2, MF-2 (`pnpm build:web` вместо фактических входов десктоп-сьюта) — CLOSED: 5.5 называет `pnpm build:desktop` и `node scripts/package-desktop.mjs` с причинами и адресами (`tests/desktop/client.spec.ts:10`, `:320`, отсутствие globalSetup в `playwright.electron.config.ts`); 4.2 дополнительно бронирует baseline-манифест виндовой упаковки до параметризации, чтобы обратная совместимость проверялась сравнением, а не утверждением.",
    "Попытка №3, MF-1 (off-by-one в ссылке на пин) — CLOSED: задача 3.3 ссылается на `tests/desktop/client.spec.ts:203` (строка с `getByRole('alert')` и `Не сохранено`), проверено чтением файла.",
    "Попытка №4, MF-1 (невыполнимый критерий 4.7) — CLOSED: проверка сузилась до единственного редактируемого файла (`findstr /m /c:\"resources/app/dist/desktop/web\" docs\\DEPLOY-PORTABLE.md`), а рекурсивный поиск по docs объявлен не критерием, потому что сама контрольная запись цитирует ложный путь трижды как доказательство; контрольная запись исправлена и в том месте, где прежде ошибочно утверждала единственное вхождение.",
    "Попытка №5 — PRE PASS, mustFix пусто. Восемь из девяти advisories сложены в артефакты до снятия отпечатков (каждый — названный ремонт самого ревьюера); девятый оставлен реализации: расхождение виндового манифеста между прогонами packager бронируется как evidence, а не снимается ослаблением критерия."
  ],
  "mustFix": [],
  "nonCriticalFindingsToRecordInEvidence": [
    "Recurring defect class: все четыре отказа были дефектами критериев, а не содержания — путь или семантика команды, взятые по памяти (layout пакета, входы сьюта, поведение фильтров, номер строки, рекурсивный поиск, который матчит собственное обоснование). Контрмера записана в контрольную запись: каждый путь и каждая команда, по которым формулируется выходной критерий, исполняются или осматриваются на этом хосте в момент формулировки.",
    "Задача 4.2: если манифест виндовой упаковки разойдётся между прогонами packager (например из-за redit-метаданных Tessera.exe), расхождение бронируется в evidence/windows-baseline-manifest.md как факт среды, а критерий равенства манифеста не ослабляется.",
    "Задача 5.4 считает арифметику только от свежезамеренного evidence/bdd-baseline.md: в docs/VERIFICATION-LEDGER.md живут два разных исторических числа (142/613 и 145/619) и ни одно из них не является базой этого носителя.",
    "Задача 4.3: если закреплённый linux-архив Electron не скачается в этой среде, это бронируется как environment blocker в evidence/archive-modes.md, а artifact не подделывается.",
    "Песочница: сценарий «Hardened host without a usable sandbox» применим только на ветке C probe; на ветках A/B требование об изоляции опирается на якорь доказательства из 6.5 (строка `unshare -Ur:` плюс наблюдаемое дерево процессов), который обязан быть забронирован.",
    "Квалификация SberOS остаётся недоказанной до §6: ни один документ не называет Linux квалифицированным, состояние фиксируется в docs/VERIFICATION-LEDGER.md задачей 6.5 при любом исходе.",
    "Probe-отчёт с ноутбука оператора ещё не получен; он определяет только ветку квалификации (A/B/C) и не блокирует реализацию §2–§5.",
    "Отчёты попыток после букинга не правятся: evidence/pre-review-attempts.md остаётся неизменным, основанием перехода считается этот отчёт попытки №5."
  ],
  "preconditions": [
    "Единственный владелец изменяемого состояния графа остаётся graph worker: перенос TESSERA_USER_DATA/TESSERA_GRAPH_PATH меняет лишь то, какой файл откроет node:sqlite при старте, вторая точка записи не появляется, UI-сторы не получают права на запись, транзакционная последовательность renderer → POST /local/editor → worker → одна SQLite-транзакция с монотонным revision не расширяется.",
    "Ни один поставляемый артефакт не отключает процессную изоляцию: `--no-sandbox` и любые его эквиваленты (включая opt-in переменные окружения) запрещены требованием и закреплены задачей 3.2; при отсутствии песочницы ответственность за отказ лежит на диагностике Chromium, а не на молчаливом обходе.",
    "Лончер инертен по части песочницы (design D3): он экспортирует переменные только если вызывающий их не задал, резолвит пути от собственного каталога, отказывает сообщением с ожидаемым путём и ненулевым кодом при отсутствии каталога рантайма и исполняет бинарь через exec с пробросом аргументов; самодельной sandbox-preflight проверки в нём нет намеренно.",
    "Одна сборка рендерера питает обе цели: 4.4 обязана собрать dist/desktop один раз и упаковать обе цели без пересборки между ними, сравнение — манифест path+SHA-256 против фактического расположения ресурсов `<package>/resources/app/web`.",
    "Никаких изменений поверхности команд, wire-формата, схемы SQLite, semantics queries, sync и plugin-контрактов; никаких новых мутаций, новых write-путей и новых ролей. Совместимость L0–L8 не затрагивается, upstream-execution доказательств не производится, docs/COMPATIBILITY-MATRIX.md не меняется; единственный разрешённый падёж — UPSTREAM_PARSER_ORACLE_MISSING.",
    "Запрещённые направления зависимостей остаются закрытыми: apps/** по-прежнему не импортирует graph-db напрямую, domain-пакеты не тянут React/Electron/SQLite-драйверы, пакеты не лезут в чужие private src/*; scripts/* остаётся dev-only инструментом, deploy/* — инертными ассетами, переносимыми на цель.",
    "Расширения объёма запрещены молча: правки apps/desktop/src/main.ts и scripts/build-desktop.mjs вне IMPLEMENTATION_SCOPE, и появление такой необходимости означает остановку, правку design и новую PRE-сессию, а не тихое расширение scope; единственное ранее зарегистрированное расширение — docs/DEPLOY-PORTABLE.md для одной фразы о пути внутри пакета (задача 4.7).",
    "Ни один проверяющий прогон не может позеленеть, ничего не выполнив: тег-гейт обязан подтвердить ровно четыре выбранных сценария, десктоп-прогон — ровно один спек на селекторе 3.3, отсутствие POSIX-шелла объявлено падением теста, а не skip, и нулевой прогон считается провалом селектора.",
    "Квалификация цели доказывается только исполнением: последовательность chmod, запуск через `sh Tessera.sh`, **Файл → Расположение данных**, восстановление после перезапуска и замены рантайма бронируются в evidence, а§6 обязан оставить в DEPLOY-SBEROS.md два отдельных раздела — исполненное на Linux и не исполненное."
  ],
  "verificationNotExecuted": "Ревьюер сознательно не запускал vitest/playwright/cucumber-наборы, build, package:desktop, typecheck, pnpm verify и режим --post; базовые счётчики приняты как забуканные в контрольной записи (npx openspec validate --all --strict = Totals: 23 passed, 0 failed (23 items); node scripts/phase-quality-gate.mjs --audit = GATE_STATUS: PASS с MODEL_RECOMMENDATION implementation=DeepSeek-V4-Flash-0731-262k, test/fix=Qwen3.8-Flash-Next-262k, review=Qwen3.8-Flash-Next-262k; pnpm check:specs = Specs: OK (21 capabilities); pnpm check:boundaries = Architecture boundaries: OK) и подлежат пересъёмке в §2–§5 носителя. Измерения, требующие записи на диск (листинг свеzego .tar.gz этого хоста), ревьюер отметил как unverifiable-read-only; косвенно их подтверждает существующий ZIP-листинг (у файлов с NTFS-режимами `-rw-rw-rw-`, у `.exe` — `-rwxrwxrwx`). Целевой ноутбук (probe, запуск, chmod, песочница) вообще вне reach ревью.",
  "reviewedArtifacts": {
    "openspec/changes/add-sberos-portable-desktop/proposal.md": "73674f92541f06f3a2b94f8ab1f278d4e00c490f41216b6f8b623c59b6507284",
    "openspec/changes/add-sberos-portable-desktop/design.md": "821a9019a43ec0cd36928406bcdf3d8edb3020cc5387fbe76ee9085e9be54711",
    "openspec/changes/add-sberos-portable-desktop/tasks.md": "da51e29342f0106d58b981f76c1591ba94afa1f8afa9d424db39e00826043533",
    "openspec/changes/add-sberos-portable-desktop/specs/desktop-cli-runtime/spec.md": "2be711e2c05cd598149160419e9b8f376caac6108231bb5f6f668e9f164d126e",
    "openspec/changes/add-sberos-portable-desktop/evidence/pre-review-attempts.md": "6a844b7ba9f88c333d767b98d2677361e747724cdc89af91f23fd41f1afcdfc9",
    "deploy/probe-sberos-linux.sh": "3a0a2d13158b210647c30c4927448c299781c72f50344707031ed4923a3b19f6",
    "deploy/Tessera.cmd": "45b5819fddde1011c8aa8ecce62a9137dfff902662647d7f2e994b3353679fa5",
    ".gitattributes": "6065e7a7d302ed66e383d0c84f4af1346919b0e1b66f19506fc25f3500060b66",
    "docs/DESKTOP.md": "b535c580f4c7e87e2616c0de6f1a102bbfa14638bac6d0c2ef74da7c8e8b6a79",
    "docs/DEPLOY-PORTABLE.md": "42bec7ba3416fc9170dce65897377b082e5dc6d3bdca4e1d102e273a12a72b65",
    "docs/phase-control/CURRENT_PHASE.md": "1e2727033c0a6dc3aa522470f39d7958caa64849cf19723880d0a5b0eba3f00c",
    "scripts/phase-quality-gate.mjs": "15df525bed002a275eaf02124bc6958aa39619c9fe596130dc91b651d1cabe6c",
    "scripts/package-desktop.mjs": "39853f382962194683e2c325527c1fcfe44ec35b8b5b6dc79183127b6c56079c",
    "scripts/build-desktop.mjs": "b8a61dd83dbb269a76cd6b713ecda714f4abf0f23154e7488166555737ada073"
  },
  "fingerprintProvenance": "Значения SHA-256 снимаются машинно (node, crypto createHash sha256 по байтам рабочего дерева) тем же прогоном, который заполняет это поле: ручного переноса шестнадцатеричных строк нет ни одного. Снимаются после последней правки планинг-сета (складывание advisories попытки №5) и до первой production-правки. Разрешённые пост-букинговые правки по стоячему правилу — флип PHASE_STATUS PLANNING → IMPLEMENTATION с записью PRE-lifecycle и тики задач в tasks.md; после них обновляются исключительно SHA-записи docs/phase-control/CURRENT_PHASE.md и tasks.md, а выводы рецензии, mustFix, preconditions и остальные записи карты не изменяются. Стоячее предупреждение проекта: ручное воспроизведение gate-артефактов даёт stale fingerprint и роняет гейт.",
  "bookedAt": "2026-10-10"
}
```
