## ADDED Requirements

### Requirement: Minute-first selection uses the default hour
Explicit minute selection SHALL use09 when the hour is absent/invalid and retain a valid existing hour. Merely opening or navigating SHALL assign no time. All values SHALL remain HH24 and the range/single controls SHALL use the same selection rule.

#### Scenario: MT01 Choose minutes before hours
- **GIVEN** an empty meeting time with visible hour cursor09
- **WHEN** minute30 is activated
- **THEN** start SHALL become09:30 and an empty end SHALL derive10:00 for duration30
- **AND** no graph change SHALL occur before save

### Requirement: Editing start shifts the meeting end
A valid explicit start edit SHALL recalculate a valid/empty end from the current duration even when the end was saved or manually entered earlier. This supersedes old valid-manual-end protection for start edits only. Raw invalid time/duration SHALL remain recoverable and unsaved; direct duration/end edits SHALL retain their other protection rules. Existing overnight/day-offset semantics and unchanged derived zero-duration ranges SHALL remain valid.

#### Scenario: MT02 Reopened saved range follows a new start
- **GIVEN** saved02:00–02:30 and displayed duration30
- **WHEN** start hour05 is chosen
- **THEN** start SHALL become05:00 and end05:30 with no reversed-range error
- **WHEN** the valid range is saved and reopened
- **THEN** both new values and their duration SHALL remain

### Requirement: Meeting time can be reset from its block footer
For a saved meeting with either clock, an accessible cross button SHALL appear immediately after the summary. Activation SHALL clear both clocks and their day offsets in one existing semantic metadata operation, returning the summary to Указать время. Text, descendants, UUID, inactive dates and kind SHALL remain. Meeting draft/cache SHALL be cleared only after ACK; failed reset SHALL retain saved/draft state with a visible retryable action error. Reset SHALL survive reload and remain undoable.

#### Scenario: MT03 Atomic reset and retry
- **GIVEN** a saved meeting with task dates, descendants and a retained invalid time draft
- **WHEN** reset is acknowledged
- **THEN** the summary SHALL read Указать время and reopening SHALL have empty clocks without the old draft/error
- **AND** only the four meeting time fields SHALL be removed in one revision
- **WHEN** reset is rejected
- **THEN** saved values and draft SHALL remain available and a retry SHALL be possible

### Requirement: Meeting form errors stay within their form
Invalid/reversed range submission SHALL be blocked without changing saved values and SHALL display its error only inside the open form. Close SHALL retain the rejected draft/error for reopening without displaying it beside valid saved metadata. Correcting a draft SHALL clear the stale error for fresh validation. Genuine closed action failures SHALL remain visible through a separate action error.

#### Scenario: MT04 Close an invalid draft without leaking its error
- **GIVEN** saved09:45–10:45
- **WHEN** an earlier same-day end is entered and submission attempted
- **THEN** the form SHALL show an error and saved values SHALL stay unchanged
- **WHEN** Закрыть is pressed
- **THEN** the block SHALL show09:45–10:45 with no form alert
- **AND** reopening SHALL recover the raw rejected draft for correction
