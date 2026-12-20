# Design: rich-editor-section-16 / row typography

## Context

Прочитаны roadmap phase07 exits, pinned baseline be800f171172c259d4dd942346e4d247a0783738, editor-ui requirements, существующие row style/bookmark/save contracts и код. У target486f0a1d-e8e8-4973-9194-2481f8e46200 первая пустая визуальная строка — два hardBreak одного paragraph, не отдельный paragraph. Данные не содержат font attrs/marks. Только один authenticated read-only snapshot существующего localhost graph-host; token не сохранялся. Нормальный пользовательский процесс не перезапускается.

Исследовательские пробы находятся только в evidence, production не менялся. Упрощённый HTML без PM separator не воспроизводит дефект. Реальный редактор вставляет `<br><img class=ProseMirror-separator><br>`; screenshot red-caret measurement17→24 при вычисленных Inter14/line-height24.5. display:contents на separator даёт17px и сохраняет DOM. height/width0, font-size0 и line-heightnormal не исправляют дефект. Эти данные не выдаются за production RED/GREEN.

## Decisions

### D1 — Scope and logical row

Новый user request разрешает отдельный handoff/change, предыдущий archive read-only. Scope: один active change, phase07. Единица настройки — существующая paragraph/heading/detailsSummary с курсором, soft wrap/hardBreak не новая цель. Весь same-row selection сохраняет направление. Multirow/opaque/read-only/stale/ended/foreign pass unavailable/no-op. Поля находятся в существующей панели, не в каждой секции. Пользователь явно просит поля и диагностику; реализация разрешена в этой сессии после fresh PRE, без искусственного planning-only ожидания.

### D2 — Effective values and mutation semantics

Два labelled keyboard controls: font select (Inter, serif, monospace + безопасный текущий legacy value), number input1…512px. Читаются effective insertion marks, row attrs и heading/default fallback; mixed same-row text selection показывает «Смешанный»/пустой размер с placeholder. Одно font-свойство применяется ко всей текущей логической строке: соответствующие inline font marks снимаются только в этой строке, другое font-свойство и bold/italic/code/link/цвета/текст/hardBreak/соседи сохраняются. У пустой строки/summary значение сохраняется без фиктивного текста. Повтор effective uniform value — no-op, но mixed override с тем же row value является действием нормализации.

Числовой черновик — только menu view state. Enter/валидный уход фокуса применяет один раз; Escape отменяет. Неверные пустые/дробные/вне диапазона значения не создают graph/draft/history writes; видимая ошибка и восстановление. Enter возвращает исходную text selection, Tab/blur сохраняет доступность следующего control. Input keydown не должен запускать block commit/EnterHardBreak. Native arrows/select работают. На узком экране сохраняется существующий однострочный размер панели с горизонтальной прокруткой и Tab-доступом; вертикальное обрезание полей запрещено. Matching ACK не remount editor и не повторяет действие.

### D3 — Explicit additive cross-phase codec decision

Разрешён один domain файл rich-document.ts: добавить optional strict `fontSizeOverride?: integer1..512` к существующему paragraph/heading style и соответствующему TS type. `detailsSummary.attrs.style?` допускает только optional fontFamily (существующий bounded string contract) и fontSizeOverride. Существующие heading.style.fontSize→level, richHeadingLevel, paragraph/text/reference projection и protocol envelope НЕ меняются. Summary level остаётся отдельным1..6.

Причина: запись ручного размера напрямую в heading.style.fontSize незаметно меняет H2 в H5; это нарушило бы публичный contract. Override отвечает только за фактический размер, прежний fontSize — за сохранённый heading level. Выбор Hn через прежний selector/shortcut очищает override текущей строки и задаёт её стандартный размер, сохраняя fontFamily. Обычный текст очищает heading-derived size/override. Старые документы не переписываются при чтении; значения по умолчанию вычисляются только в projection. Style renderer использует override > legacy fontSize > heading/default mapping. Заголовки read/edit получают одинаковый фактический размер, family и semantic level. HTML style projection учитывает override; JSON roundtrip обязателен, новый произвольный HTML import/export контракт не вводится.

Нет SQL миграции/backfill/version bump. UI rollback оставляет новый codec и читаемые styles. Старый strict writer не совместим с новыми attrs; полный binary rollback — backup/отдельный план, не молчаливое удаление полей. Любое domain изменение сверх D3 — stop/new scope/PRE.

### D4 — Editor rendering and legacy marks

