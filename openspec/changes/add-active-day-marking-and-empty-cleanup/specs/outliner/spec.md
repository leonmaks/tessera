## ADDED Requirements

### Requirement: Page removal is one reversible structural operation
Removing a page SHALL remove that page and every block belonging to it from the live outliner in one semantic
operation with one operation identifier. Blocks of other pages SHALL NOT change, the removed page and its
blocks SHALL NOT resolve as live nodes or as structural anchors afterwards, and a later snapshot SHALL omit
them. One undo SHALL bring the page and its blocks back with their identity and order. Targeting something
other than a live page SHALL be rejected without a graph change.

#### Scenario: Page and its blocks go together
- **GIVEN** page P owns blocks B and C (C nested under B) and another page Q owns block D
- **WHEN** page P is removed
- **THEN** P, B and C SHALL be absent from the live projection
- **AND** Q and D SHALL be unchanged

#### Scenario: Removed page is not a live anchor
- **GIVEN** page P was removed
- **WHEN** a structural command addresses P or one of its blocks
- **THEN** the command SHALL NOT resolve it as a live node

#### Scenario: One undo restores the page subtree
- **GIVEN** page P with its blocks was removed
- **WHEN** undo is executed once
- **THEN** P SHALL be a live page again
- **AND** its blocks SHALL keep their UUIDs, parentage and order

#### Scenario: Non-page target is rejected
- **GIVEN** a live block uuid
- **WHEN** page removal targets that uuid
- **THEN** the request SHALL be rejected without a graph change
