# Planning validation — 2026-11-12

Статус: план подготовлен; реализация и PRE/POST transition gates не запускались.

## Product decision

В ответ на вопрос о text-empty table оператор явно выбрал «Сохранять пустую таблицу (рекомендую)» в текущем чате 2026-11-12. Решение ограничено валидными table nodes; оно не отменяет существующее удаление обычного отредактированного пустого листа/пустой секции. Источник: прямой ответ пользователя, не предположение implementer.

## Executed planning checks

- `pnpm exec openspec validate add-rich-block-tables-stage-1 --strict` — PASS, `Change 'add-rich-block-tables-stage-1' is valid`.
- `pnpm exec openspec status --change add-rich-block-tables-stage-1` — все четыре schema artifacts complete: proposal, specs, design, tasks. Это file/artifact completeness, не выполнение задач и не gate PASS.
- Разбор `bdd/rich-block-tables-stage-1.feature` реальным `@cucumber/gherkin` Parser/AstBuilder/GherkinClassicTokenMatcher из зависимостей текущего `@cucumber/cucumber` — PASS:43 scenarios,132 steps;31 новых scenario IDs RBT01–31 и12 retained settlement/Escape regressions. Bindings отсутствуют по planning boundary; сценарии не исполнялись как behavioral acceptance tests.
- Tasks inventory —33 unchecked tasks; выполненных implementation tasks нет.
- `git -c core.fsmonitor=false status --short -- openspec/changes/add-rich-block-tables-stage-1` — новая untracked change directory. Производственные изменения инструментами этой planning сессии не выполнялись. Унаследованные dirty файлы, включая CURRENT_PHASE.md, не очищались и не переписывались.

## Advisory independent planning review

Проведён отдельным read-only агентом с новым контекстом, именем задачи `/root/review_table_plan`. Он сообщил честную идентичность: GPT-6 family, exact serving variant/tier unavailable. Review — консультативная проверка согласованности планирования; это НЕ PRE approval и НЕ self-attested review tier.

Первый проход обнаружил три P2 замечания:

1. Конфликт TSV interpretation с прежним explicit literal paste. Исправление: literal paste не распознаёт TSV ни внутри, ни вне table; внутри table normal paste использует HTML/TSV, вне table TSV-only требует явного paste-as-table action. Добавлены RBT28–29.
2. Недостаточно явно назван ремонт существующего documentToMarkdown. Исправление: table branch делегирует общему serializer; прямой regression закреплён в RBT31 и tasks8.1/8.2. Legacy plain page export остаётся самостоятельным прежним профилем.
3. GFM eligibility могла терять resized widths. Исправление: explicit width/typography/non-GFM attrs требуют HTML; добавлен RBT30.

Эти замечания исправлены в planning artifacts и повторная strict validation прошла. Второй read-only проход того же advisory reviewer подтвердил: все три P2 замечания устранены, новых материальных противоречий в проверенных уточнениях не найдено. Формальный fresh PRE с frozen baseline, exact scope, model policy и fingerprints остаётся будущей задачей1.2.

## Deliberately not claimed

Ни Vitest/property/BDD acceptance, ни Playwright/Electron, ни native upstream parity, ни pnpm verify, ни PRE/POST gates не выдаются за выполненные. Контрольный record остаётся HANDOFF_REQUIRED; реализация требует отдельного handoff/PRE цикла по AGENTS.md и docs/PHASE-QUALITY-GATES.md. Новые main specs не синхронизированы, архивирование не выполнялось.
