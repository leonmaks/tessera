Feature: Journal outline and tabs
  Scenario: Navigate a hierarchy by caret
    Given a day with a parent, children and a grandchild
    When the grandchild text is clicked and a sibling is hovered
    Then only the grandchild ancestry is blue and the parent triangle toggles descendants without a graph write
  Scenario: Open a single editor
    Given a day with a note, meeting and task
    When a bullet is clicked and its text is changed
    Then only that block is edited with committed timestamps above and its day reflects the change
  Scenario: Use the context menu
    Given a day with a typed block
    When the bullet is right clicked and the type is changed
    Then typed attributes and existing actions remain available without a footer or radial hover
  Scenario: Move between tabs
    Given multiple open days and a block editor
    When a tab is revisited or closed
    Then ISO labels and distinct UUIDs identify the views and unsaved content is protected
  Scenario: Restore the active journal tab after a restart
    Given days and single-block editors are open for the current graph
    When the application is relaunched
    Then remaining tabs restore in order with the previous active tab without a graph write
    And an explicit address opens its own day
  Scenario: Read and edit all three types with the same typography
    Given a journal note, meeting and task with ordinary Cyrillic text
    When the text is read, edited and opened on a block tab
    Then each text surface uses Inter at 16px with 24px line height without changing the graph
  Scenario: Inspect and change the default journal font size
    Given the editor caret is in ordinary journal text
    When the formatting menu changes the size to 14px and then restores 16px
    Then the menu follows the effective size and the row returns to its inherited style
  Scenario: Keep one-line journal rows 31 pixels apart
    Given ordinary notes, meetings and tasks at the root and one child level
    When the rows render in reading mode and one enters editing
    Then neighboring rows start 31 CSS pixels apart with a 24 pixel line and 31 pixel indentation
  Scenario: Match the measured Logseq bullet geometry
    Given expanded journal blocks at multiple depths
    When the pointer moves onto their bullets
    Then the dot grows from 6 to 7.2 CSS pixels in a 14 CSS pixel halo and remains aligned to the neutral guide
