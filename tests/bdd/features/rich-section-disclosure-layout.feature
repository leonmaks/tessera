@rich-section-disclosure-layout
Feature: Rich section disclosure presentation
  Scenario Outline: RSD01 RSD02 RST03 Compact icon, guide and indent track disclosure
    Given a block with expanded ordinary and nested Heading 2 sections
    When I inspect disclosure in <mode>
    Then both sections use a shared text inset and their own centered guides
    And closing and reopening the child swaps its icon and guide without a graph write
    Examples:
      | mode    |
      | reading |
      | editing |

  Scenario: RSD03 Entering the editor preserves section formatting
    Given a block with expanded ordinary and nested Heading 2 sections
    When I click the block to enter its editor
    Then section typography and geometry match the reading surface

  Scenario: RST01 The editor starts with the current reading disclosure
    Given a block with locally reversed parent and child disclosure
    When I enter its editor without changing the reading disclosure
    Then the parent stays open and the child stays closed without a graph write

  Scenario: RST02 Final empty rows keep nested sections in place
    Given expanded sections with terminal hard breaks and an empty row
    When I click text after the blank rows to place the caret
    Then section bounds match the reading surface without a graph write

  Scenario Outline: RST04 Leaving the editor retains parent and child disclosure
    Given a saved-closed parent and saved-open child in the editor
    When I reverse both disclosures and leave the editor by <method>
    Then the reading parent is open and the child is closed without a disclosure write
    Examples:
      | method      |
      | confirm     |
      | other-block |

  Scenario: RST05 Saving an edit leaves disclosure local
    Given a saved-closed parent and saved-open child in the editor
    When I reverse both disclosures, edit the text and confirm
    Then reading shows the updated text and local disclosure with the original saved flags

  Scenario Outline: RST06 Restore local disclosure
    Given a saved-closed parent and saved-open child in reading
    Then local changes in <mode> survive reloading the application
    Examples:
      | mode    |
      | reading |
      | editing |

  Scenario: RST07 A different document uses its own disclosure defaults
    Given a saved-closed parent and saved-open child in reading
    When I change local disclosure in the mounted reader
    Then a replacement document starts with its saved disclosure

  Scenario: RST08 Nested heading text activates editing and the icon toggles disclosure
    Given a block with expanded ordinary and nested Heading 2 sections
    Then the nested reading icon toggles and its title click places the caret

  Scenario: RST08 Linked title keeps editing and link activation distinct
    Given a block with a linked nested Heading 2 title
    Then ordinary title clicks place the caret and explicit link gestures open the link

  Scenario Outline: RST09 Nested body text and disclosure survive a save and restart
    Given a block ending in a section with two nested siblings and an empty paragraph
    When I change disclosure, edit the nested body, save by <method> and reload
    Then the nested edit and all local open and closed states are restored
    Examples:
      | method   |
      | confirm  |
      | autosave |
