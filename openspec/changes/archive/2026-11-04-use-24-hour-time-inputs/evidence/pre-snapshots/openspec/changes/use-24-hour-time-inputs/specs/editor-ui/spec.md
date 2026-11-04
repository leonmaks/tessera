## ADDED Requirements

### Requirement: Time-of-day fields use locale-independent24-hour presentation
All time-of-day inputs SHALL present editable HH:mm text using00:00 through23:59 without AM/PM, including journal meeting start/end and event local time, regardless of browser/OS hour cycle. Empty fields SHALL remain optional. Invalid/intermediate drafts SHALL remain editable with an accessible format indication and SHALL NOT be committed. Midnight SHALL use00:00;24:00 SHALL be invalid. Date controls, semantic save/retry, persisted values, hidden attributes, content and hierarchy SHALL remain intact. Summaries, journal rows and creation/modification timestamps SHALL retain24-hour display.

#### Scenario: US browser edits afternoon and midnight
- **GIVEN** browser locale en-US with journal and event-card time fields
- **WHEN** the user enters00:00,13:05 or23:59
- **THEN** inputs and saved displays SHALL use that exact24-hour text without AM/PM after reload

#### Scenario: Invalid and partial time remains a draft
- **GIVEN** saved time13:05
- **WHEN** the user enters1,13:,24:00 or12:60
- **THEN** the draft SHALL remain editable with a format indication and saved graph time SHALL stay13:05
- **AND** clearing SHALL remove the optional time through the existing semantic save

#### Scenario: Other data survives presentation changes
- **GIVEN** a meeting block with children and retained task dates
- **WHEN** times are edited and block types switched
- **THEN** UUID, content, descendants and hidden dates SHALL remain unchanged
- **AND** task date controls SHALL keep existing behavior
