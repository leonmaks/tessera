@rich-nested-sections
Feature: rich-editor-section-18 saved nested sections retain cursor behavior
  Scenario Outline: Every nested blank line is reachable with identical typography
    Given a safe saved section at depth <depth> with <part> <heading> <styled> and 3 blank rows
    When both vertical arrows traverse all nested blank rows
    Then nested font size caret and authoritative snapshot remain unchanged
    Examples:
      | depth | part  | heading  | styled  |
      | 1     | title | ordinary | default |
      | 1     | body  | heading  | custom  |
      | 2     | title | heading  | default |
      | 2     | body  | ordinary | custom  |
      | 3     | title | ordinary | default |
      | 3     | title | heading  | custom  |
      | 3     | body  | ordinary | default |
      | 3     | body  | heading  | custom  |
  Scenario Outline: Leading and trailing nested blanks keep their geometry and typography
    Given a saved nested <part> with <heading> <styled> <edge> empty rows
    When the user traverses nested edge blanks in both directions
    Then nested edge typography and snapshot remain unchanged
    Examples:
      | part  | heading  | styled  | edge     |
      | title | ordinary | default | leading  |
      | body  | heading  | custom  | leading  |
      | title | heading  | default | trailing |
      | body  | ordinary | custom  | trailing |
  Scenario Outline: Typing on the reached nested blank saves exactly once and undoes
    Given a safe saved section at depth 3 with <part> heading custom and 3 blank rows
    When the user moves upward to a nested blank types X saves and undoes
    Then only that nested insertion was saved and undo restored the complete document
    Examples:
      | part  |
      | title |
      | body  |
