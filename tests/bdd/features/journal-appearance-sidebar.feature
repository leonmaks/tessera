@journal-appearance-sidebar
Feature: Journal appearance and navigator divider
  Scenario: Sage blocks keep existing mechanics
    Given the journal appearance workflow "appearance"
    When its real browser gestures are exercised
    Then block typography neutral hover and delayed accents match the selected design

  Scenario: Local Inter works without installed fonts or a CDN
    Given the journal appearance workflow "typography"
    When its real browser gestures are exercised
    Then Cyrillic normal and italic text use locally bundled Inter

  Scenario: Journal text matches the measured Logseq typography
    Given the journal appearance workflow "journal text"
    When its real browser gestures are exercised
    Then notes meetings and tasks use Inter 16px with 24px lines in reading and editing

  Scenario: One-line journal rows have a 31 px vertical step
    Given the journal appearance workflow "journal spacing"
    When its real browser gestures are exercised
    Then neighboring one-line rows start 31px apart and keep their line height and indentation

  Scenario: Divider hides and restores navigator
    Given the journal appearance workflow "navigation"
    When its real browser gestures are exercised
    Then double-click keyboard sections zoom reload and overlay preserve navigator contracts
