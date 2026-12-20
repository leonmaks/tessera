# TDD plan — rich-editor-section-01 + rich-editor-section-04

## Status and sequence

Исторический план ниже зафиксирован до PRE; первоначальные снимки сохранены неизменными. После handoff и fresh PRE выполнены BDD/fixtures → семантические RED → минимальная реализация → focused GREEN. Фактические результаты полного exit и двух regression-first POST repairs фиксируются отдельно в evidence/acceptance-shortcut-final.json и review reports; здесь тестовый proof остаётся описанием плана, а не самостоятельным свидетельством выполнения. Полный lifecycle остаётся18/20 до фактических POST и sync/archive.

Обновление от 2026-11-04 охватывает 31 scenario ID: RES01-01…18 и RES04-01…13. Browser-проверки демонстрационного макета не считаются product TDD GREEN. Уточнение контракта: target — paragraph/heading/summary с кареткой; soft wrap и inline hardBreak не являются самостоятельными target. Перед первым production edit нужен новый PRE на UI и узкий codec scope D7.

## First RED

Файл `packages/editor-ui/src/rich-section-extension.test.ts`, проверка загрузки уже допустимого section JSON в текущую реальную editor schema. Тест живёт в editor-ui, где установлен `@tiptap/core` (в корневом node_modules его нет), и импортирует существующие exports, поэтому падение должно быть из-за отсутствия поведения, а не придуманного API/неустановленного mock:

```ts
import {expect, it} from 'vitest';
import {getSchema} from '@tiptap/core';
import {canonicalDocumentToEditor, parseRichDocument} from '@tessera-ts/domain';
import {richBlockExtensions} from './rich-block-editor.js';

it('RES01-03 opens an existing canonical section without losing its body', () => {
  const canonical = parseRichDocument({type: 'doc', schema: 1, content: [
    {type: 'details', content: [
      {type: 'detailsSummary', content: [{type: 'text', text: 'Обоснование'}]},
      {type: 'detailsContent', content: [
        {type: 'paragraph', content: [{type: 'text', text: 'Первый вариант'}]}
      ]}
    ]}
  ]});
  const schema = getSchema(richBlockExtensions());
  const input = canonicalDocumentToEditor(canonical);
  expect(() => schema.nodeFromJSON(input)).not.toThrow();
  expect(schema.nodeFromJSON(input).textContent).toBe('ОбоснованиеПервый вариант');
});
```

Команда: `pnpm test packages/editor-ui/src/rich-section-extension.test.ts --maxWorkers=1`.
Ожидаемый исход до реализации: unknown node type details. Сохранить фактический stderr; если тест падает из-за окружения, это не семантический RED. Если он уже проходит, проверить исходное состояние и выбрать следующий отсутствующий наблюдаемый контракт, а не портить тест.

## Feature04 RED before heading-style implementation

Сначала schema RED в `tests/unit/rich-section-style-codec.test.ts` на существующих codec exports. Опциональный уровень summary сейчас отсутствует в strict known-node schema; тест должен падать из-за отказа принять новый валидный контракт, а не из-за отсутствующего import:

```ts
import {expect, it} from 'vitest';
import {parseRichDocument, richDocumentToString} from '@tessera-ts/domain';

it('RES04-08 retains each summary level independently', () => {
  const section = (title: string, level: number) => ({
    type: 'details',
    content: [
      {type: 'detailsSummary', attrs: {level}, content: [{type: 'text', text: title}]},
      {type: 'detailsContent', content: [{type: 'paragraph', content: []}]}
    ]
  });
  const input = {type: 'doc', schema: 1, content: [section('A', 2), section('B', 3)]};
  const parsed = parseRichDocument(input);
  expect(JSON.parse(richDocumentToString(parsed))).toEqual(input);
});
```

