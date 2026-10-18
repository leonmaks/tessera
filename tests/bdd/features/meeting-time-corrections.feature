Feature: Predictable meeting time selection and reset
  Scenario: MT01 MT02 MT03 MT04 minute-first shifting reset and local errors
    Given a journal meeting with shared typed optional time metadata
    When default minutes start changes reset and rejected drafts are exercised
    Then corrected times atomic reset and local form errors pass in the real browser
