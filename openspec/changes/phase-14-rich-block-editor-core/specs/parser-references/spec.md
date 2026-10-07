## ADDED Requirements

### Requirement: Inner list markers and code fences stay block content
List markers and code fences inside a rich block SHALL remain block content and
SHALL NOT materialize as separate graph blocks or emit graph references from
inside a fence.

#### Scenario: Inner list marker is not a graph block
- **GIVEN** a rich block whose content contains a Markdown list marker
- **WHEN** the block is saved
- **THEN** no separate graph block SHALL be created for the list items

#### Scenario: Code fence emits no reference
- **GIVEN** a rich block containing a code fence with a reference-looking literal
- **WHEN** references are extracted
- **THEN** the literal SHALL NOT produce a graph reference