Команда: `pnpm test tests/unit/rich-section-style-codec.test.ts --maxWorkers=1`. Отдельно проверить missing level → ordinary без rewrite; UI ordinary → удаление level; `0`, `7`, `-1`, дробь, строка, null → schema rejection без частичного commit. Сохранить RED до D7 codec edit, затем GREEN на том же ожидаемом результате.

Следующий минимальный observable UI RED: в `tests/e2e/rich-editor-section.spec.ts` найти единственный selector «Стиль текущей строки» внутри существующего верхнего меню, установить caret в title A, выбрать H2 и убедиться, что title B не изменился. Затем добавить RES04-03…13 прежде соответствующих production edits. Не заменять это тестом на наличие CSS-класса или количеством подключённых extensions.

## Caret regression protocol

Постоянная fixture: `tests/fixtures/editor/rich-editor-section-caret-ack.json`. До выбора стиля доказать DOM Selection: block UUID, целевой paragraph/heading/summary, offset6 в `Alpha Beta Gamma`; соседний title и body имеют другие стили. Проверять настоящий pointer/keyboard вход в menu, а не только программную установку select value.

1. Выбрать H2 в верхнем меню, вернуться к тексту и ввести X → ровно `Alpha XBeta Gamma`; focusOffset7 в той же логической цели, остальные subtrees без изменений.
2. Повторить с acknowledgement и неизменённым authoritative snapshot между выбором и вводом. Не должно быть повторного форматирования, editor remount, дополнительных revisions/onDraft или скачка каретки.
3. Повторить с ручным переносом курсора в конец до задержанного ack → `Alpha Beta GammaX`; более новая selection побеждает старый bookmark.
4. Повторить для same-row text selection с сохранением её anchor/head и направления. Multi-row selection недоступна и никогда не форматирует прежний target.
5. Повторить после перехода в другой block/editing pass: устаревший bookmark недоступен, чужой block не меняется. Вложенные графовые UUID/parent/page/order не затрагиваются.

В макете исходная причина сброса была self-echo восстановления состояния. В продуктовом тесте моделировать реальные save/snapshot границы, не включать `window.openai`, demo state signatures или поля host API в production. Эта fixture — обязательная постоянная регрессия для найденного класса дефектов.

## Traceability and precise assertions

