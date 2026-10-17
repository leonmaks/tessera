@basic-journal-blocks
Feature: Basic journal blocks keep content and tree identity while changing their view
  Scenario: A chosen height is independent of content and descendants
    Given a basic journal block with a chosen height of 173 pixels
    When its content presentation cycles three times
    Then its original view and chosen height remain unchanged

  Scenario: The real journal exposes the three text cases and safe sizing
    Given journal 2026-10-14 with short, long and multiline rich blocks
    When its content, descendants, lower edges and editing are used
    Then the browser verifies shared identity, safe saving and independent views
