## 1. Диаграмма rich-документа и валидации

- [ ] 1.1 Создать в `editor-ui` и `graph-worker` общий zod-схему канонического rich-документа (doc/paragraph/heading/text+marks/columns≤24/table/details/attachment/image) и verify: `pnpm exec vitest run` (новый unit-тест схемы на unknown-node rejection)
- [ ] 1.2 Написать unit-контракт: невалидный документ отклоняется до коммита, граф не меняется — verify: `pnpm exec vitest run tests/unit/rich-document-schema.test.ts`
- [ ] 1.3 Реализовать сериализацию canonicalDoc→Markdown (lossy) и →HTML и verify: `pnpm exec vitest run tests/unit/rich-export.test.ts` (флаг потери информации для цвета/фона)

## 2. Миграция legacy plain-text

- [ ] 2.1 Реализовать idempotent миграцию `text -> rich-doc` с резервной копией в `graph-worker`/`runtime-persistence` и verify: `pnpm exec vitest run tests/unit/rich-migration.test.ts`
- [ ] 2.2 Проверить rollback из резервной копии и равенство извлечённого текста до/после — verify: `pnpm exec vitest run tests/unit/rich-migration.test.ts`

## 3. Клавиатурный контракт (BDD + unit)

- [ ] 3.1 Добавить BDD-сценарии в `tests/bdd/`: Enter=строка внутри блока, Ctrl+Enter=выход+commit, Shift+Enter=soft break — verify: `pnpm test:bdd`
- [ ] 3.2 Реализовать keymap (Enter→newline, Ctrl+Enter→content.set+blur, Shift+Enter→hardBreak) в `editor-ui` и verify: `pnpm exec vitest run tests/unit/editor-keymap.test.ts`

## 4. Стили фрагмента, блока, абзаца и секции

- [ ] 4.1 Реализовать стили фрагмента (bold/italic/strike), цвета/background/highlight, шрифт/размер для фрагмента и блока, shop-приоритет абзац>блок>default — verify: `pnpm exec vitest run tests/unit/rich-styles.test.ts`
- [ ] 4.2 Реализовать заголовки H1–H6 и колонки ≤24 с rejection >24 — verify: `pnpm exec vitest run tests/unit/rich-columns-headings.test.ts`
- [ ] 4.3 Реализовать collapsible sections (отдельная секция + весь блок) с persisted `open` state — verify: `pnpm exec vitest run tests/unit/rich-sections.test.ts`

## 5. Таблицы, аттачменты, изображения, отступы/выравнивание

- [ ] 5.1 Реализовать таблицы с заголовками и ресайзингом колонок — verify: `pnpm exec vitest run tests/unit/rich-tables.test.ts`
- [ ] 5.2 Реализовать inline-аттачмент и вставку/ресайз изображений (asset UUID, шириа без изменения файла) — verify: `pnpm exec vitest run tests/unit/rich-attachments.test.ts`
- [ ] 5.3 Реализовать indent/outdent и выравнивание (left/center/right/justify) — verify: `pnpm exec vitest run tests/unit/rich-indent-align.test.ts`

## 6. Редактор: authority boundary, максимализация блока, read-only рендер

- [ ] 6.1 Убедиться, что все правки до Ctrl+Enter — локальное view-состояние, единственная запись — `block.content.set`; verify: `pnpm exec vitest run tests/unit/editor-authority.test.ts`
- [ ] 6.2 Реализовать read-only рендер несфокусированных блоков (один TipTap на фокус) и verify: производительность без утечек, `pnpm test:e2e` Playwright-smoke
- [ ] 6.3 Реализовать максимализацию блока на весь экран (UI-приложение, CSS/State) и verify: Playwright-сценарий «maximize block»

## 7. Интеграция, парити и полная верификация

- [ ] 7.1 Прогнать модифицированные delta-требования editor-ui/outliner и закрыть split/merge-сценарии с rich-документом — verify: `pnpm test:bdd`
- [ ] 7.2 Зафиксировать P5 compatibility deviation (D6) в design/spec и убедиться, что парити-корпус ограничен plain-text — verify: `pnpm test:parity` (ограниченное подмножество)
- [ ] 7.3 Полная проверка: `pnpm verify` (boundaries + specs + phase-gate + typecheck + test) и `pnpm build:web`