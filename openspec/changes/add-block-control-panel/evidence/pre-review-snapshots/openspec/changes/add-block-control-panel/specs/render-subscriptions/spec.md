## ADDED Requirements

### Requirement: Editor block snapshots carry optional validated time metadata
Worker-owned editor block snapshots SHALL expose durable createdAt and updatedAt epoch-millisecond metadata as optional safe nonnegative integers. Older snapshots without metadata SHALL remain valid. Malformed timestamp values SHALL be rejected at the boundary. Times SHALL describe the same committed revision as block contents and SHALL not create additional publications or renderer graph authority.

#### Scenario: Committed update and legacy snapshot
- **WHEN** a block content update commits and its editor snapshot is published
- **THEN** that block SHALL include its durable creation and modification values in the same snapshot
- **AND** a legacy snapshot without the additive fields SHALL still validate while malformed fields SHALL fail
