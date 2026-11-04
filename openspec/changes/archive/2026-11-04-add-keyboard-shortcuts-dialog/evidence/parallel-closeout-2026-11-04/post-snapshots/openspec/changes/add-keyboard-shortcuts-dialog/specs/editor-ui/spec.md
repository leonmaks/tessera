## ADDED Requirements

### Requirement: Contextual keyboard shortcut reference
The application SHALL show «Сочетания клавиш» immediately after «Настройки» in its top «Ещё» menu on every screen. Activating it SHALL open one accessible movable dialog styled like Tessera, with command names, keyboard badges, categories and human-readable applicability conditions inspired by the VS Code Keyboard Shortcuts editor. This is a reference view; existing assignments SHALL remain unchanged.

#### Scenario: KS01 Discover and open the reference
- **GIVEN** any application screen including journal, project journal and settings
- **WHEN** the user opens «Ещё» and activates «Сочетания клавиш» immediately below «Настройки»
- **THEN** one labeled dialog SHALL open, the menu SHALL close, search SHALL receive focus, and the route SHALL remain unchanged

#### Scenario: KS02 Complete accurate contextual catalog
- **GIVEN** a reading or editing context captured before opening the help
- **WHEN** the dialog opens in «Текущий контекст», or the user chooses «Все сочетания»
- **THEN** the current view SHALL show global and applicable screen/mode categories, while all mode SHALL show the complete catalog of implemented shell, block, rich-text, inner list/table, resize, menu and time-control shortcuts
- **AND** every row SHALL explain its condition, ambiguous keys SHALL retain distinct conditions, retired Ctrl+Tab/Ctrl+Shift+Arrow structural assignments and disabled underline SHALL not be advertised
- **AND** block action labels and shortcuts SHALL come from the existing BLOCK_ACTIONS definitions rather than a second manually maintained copy

#### Scenario: KS03 Search and empty results
- **WHEN** the user searches by Russian command text, key chord or condition using different letter case or spaces around plus signs
- **THEN** the table SHALL filter within the chosen context, show its result count, and show «Ничего не найдено» if empty, with a keyboard-accessible search clear control

### Requirement: Shortcut help is movable accessible presentation state
The help dialog SHALL remain within the visual viewport through mouse/pointer dragging, resize and UI zoom; dragging its title or empty perimeter padding SHALL work without dragging controls or table text. Its long table SHALL scroll internally. Search, context selector and close SHALL be keyboard accessible; Tab SHALL stay inside the modal, Escape and «Закрыть» SHALL close it and restore the previous reachable focus/caret without scrolling the page. Dialog input SHALL not dispatch underlying block commands or CtrlS saves. Opening, filtering, dragging and closing SHALL issue no semantic graph mutation and SHALL preserve the editor instance, draft, selection, descendants and metadata. No normal-profile reload or restart is required for implementation/testing.

#### Scenario: KS04 Drag resize and narrow layout
- **WHEN** the title or empty dialog padding is dragged, or the window shrinks or zoom changes
- **THEN** the dialog SHALL remain reachable inside viewport bounds, controls SHALL not move the dialog, and overflowing results SHALL scroll inside it

#### Scenario: KS05 Focus and shortcut isolation
- **GIVEN** a block is being edited with a non-empty or untouched-empty draft and a caret/selection
- **WHEN** help opens, search receives structural/editing/save key chords, Tab cycles, and Escape or Close dismisses help
- **THEN** the same editor instance and document SHALL remain, the caret SHALL return, no note SHALL be removed or saved by the help gestures, and the route and graph revision SHALL remain unchanged
