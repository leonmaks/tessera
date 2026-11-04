Feature: Discoverable block structure commands with one physical keyboard prefix
  Scenario: BA01–BA10 block actions stay discoverable reversible and layout independent
    Given a journal with nested editable note meeting and task blocks
    When footer menu context menu and physical block shortcuts are exercised
    Then all block action browser scenarios preserve data focus and semantic history
