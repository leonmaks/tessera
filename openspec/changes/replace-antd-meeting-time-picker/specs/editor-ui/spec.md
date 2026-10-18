## ADDED Requirements

### Requirement: First-party time selection replaces library integration
Meeting time controls SHALL be independently implemented with React/native HTML and Tessera CSS, without Ant Design, rc-picker or Day.js runtime dependencies. The actual two equal-width labelled hour/minute columns SHALL fill their panel, use Inter/sage styling, remain scrollable/visible inside the native top layer and fit320px/zoom and desktop without an empty gutter or event form layout shift. First-open lazy loading, editable fallback/retry and module reuse SHALL remain; hidden controls and task dates SHALL not load the picker. The operator's first-party decision supersedes the Ant-specific dependency/presentation requirements while preserving the prior observable capture contracts.

#### Scenario: Lightweight consistent picker
- **WHEN** the time surface is opened on a narrow or desktop journal
- **THEN** equal hour/minute columns SHALL occupy the available panel with labelled options and no clipping
- **AND** initial rendering SHALL not request the picker, whose built chunk SHALL contain no removed library runtime

#### Scenario: Delay or failed load retains capture
- **WHEN** the first-open import is delayed or fails while capture continues
- **THEN** raw draft text SHALL remain available with status/retry and no load-driven graph mutation or late reopening

### Requirement: First-party picker preserves optional strict time and semantic capture
Keyboard text SHALL remain exact optional HH:mm within00:00–23:59. Either/both journal bounds MAY be empty; clear/quick choice SHALL change only the addressed endpoint. A chosen hour/minute SHALL retain its valid companion; missing companion00 SHALL be introduced only by explicit quick selection. Listbox arrows/Home/End SHALL navigate without changing the draft or graph; Enter/Space/pointer SHALL activate the option. Invalid/intermediate/reversed ranges SHALL remain editable and saved graph state unchanged. Existing save/dismiss/stale retry, type switching, hidden dates, rich content, tree/UUIDs and editor sizing SHALL remain intact. The event card SHALL retain one optional literal localTime and existing valid-input autosave, without an end field or extra graph authority.

#### Scenario: Independent selection and keyboard navigation
- **GIVEN** start13:05 and optional end
- **WHEN** the user navigates hour options then activates23
- **THEN** navigation alone SHALL change no value and activation SHALL produce23:05 only at the active endpoint
- **AND** clearing one endpoint SHALL preserve the other

#### Scenario: Lossless invalid draft and type switching
- **WHEN** invalid/intermediate/reversed input is submitted
- **THEN** its exact draft SHALL remain and no graph change SHALL occur
- **WHEN** valid times are saved, kinds cycled and the journal reloaded
- **THEN** times, retained task dates, text/rich document, descendants and UUIDs SHALL remain intact
