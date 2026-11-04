Feature: Rich articles remain editable within one Tessera block
  Scenario: RP01-RP06 Clipboard persistence and article layout
    Given the operator article with two tables and four linked references
    When rich HTML Markdown and literal content are pasted into isolated journal notes
    Then all six article structure save retry undo and layout scenarios pass

  Scenario: RP07 Protected code and genuine rich references
    Given rich code and ordinary references share the same article block
    When the document is saved through semantic outliner commands
    Then the authoritative reference regression and property scenarios pass
