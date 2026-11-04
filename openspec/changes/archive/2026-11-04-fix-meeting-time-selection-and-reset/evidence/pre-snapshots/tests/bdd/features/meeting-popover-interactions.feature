Feature: Stable meeting time window interactions
  Scenario: MP01 MP02 MP03 MP04 move close duration and cached hour cursor
    Given a journal meeting with optional times and a reusable time window
    When its padding close duration and cached hours are exercised
    Then the stable window and retained unsaved drafts pass in the real browser
