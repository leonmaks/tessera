# Tasks — Phase 08 Import / Export

## 1. Contracts

- [ ] 1.1 Добавить BDD-сценарии фазы 08 (`tests/bdd/`), первично-падающие unit/property round-trip и bounds-контракты; verify: `pnpm test:bdd --tags @phase-08` и focused Vitest.
- [ ] 1.2 Убедиться, что main spec `import-export` полностью покрывает поведение фазы (skip_specs, дельт нет); проверить change-артефакты; verify: `openspec change validate import-export --strict`.

## 2. Conversion

- [ ] 2.1 Наследовать и утвердить базовый импорт/экспорт и asset-метаданные; закрыть зазоры: Logseq-совместимый экспорт свойств/тегов/задач, полный семантический round-trip; verify: `pnpm exec vitest run tests/unit/import-export.test.ts tests/property/import-export-invariants.test.ts`.

## 3. Evidence

- [ ] 3.1 Добавить parity/дифференциальную фикстуру (candidate vs pinned upstream, где доступно; иначе честное test-double происхождение); verify: `pnpm test:parity`.
- [ ] 3.2 Прогнать `pnpm verify` (boundaries + specs + phase-gate + typecheck + test), `pnpm build:web`, строгую валидацию и пройти PRE/POST-цикл фазы 08; verify: перечисленными командами.