Редактор использует чистый helper typography attributes (safe family allowlist и bounded size); read-only projection сохраняет существующую локальную чистую границу с эквивалентными guards/fallback, проверенную SSR, без добавления editor-ui dependency/alias в root test runtime. Зарегистрировать canonical `fontFamily{value}`/`fontSize{value}` marks со строгими представимыми default attrs, не Tiptap textStyle envelope. Существующий mark-coverage guard обновляется только для построения реальных schema marks/canonical normalization вместо безатрибутных фиктивных marks; критерий «каждый создаваемый mark представим» не ослабляется. Row font attrs renderHTML добавляются к существующим paragraph/heading и summary. Для сохранности уже канонических цветов добавлены узкие retention adapters foreground/background/highlight с валидными default attrs; это не новая UI выбора цвета. Другие неизвестные marks не расширяются этим change.

### D5 — One intention and authority

Переиспользовать existing pass-bound mapped bookmark через generic внутренний row intent, сохранив public captureRowStyleIntent и все его guards. Font command — одна PM transaction с sectionEditMeta/closeHistory для существующего editor/shared undo. UI onDraft → существующая semantic block.content.set queue → worker validation/atomic tx/revision/delta → ACK. Другого graph authority, raw write или параллельной publication нет. Rejected/stale save хранит полный typography draft и existing Retry; render-only query/menu movement/caret fix не создают save.

### D6 — Native caret fix

Узкий `.rich-block br + img.ProseMirror-separator:has(+ br)` получает display:contents!important; служебный DOM/PM mapping сохраняются, содержимое/line-height/spacing не меняются. Ни синтетического курсора, ни изменения font size для маскировки. Production regression измеряет настоящий красный caret из screenshot в detached canvas, без новой image dependency, при тексте и PM position между breaks. Разница не более1 device px (растрирование), заранее установленная до RED; исходный дефект7px её не проходит. Дополнительно реальный pointer/Arrow navigation и ввод на пустой строке должен сохранить ровно два переноса и попасть между ними. Проверить ordinary14px и custom size/zoom/empty section body в Chromium и реальный Electron case.

### D7 — Compatibility and evidence

Новая typography UX — candidate extension. Native parity только по invariant update/undo/UUID/parent/page/order/one commit, используя неизменённый existing section native adapter как read-only dependency, без нового upstream implementation. Existing font/heading/export/section/menu/article/keyboard/parity tests остаются неизменными, кроме описанного усиления actual-mark construction. Node default tests/counts и временные CPU/localhost условия записываются честно; не менять seed/tolerance/deadline для PASS.

### D8 — Exact implementation scope

Production:
- packages/editor-ui/src/rich-typography-attributes.ts
- packages/editor-ui/src/rich-typography.ts
- packages/editor-ui/src/rich-block-editor.tsx
- packages/editor-ui/src/rich-section-style.ts
- packages/editor-ui/src/rich-section-extension.ts
- packages/editor-ui/src/index.ts
- packages/domain/src/rich-document.ts (D3 only)
- apps/web/src/main.tsx
- apps/web/src/rich-readonly-view.tsx
- apps/web/src/style.css

Tests: packages/editor-ui/src/rich-typography.test.ts; tests/unit/rich-typography-codec.test.ts; tests/unit/rich-typography-render.test.tsx; tests/unit/rich-editor-mark-coverage.test.ts (D4 only); tests/property/rich-typography.test.ts; tests/contracts/rich-typography.test.ts; tests/parity/rich-typography-invariants.test.ts; tests/fixtures/editor/rich-typography.json; tests/e2e/rich-typography.spec.ts; tests/desktop/rich-typography.spec.ts; tests/bdd/features/rich-typography.feature; tests/bdd/steps/rich-typography.steps.ts.

Process: own change, own dated archive2026-11-05-rich-editor-row-typography, CURRENT_PHASE, editor-ui main spec and docs/source-map only if actual native mapping added. All other inherited paths frozen, including previous feature's355 snapshots and source files outside the exact new scope. No dependencies/lockfile/platform/worker/parser/sql edits.

## Exit

Fresh PRE+actual machine PRE before production; declared executable BDD, semantic REDs, focused GREEN/property/contract/read-edit/save/failure/native parity, actual desktop+narrow UI; pnpm test:parity; exact pnpm verify; strict OpenSpec; implementation Verify; fresh POST/actual machine POST; intelligent sync and checked archive; fresh readonly closure. Lifecycle tasks stay open until actions actually occur. Next phase disabled.

## Bounded acceptance clarification

Standard H1…H6 sizes use common .rich-block CSS (28/24/20/18/16/14px), keeping the established bare read-view heading HTML when only the semantic style.fontSize is present. Explicit family, custom fontSizeOverride and nonstandard safe legacy sizes retain inline presentation. Read/edit/menu values agree; semantic size-to-level mapping and previous exact markup tests stay unchanged. This is D3/D4 presentation repair, not another codec/scope decision.
