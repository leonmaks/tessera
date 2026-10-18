## ADDED Requirements

### Requirement: Meeting time window is movable without changing content
The meeting range popover SHALL move by a primary-pointer drag on its title, retain that position for its current opening and remain reachable after resizing/zooming. Dragging SHALL NOT submit, close, select text or change graph revision. A new opening SHALL anchor at its trigger. Inputs, lists and buttons SHALL keep their own actions rather than act as drag handles.

#### Scenario: MR01 Move and resize the window
- **GIVEN** an open meeting time popover with unsaved input
- **WHEN** its title is dragged and the viewport resized
- **THEN** the window SHALL follow the pointer and be clamped within the viewport while keeping its draft
- **AND** the graph SHALL not change until the existing save action

### Requirement: Time selection uses compact quarter-hour shortcuts
Range fields SHALL be labelled Начало and Завершение, including fallback inputs. The hour panel SHALL offer00–23; an unset hour SHALL initially have08 at its upper edge and navigation cursor09 without assigning a value or stealing focus from keyboard entry. The minute panel SHALL show only00,15,30,45; arbitrary00–59 minutes SHALL remain enterable from the keyboard and retain exact HH24 text. A non-quarter minute SHALL have no selected quick option. Arrow/Home/End navigation SHALL change no value until activation. The single-time event field SHALL retain its one-value semantic save contract.

#### Scenario: MR02 Initial hours and quick minutes
- **GIVEN** a meeting has no times
- **WHEN** the time window opens and the user first tabs to the hour list
- **THEN**08 SHALL be the top visible hour and09 the focused navigation option, with both fields still empty
- **WHEN** the user chooses09 then45 minutes
- **THEN** the active time SHALL be09:45, while keyboard09:17 SHALL remain supported without inventing a quick17 option

### Requirement: Duration assists entering an empty opposite time
The range footer SHALL show an editable Длительность in minutes on the left opposite Готово, with a keyboard/pointer selectable list10,15,30,45,60,90,120 and default30. Manual positive integer values1–1439 SHALL be accepted; invalid/intermediate duration drafts SHALL stay editable and block submission with a visible reason. Opening an existing valid pair SHALL show its actual minute difference, including zero for an existing equal pair, without a graph mutation. Duration is a UI calculation preference, not a new authoritative graph field. Valid explicit time entry SHALL fill an empty opposite endpoint by adding/subtracting duration; an automatically derived opposite bound SHALL follow that anchor on further valid edits and duration changes until explicitly edited. A prefilled or manually entered opposite endpoint, including an invalid draft, SHALL never be overwritten. Clearing SHALL keep the other endpoint unchanged and SHALL not immediately refill the cleared endpoint. Crossing midnight SHALL keep HH24 clocks and show «следующий день» or «предыдущий день» with the respective bound. Save/dismiss/type-change/retry SHALL use the existing semantic metadata command for the resulting pair and offsets together, retaining hidden attributes/content/tree/identity.

#### Scenario: MR03 Preset and manual duration
- **GIVEN** a new empty range
- **WHEN** the user opens duration choices
- **THEN**30 SHALL be the default and the seven specified values SHALL be selectable
- **WHEN**45 is selected then start10:00 entered
- **THEN** end SHALL be10:45
- **WHEN** the range is cleared, duration37 entered and end11:00 entered
- **THEN** start SHALL be10:23

#### Scenario: MR04 Existing and invalid drafts are preserved
- **GIVEN** a prefilled/manually entered opposite bound or an intermediate invalid time draft
- **WHEN** the other time is entered, cleared or duration is changed
- **THEN** the previously non-empty bound SHALL not be overwritten
- **AND** invalid duration SHALL block save with both time drafts intact

#### Scenario: MR05 Overnight calculation and lossless save
- **GIVEN** empty bounds and duration30
- **WHEN** start23:45 or end00:15 is entered
- **THEN** the opposite bound SHALL be00:15 next day or23:45 previous day respectively
- **WHEN** a valid pair is saved, block kinds cycled and the journal reloaded
- **THEN** both clocks and day offsets, hidden task dates, text and descendants SHALL remain unchanged and reopened duration SHALL be30

#### Scenario: MR06 Duration changes only a previously unfilled opposite value
- **GIVEN** start10:00 was entered and end10:30 was automatically derived
- **WHEN** duration changes to45
- **THEN** end SHALL become10:45
- **WHEN** end11:00 is entered manually and duration changes to60
- **THEN** start10:00 and end11:00 SHALL remain

### Requirement: Overnight journal metadata is typed atomic and compatible with existing graphs
Journal-block metadata SHALL support optional integer meetingStartDayOffset and meetingEndDayOffset in[-1,0,1], with absent offsets meaning0. Nonzero offsets SHALL require the matching time. The worker SHALL reject negative elapsed ranges, spans1440 minutes or longer, malformed offsets and stale writes without partial graph changes. A reversed same-day range without explicit offsets SHALL remain invalid. Both clocks and offsets SHALL commit in one operation through the existing semantic command, retain UUID/content/descendants and inactive attributes, support undo/redo and survive persistent restart. Bootstrap SHALL add collision-checked typed numeric definitions without replacing old ones. Old saved metadata without offsets SHALL remain unchanged and readable without a passive migration.

#### Scenario: MR07 Overnight semantic persistence and rejection
- **GIVEN** existing same-day metadata and a block with children
- **WHEN** the worker receives23:45 day0 to00:15 day1 in one semantic operation
- **THEN** the full range SHALL appear in one revision and survive undo/redo, kind changes and restart
- **WHEN** a fractional/unsupported/dangling offset or reversed unmarked range is submitted
- **THEN** no metadata or graph revision SHALL change
