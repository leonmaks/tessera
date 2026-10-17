## ADDED Requirements

### Requirement: Default system font fallback order
Tessera SHALL use the following default font-family list in this exact order: -apple-system-body, ui-sans-serif, -apple-system, system-ui, "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol". UI and unformatted editor text SHALL inherit it; explicit rich-content or code font choices SHALL retain their existing behavior.

#### Scenario: Default interface and editing text
- **GIVEN** an interface control and unformatted block content
- **WHEN** the application renders or enters editing
- **THEN** they SHALL inherit the specified default font-family list
- **AND** the first available family SHALL be resolved by the platform

#### Scenario: Journal geometry adapts to the default font
- **GIVEN** journal blocks with short, wrapped and multiline content
- **WHEN** the default font stack is applied
- **THEN** clipping indicators and remembered block heights SHALL retain their existing behavior
- **AND** documents, UUIDs and graph revision SHALL not change from typography alone
