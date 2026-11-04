Feature: Sibling and full-tree block focus navigation
  Scenario: BN01 BN02 BN03 BN04 BN05 preserve focus input and ownership across block traversal
    Given a journal with nested and collapsed editable blocks
    When physical Ctrl Page shortcuts traverse siblings and full trees
    Then navigation reveal save retry and focus ownership scenarios pass