| BDD | Слой / файл будущего теста | Что проверять |
|---|---|---|
| RES01-01…02 | unit `packages/editor-ui/src/rich-section-extension.test.ts`; UI `tests/e2e/rich-editor-section.spec.ts` | Insert A,section,B; collapsed caret; disabled reason; unchanged payload on invalid context; no split UUID |
| RES01-03…04 | unit тот же + `tests/fixtures/editor/rich-editor-section-01.json` | schema round-trip; exact marks/hardBreaks; unchanged opaque/legacy subtree; fallback explanation; unsupported paste atomically rejected |
| RES01-05…06 | unit + UI | 0 onDraft/content writes from disclosure; same canonical string, revision, updatedAt/history; three legacy open cases; reading click does not activate editor; local state survives position mapping within mount |
| RES01-07…08 | unit + property `tests/property/rich-editor-section.test.ts` | exact ordered unwrapping; empty-title rule; undo restores section; opaque descendants byte-equivalent |
| RES01-09…10 | contract `tests/unit/rich-editor-section-save.test.ts`; web UI; desktop `tests/desktop/rich-editor-section.spec.ts` | real semantic runtime save/reopen; one operationId/revision/publication per accepted batch; duplicate no-op; shared undo restores prior document |
| RES01-11 | contract + web UI | leaf removal only at settle; autosave alone keeps editing block; nonleaf retained; placeholders absent from text; undo restores identity |
| RES01-12…13 | contract + UI | injected persistence rejection and stale revision; zero partial authority change; full retained draft; explicit retry; foreign document not overwritten |
| RES01-14…16 | real browser + Electron | DOM selection proven before key; exact character/break delta; title/body/control distinct keyboard handling; focus after collapse; trailing text; Backspace/Delete boundary guards |
| RES01-17 | UI Scenario Outline | ordinary page/journal/owned field; sizing/graph child disclosure independence; narrow 480px and zoom; no clipped control in full/editing |
| RES01-18 | contract + candidate contract | plain projection includes hidden text; AST-derived genuine refs only; literal code excluded; controls absent from document |
| RES04-01 | UI `tests/e2e/rich-editor-section.spec.ts` | один selector в существующем верхнем menu; ordinary и H1…H6; нет per-section/global selector |
| RES04-02…03 | editor unit `packages/editor-ui/src/rich-section-style.test.ts`; UI + property | A=H2/B=H3/body P; изменить только P2; нет наследования при insert; untouched subtrees byte-equivalent |
| RES04-04, RES04-06 | editor unit + real UI | selection pointer/keyboard обновляет menu без writes; readonly/opaque/multi-row/ended pass disabled; нет stale target из другого block |
| RES04-05, RES04-11 | real browser + desktop; permanent caret-ack fixture | DOM selection доказана; exact `Alpha XBeta Gamma`; delayed ack/new manual caret; same-row selection direction |
| RES04-07 | save contract + editor unit + property | effective format action atomic/undoable; repeat same level no-op; selector synchronization не создаёт историю |
| RES04-08…09, RES04-13 | `tests/unit/rich-section-style-codec.test.ts`; save contract + desktop | независимые saved levels; schema rejection; legacy missing level ordinary/no rewrite; одинаковый Hn read/edit/restart; failed/stale draft сохраняет style |
| RES04-10 | editor unit + property + UI | unwrap H3 summary → H3 heading; обычный title → paragraph; undo сохраняет levels/marks/body |
| RES04-12 | real UI + editor unit | soft wrap/zoom не меняет target; inline hardBreak сохраняется внутри текущего rich-text unit |

## Fixtures and property checks

`tests/fixtures/editor/rich-editor-section-01.json` contains independent canonical cases: ordinary section with marked title/body, explicit open true/false/absent, empty title, empty leaf/nonleaf, before/after text, two sibling sections, opaque child, unusual legacy parts, genuine ref beside code literal, disallowed insertion contexts and unsupported paste with a table. Дополнить distinct title levels A=H2/B=H3, body P1/P2/P3 с отдельным H4, все уровни1…6, missing level, недопустимые levels, same-row/reverse/multi-row selections, block/pass switch и длинный wrapped paragraph с hardBreak. Caret-ack fixture хранит постоянную регрессию отдельно. Use existing deterministic UUID/clock ports, no wall-clock expected values.

Property generator is bounded to schema-accepted non-nested sections and surrounding paragraphs (seed recorded, at least 200 runs):
- parse/serialize and editor adapter preserve supported text/marks/open attributes;
- unwrap preserves the expected ordered inline runs and body nodes; undo restores original structure;
- toggle sequences preserve canonical bytes, graph revision and history;
- insertion/unwrap keep outer block identity, membership, metadata and descendants;
- opaque fixture content is neither traversed for destructive normalization nor dropped.
- arbitrary valid target/level sequences change only the selected logical row, preserve all other section styles and do not create graph entities;
- summary levels1…6 survive canonical/editor round-trip independently; ordinary missing-level legacy subtrees remain byte-equivalent on untouched activation;
- repeated style selection is a no-op, and undo of one effective style action restores its preceding semantic state;
- formatting preserves plain text/references; changing disclosure preserves levels, and formatting preserves disclosure;
- replacing a styled wrapper retains its title level in the existing ordinary heading representation.

Do not add generic tests that mirror helper internals. Verify outputs and effects through editor schema/commands, semantic runtime and actual UI.

## Commands for the apply phase

