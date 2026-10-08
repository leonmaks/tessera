# Spec Delta

## MODIFIED Requirements

### Requirement: A rejected block save is reported with its reason
When the graph boundary rejects a block content commit, the editor SHALL report the rejection as a
distinct failed-save state carrying an actionable reason, and closing the app SHALL NOT fail silently
because of that rejection. Because closing is automatic, this explanation replaces any close
confirmation: the app keeps the rejected drafts editable and states why it stayed open instead of
offering a discard choice.

#### Scenario: Rejected commit is not a silent refusal to close
- **GIVEN** a block whose pending content the canonical document rejects
- **WHEN** the user closes the desktop window while that content is still pending
- **THEN** the app SHALL either close or report why it stayed open
- **AND** the reported state SHALL NOT claim the content was saved
- **AND** retrying the same content SHALL NOT be presented as progress

## ADDED Requirements

### Requirement: Editor persists edits promptly without user confirmation
The editor SHALL automatically persist pending block drafts shortly after typing pauses, before dependent
commands execute, and when the window is closing, using the same semantic content command pinned by the
keyboard editing contract. Explicit save actions SHALL keep working and SHALL NOT cause a second commit for
the same edit. Automatic persistence SHALL NOT introduce a background graph authority or raw writes, and
rejected content SHALL remain editable with its rejection reason visible.

#### Scenario: Typing pauses and the edit commits itself
- **GIVEN** an active block with newly typed text
- **WHEN** the user performs no explicit save action and typing pauses
- **THEN** the save status SHALL reach the fully-saved state without further input
- **AND** the committed content SHALL survive a host restart

#### Scenario: Manual save stays supported and never double-commits
- **GIVEN** an editor with a pending draft
- **WHEN** the user presses an explicit save shortcut and then stops typing
- **THEN** the draft SHALL be committed once through the semantic content command and the automatic pass
  SHALL NOT re-commit the same content
