## Purpose

Определяет канонический структурированный формат rich-документа блока (JSON), его валидацию на границе RPC, сериализацию и убыточный экспорт в Markdown/HTML.

## ADDED Requirements

### Requirement: Block content is a canonical rich document
Содержимое блока SHALL храниться как канонический JSON-документ, а не как plain-text строка, и быть адресуемым семантической схемой узлов: doc → block-content → paragraph/heading/list/table/columns/section и текст с marks.

#### Scenario: Store a rich document
- **GIVEN** блок редактируется с текстом, разбитым на заголовок и абзац
- **WHEN** пользователь подтверждает редактирование
- **THEN** граф-воркер сохраняет содержимое блока как валидный rich-document JSON
- **AND** повторное открытие блока возвращает идентичный документ

### Requirement: Document structure is validated at the RPC boundary
Любой rich-document, поступающий в граф-воркер, SHALL проходить runtime-валидацию схемы (zod) до коммита; невалидный документ SHALL отклоняться без изменения графа.

#### Scenario: Reject malformed document
- **GIVEN** клиент отправляет rich-document с неизвестным типом узла
- **WHEN** команда содержимого достигает воркера
- **THEN** воркер отклоняет команду с ошибкой валидации
- **AND** состояние графа SHALL оставаться неизменным

### Requirement: Export is lossy and explicitly labeled
Экспорт rich-документа в Markdown и HTML SHALL быть убыточным по отношению к каноническому JSON и SHALL не выдавать себя за полный round-trip для rich-возможностей (цвета, фоны, шрифты, колонки).

#### Scenario: Export drops unsupported styles
- **GIVEN** rich-документ содержит текст с цветом и фоном
- **WHEN** документ экспортируется в Markdown
- **THEN** экспорт SHALL содержать текстовое содержимое
- **AND** экспорт SHALL явно не включать lossy-маркеры цвета/фона в канонической форме (флаг потери информации)

### Requirement: Migration of legacy plain-text blocks is lossless and verifiable
Существующие plain-text блоки SHALL мигрироваться в канонический rich-document без потери текста, с проверяемым соответствием до/после и возможностью отката из резервной копии.

#### Scenario: Migrate a plain-text block
- **GIVEN** существующий блок с текстом `Hello` в legacy-формате
- **WHEN** выполняется миграция
- **THEN** блок содержит rich-document с одним paragraph и текстом `Hello`
- **AND** текст `Hello` извлекается из rich-документа без изменений