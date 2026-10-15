# Planning validation

Подготовлены proposal, SDD/design, normative delta, planning Gherkin, TDD traceability и implementation tasks. Проверка `@cucumber/gherkin` parser и cross-artifact IDs записана в `planning-validation.json`; строгая OpenSpec validation выполнена отдельно.

21 requirement, 60 уникальных сценариев PJ01–PJ60, 71 example после раскрытия Scenario Outline, 60 primary TDD mappings и 30 implementation tasks с точными verification commands. BDD source находится внутри change: executable steps и production tests появятся только при apply. Syntax/traceability PASS не означает behavioral GREEN, PRE/POST или готовую реализацию.

Текущий закрытый control record, baseline, main specs, runtime/source и historical reports не изменены. Новый change является planning-only directory, ещё не admitted implementation scope закрытого carrier. Task 1.1 обязан оформить новый handoff и включить эту planning область в process scope до следующего phase audit/PRE. Planning review не выдаётся за fresh implementation review и не разблокирует next phase.

Все дополнительные design decisions — предложения для review: event page-container, virtual project Journal, literal date/time, readable unique stored event titles, separate persisted graph identity initialization и bounded query limits. Единственное уточнение, отдельно подтверждённое пользователем в этом ходе, — связи одного события с несколькими проектами/инициативами.
