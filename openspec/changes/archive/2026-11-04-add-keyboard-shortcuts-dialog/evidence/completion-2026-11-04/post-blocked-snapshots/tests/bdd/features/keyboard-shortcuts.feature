Feature: Discover current keyboard shortcuts without affecting notes
  Scenario: KS01-KS05 Contextual movable keyboard reference
    Given the existing shell and a journal draft
    When shortcut help is opened filtered dragged and closed
    Then all five real shortcut reference browser scenarios pass

  Scenario: Settings presentation preserves a journal day containing a note
    Given the Settings revision fixture uses a canonical journal day with a saved note
    When the journal date format changes and the day is revisited and reloaded
    Then the real Settings browser scenarios preserve revision and persisted presentation