```powershell
pnpm test packages/editor-ui/src/rich-section-extension.test.ts tests/unit/rich-editor-section-save.test.ts --maxWorkers=1
pnpm test tests/unit/rich-section-style-codec.test.ts packages/editor-ui/src/rich-section-style.test.ts --maxWorkers=1
pnpm test tests/property/rich-editor-section.test.ts --maxWorkers=1
pnpm test:bdd --tags @rich-editor-section-01
pnpm test:bdd --tags @rich-editor-section-04
pnpm test:e2e tests/e2e/rich-editor-section.spec.ts --workers=1 --retries=0
pnpm test:e2e tests/e2e/rich-editor-section.spec.ts --grep RES04 --workers=1 --retries=0
pnpm test:desktop tests/desktop/rich-editor-section.spec.ts --workers=1 --retries=0
pnpm test tests/contracts/rich-editor-section.test.ts tests/parity/rich-editor-section-invariants.test.ts --maxWorkers=1
pnpm test tests/unit/rich-sections.test.ts tests/unit/rich-document-schema.test.ts tests/unit/rich-roundtrip.test.ts tests/unit/rich-export.test.ts --maxWorkers=1
pnpm test:parity
pnpm verify
pnpm exec openspec validate rich-editor-section-01 --strict
```

В apply перенести BDD из change в `tests/bdd/features/rich-editor-section-01.feature`, создать `tests/bdd/steps/rich-editor-section-01.steps.ts`. Фича содержит 31 scenario ID; 13 из них имеют дополнительный tag04. Feature tag01 включает весь пакет, tag04 позволяет focused run. Ошибки rejected/stale save со styled draft исполняются в RES01-12…13 полного пакета. Steps исполняют наблюдаемое поведение/изолированные UI cases; пустые Given/When и Then с одним только запуском всей suite не доказывают сценарий. Если используется runner для Playwright, каждый BDD ID должен выбирать соответствующий case, проверять ожидаемый case count с учётом Examples и отсутствие skipped/failed.

## Parity qualification

`tests/contracts/rich-editor-section.test.ts` — candidate-only contract расширений01+04, включая independent levels и validation, не differential.
`tests/parity/rich-editor-section-invariants.test.ts` — pinned executable upstream differential по общему semantic content-update сценарию; scope наблюдаемых значений: UUID/parent/page/order и один semantic update/undo. Секции и их UI формат исключены из заявления равенства. Нужна provenance исполняемого provider, не fixture-only reference. Существующие `tests/parity/editor-ui.test.ts` явно квалифицируют часть evidence как test-double; их успешный запуск сам по себе не доказывает native parity новой фичи.

Для native undo разрешён ровно один новый независимый fixture adapter и pinned Shadow compile strategy по design D6: `tests/fixtures/parity/rich-editor-section/native_oracle.cljs` с fixture/config в той же директории. Это additive test scope, не изменение existing runner/protocol/oracles. До PRE выполнить feasibility spike реального native undo. Сравнивать normalized sibling order и сохранение собственных order token bytes каждым provider, не равенство tokens между движками. Если требуются изменения существующего oracle protocol или pinned sources — stop и новое решение/PRE. Не менять baseline, fixtures, seeds, tolerances и старые assertions ради PASS.

# Permanent POST R2 shortcut regression

The existing approved shortcut/current-row requirement is now explicit in an additional RES04-01 scenario (same feature IDs and scope). Before production repair: `shortcut-red.log` verifies registered row shortcuts are absent; actual browser `shortcut-bdd-red.log` receives ordinary0 when Heading1 requested. Registered shortcut unit regression exercises all0…6, repeat no-op, selection preservation, independent sibling, invalid multirow and readonly consumption. Browser and BDD press physical Ctrl+Alt keys, check all levels, unchanged sibling/body and invalid multirow no-op. GREEN focused3files20tests. The implementation is a scoped higher-priority binding using the existing setRowStyle; no duplicated row formatter, public catalog or worker change. Full final acceptance and fresh POST remain mandatory; earlier failed reviews/snapshots stay immutable.

