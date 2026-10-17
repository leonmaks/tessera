@journal-appearance-sidebar
Feature: Journal appearance and navigator divider
  Scenario: Sage blocks keep existing mechanics
    Given the journal appearance workflow "appearance"
    When its real browser gestures are exercised
    Then block typography brush and delayed accents match the selected design

  Scenario: Local Inter works without installed fonts or a CDN
    Given the journal appearance workflow "typography"
    When its real browser gestures are exercised
    Then Cyrillic normal and italic text use locally bundled Inter

  Scenario: Divider hides and restores navigator
    Given the journal appearance workflow "navigation"
    When its real browser gestures are exercised
    Then double-click keyboard sections zoom reload and overlay preserve navigator contracts
