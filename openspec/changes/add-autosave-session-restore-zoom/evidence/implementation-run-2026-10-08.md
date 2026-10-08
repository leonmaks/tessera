# Implementation run evidence — add-autosave-session-restore-zoom (2026-10-08)

Хроника замеров carrier'а: планинг-якоря, красная базовая линия, зелёные прогоны, соседние suites.
Критичные транскрипты сохраняются внутри файла (не только в volatile %TEMP%) — правило carriers после
POST-ревью fix-rich-save-boundary-and-layout.

## Планинг-якоря и пре-брейк (замерены при планировании, HEAD 0b28a6f; перепроверено PRE-ревью #1)

- Close flow: `apps/desktop/src/main.ts` `requestClose()` показывает save/cancel/discard `showMessageBox`
  (диалог :40). Микродрифт номеров в замороженном proposal/design (PRE-ревью #1, nonCritical #1):
  фактически `requestClose` :32-48 (не 35-49), `replySchema` :18 (не 17), `new BrowserWindow` :78 (не 83),
  zoom-роли меню :92 (не 96); точны :40 и `packages/desktop-cli-runtime/src/desktop-policy.ts:7-11`.
  Файлы планинга не правились ради номеров (байт-идентичность объекта ревью); корректура здесь.
- Зелёная база electron close: после `pnpm build:desktop`
  `pnpm exec playwright test --config playwright.electron.config.ts -g "close"` → `3 passed (18.2s)`
  (tests/desktop/client.spec.ts :70, :100, :149) — измерено PRE-ревью #1.
- Единственный localStorage-ключ во всём apps/**: `tessera.collapsed`; `zoomFactor`/`setVisualZoomLevelLimits`/
  window.json/settings/session storage отсутствуют; baseline upstream PINNED `be800f17`.

## Гейт-замеры handoff-фазы

- `node scripts/phase-quality-gate.mjs --audit` → `GATE_STATUS: PASS`,
  `MODEL_RECOMMENDATION: implementation=DeepSeek-V4-Flash-0731-262k; test/fix=Qwen3.8-Flash-Next-262k; review=Qwen3.8-Flash-Next-262k`.
- `node scripts/phase-quality-gate.mjs --pre` до букинга отчёта → `GATE_STATUS: FAIL` c ровно одной находкой
  `FAIL openspec/changes/add-autosave-session-restore-zoom/evidence/pre-implementation-gate.json: missing pre
  review report` (fail-closed доказан в PRE-ревью #1 и повторно после amend-коммита 1e62ace).
- `pnpm exec openspec validate --all --strict` → `Totals: 23 passed, 0 failed (23 items)` (до и после amend);
  `openspec status --change add-autosave-session-restore-zoom` → 4/4.

## PRE-ревью #1 (свежий read-only, честная tier-2 самоаттестация): вердикт PRE FAIL

- mustFix 1 — мейн editor-ui спецификация («A rejected block save is reported with its reason»,
  openspec/specs/editor-ui/spec.md ~:156-167) содержала «The save/cancel/discard close choice remains
  available unchanged» и шаг «and chooses to save»; после sync она противоречила бы dialog-free close.
  Закрыт коммитом 1e62ace: дельта содержит `## MODIFIED Requirements` этого требования с сохранением
  заголовка единственного сценария «Rejected commit is not a silent refusal to close»; счётчики
  (proposal Impact, tasks 5.6, комментарий control-рекорда) приведены к desktop-cli-runtime 1 MODIFIED +
  2 ADDED; editor-ui 1 MODIFIED + 1 ADDED.
- mustFix 2 — tasks §1.6 не перечислял всех потребителей удаляемого `closeDecision`: закрыто тем же
  коммитом, перечислены tests/unit/desktop-lifecycle.test.ts:13-18, Scenario Outline «Closing cannot
  silently lose a draft» (electron-desktop.feature) и electron-desktop.steps.ts:34 (spawn `-g close:`),
  с диспозициями и инвариантом префикса заголовков `close:`.
- Folded nonCritical: клавиатурный зум Ctrl++/Ctrl+-/Ctrl+0 добавлен в красный 1.4; quota round-trip на
  pagehide — в 2.3. NonCritical #4 (follow-on CONTROL-carrier про implementation-tier) зарегистрирован
  для будущего операторского handoff — вне scope этого carrier'а.

## §0 PRE букинг и флип (после PRE-ревью #2)

- PRE-ревью #2 (свежая read-only сессия, честная tier-2 самоаттестация Qwen-class): вердикт **PRE PASS**,
  mustFix пусто; закрытие обоих mustFix attempt #1 подтверждено diffs (`git show 1e62ace`), cross-check
  гипотетического sync (вне двух модифицируемых мейн-требований носителей снятого close-контракта не
  осталось), green close-база перемерена freshly: `3 passed (16.6s)`.
- Отчёт забронирован: `evidence/pre-implementation-gate.json` (reviewedArtifacts — пересчитанные node crypto
  отпечатки amended-набора 1e62ace + CURRENT_PHASE.md/tasks.md по правилу буккинга).
- Порядок гейта (измерено): `pnpm phase:pre` требует `PHASE_STATUS=PLANNING` — первый прогон после
  преждевременного флика дал `FAIL docs/phase-control/CURRENT_PHASE.md: PRE gate requires
  PHASE_STATUS=PLANNING`; статус возвращён к PLANNING, повторный прогон:
  `pnpm phase:pre` → `GATE_STATUS: PASS`; `pnpm check:phase-gate` → `GATE_STATUS: PASS` (и до, и после
  финального флика).
- Флип `PHASE_STATUS: IMPLEMENTATION` выполнен после PASS; в отчёте обновлены исключительно SHA-записи
  CURRENT_PHASE.md (`b78f5fd4…`) и tasks.md (`b5a6ff1d…`, чекбоксы 0.1/0.2) — выводы/прекондишены не тронуты.

## §1 Красная базовая линия

(заполняется по ходу прогонов)

## §2 Зелёные прогоны D1–D5

(заполняется)

## §3 Соседние suites

(заполняется)
