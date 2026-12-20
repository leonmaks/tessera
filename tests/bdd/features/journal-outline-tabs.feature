@journal-outline-tabs
Feature: Journal bullets, caret path and tab navigation
  Scenario: Edit from an outline without a panel
    Given the journal outline contains notes with children
    When the operator moves the caret, toggles parents and uses both bullet buttons
    Then only the selected ancestry lights up, the menu edits metadata and the solo tab saves back to its ISO day

  Scenario: Restore the previous journal session
    Given days and single-block editors are open in the journal
    When the default entry is loaded in a new renderer
    Then open journal tabs restore in order with the previous active tab without changing the graph

  Scenario: Match the measured Logseq bullet geometry
    Given expanded journal blocks at multiple depths
    When the pointer moves onto their bullets
    Then the dot grows from 6 to 7.2 CSS pixels in a 14 CSS pixel halo and remains aligned to the neutral guide
