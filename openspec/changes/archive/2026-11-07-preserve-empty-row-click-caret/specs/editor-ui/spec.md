## ADDED Requirements

### Requirement: Pointer activation preserves the clicked empty row

An ordinary primary click on a rendered empty line in a readable rich block SHALL enter editing and place the caret in that exact line. This applies to standalone empty paragraphs and empty lines produced by stored hard breaks, including leading, consecutive and trailing lines in supported ordinary and nested section bodies and titles. Decorative reader line ends SHALL add no logical offset. Existing text clicks, disclosure controls, keyboard focus and numeric command/session offsets SHALL retain their behavior. Activation alone SHALL leave the graph and document unchanged.

#### Scenario: RCE01 Insert in the clicked empty line
- **GIVEN** a visible blank line in plain text, a rich paragraph, an empty paragraph or a nested section title or body
- **WHEN** the user clicks that line in reading and types in the mounted editor
- **THEN** the text SHALL appear on the clicked line with its surrounding breaks, content and styles preserved
- **AND** the click alone SHALL leave the graph unchanged.
