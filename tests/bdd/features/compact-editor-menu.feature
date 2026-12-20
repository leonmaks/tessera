@compact-editor-menu
Feature: Compact block editor controls preserve all existing commands
 Scenario: CEM01 Complete grouped controls below 800 pixels
  Given CEM: a rich block and the frozen command inventory
  When CEM: groups are inspected at 360 640 and 799 pixels
  Then CEM: all commands fit without toolbar scrolling and navigation changes no graph data
 Scenario: CEM02 Formatting preserves the selection and semantic save
  Given CEM: selected text in an active editing pass
  When CEM: quick and grouped formatting are applied
  Then CEM: the selection editor identity and saved document remain consistent
 Scenario: CEM03 Nested keyboard dismissal
  Given CEM: nested table controls opened from a keyboard
  When CEM: Escape is pressed repeatedly
  Then CEM: one layer closes at a time and editing remains active
  And CEM: returning focus to text still dismisses the innermost popup first
 Scenario: CEM04 Zoom and rejected field drafts
  Given CEM: a narrow zoomed editor with an invalid size draft
  When CEM: groups are opened resized scrolled and the invalid draft cancelled
  Then CEM: panels remain reachable and the graph is unchanged
