@journal-height-modes
Feature: Journal blocks distinguish automatic and fixed height
  Scenario: Automatic height follows the editing pass and content
    Given journal height mode case "automatic"
    When the reader exercises its real editor workflow
    Then automatic reading is one line and editing fits all text without losing identity

  Scenario: Fixed height and central stroke survive input and mode changes
    Given journal height mode case "fixed"
    When the reader exercises its real editor workflow
    Then dragging fixes height and double-click restores the remembered height with its stroke

  Scenario: Temporary disclosure and keyboard sizing are view state
    Given journal height mode case "disclosure"
    When the reader exercises its real editor workflow
    Then full disclosure restores the preferred mode and leaves the graph unchanged

  Scenario: Existing hierarchy clipping saving and other editors remain usable
    Given journal height mode case "legacy"
    When the reader exercises its real editor workflow
    Then the existing fifteen browser contracts remain satisfied
