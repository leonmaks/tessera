## ADDED Requirements

### Requirement: Meeting popover padding participates in dragging
The meeting window SHALL drag by its title and the outer padding on every side/corner with the same position retention, viewport/zoom clamping and pointer cancellation. Inputs, selectors, buttons, list options and scrollbars SHALL keep their own interactions and SHALL NOT start a window drag. Dragging SHALL not change drafts, graph revision or cause dismissal.

#### Scenario: MP01 Perimeter movement preserves controls
- **GIVEN** an open meeting with unsaved time input
- **WHEN** its top, left, right or bottom padding is dragged
- **THEN** the window SHALL move with the pointer while keeping the exact draft and graph revision
- **WHEN** an input or list is used
- **THEN** the window SHALL keep its position

### Requirement: Close retains the meeting draft without saving
The footer SHALL show Закрыть at the left and Готово at the right, with the editable minute duration between them and no visible Длительность text. Its accessible input name SHALL remain Длительность. Закрыть SHALL close without validating or saving and retain the exact current-kind draft for reopening in the mounted block, including invalid/intermediate time/duration, provenance and day offsets. Closed draft data SHALL not become authoritative graph data or leak to another block/type. Готово SHALL retain validation and semantic save/retry, replacing the retained draft only after acknowledged success. Existing outside/Escape/type-change save semantics SHALL remain outside the explicit Close action.

#### Scenario: MP02 Close and reopen invalid raw input
- **GIVEN** an open meeting with invalid raw times or duration
- **WHEN** Закрыть is pressed and the same meeting reopened
- **THEN** the window SHALL close without changing the graph and reopen with those exact raw values
- **AND** another block/type SHALL keep its own values
- **WHEN** valid values are submitted using Готово
- **THEN** the normal semantic operation SHALL save them and reopening SHALL show saved values

### Requirement: Duration choices overlay without resizing the window
The seven duration choices SHALL open upward above the minute-duration field in an independent scrollable overlay, allowed to cover the hours/minutes. Opening/closing, keyboard navigation and selection SHALL not move/resize the parent time window or move its fields/footer. The list SHALL remain reachable at narrow widths/zoom and after moving the parent; Escape SHALL close only the list and restore its trigger. Pointer interaction in the list SHALL remain inside the metadata interaction boundary and not trigger parent save/dismiss/drag. Closing the parent SHALL leave no orphan overlay.

#### Scenario: MP03 Stable duration overlay
- **GIVEN** an anchored or manually moved time window
- **WHEN** duration choices open and close or an option is chosen
- **THEN** parent x/y/width/height and footer positions SHALL stay unchanged
- **AND** the overlay SHALL extend upward above the duration field, remain in the viewport and keep pointer/keyboard choices functional

### Requirement: Unset hour cursor initializes only on a visible list
Whenever an unset hour list becomes visible, including initial lazy loading, cached meeting reopen, active-endpoint switching and single-event popup reopening,08 SHALL sit immediately under its upper content edge and09 SHALL have the visible navigation cursor and roving focus entry. This SHALL not fill a time or claim a selected value, steal text-entry focus, or reset a user's scroll continuously while visible. Existing assigned times SHALL retain their actual option, and minute shortcuts/HH24 typing SHALL remain intact.

#### Scenario: MP04 Cached reopening shows08 and cursor09
- **GIVEN** an empty meeting whose picker module was already loaded
- **WHEN** the window is reopened repeatedly or its empty opposite field is activated
- **THEN**08 SHALL be the first visible hour and09 the visibly indicated navigation option with tab entry
- **AND** both times and graph SHALL stay empty/unchanged until explicit input
