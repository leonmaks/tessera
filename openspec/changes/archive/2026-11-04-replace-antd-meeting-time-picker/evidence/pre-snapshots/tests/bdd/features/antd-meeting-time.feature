@antd-meeting-time
Feature: Lazy Tessera styled Ant meeting time selection
  Scenario: Real controls retain optional strict HH24 capture
    Given journal and event time controls using the worker semantic boundary
    When keyboard input and Ant hour minute choices are exercised
    Then first-open loading optional values retry and lossless type switching work in the real browser
