@rich-vertical-navigation
Feature: Vertical arrows visit every empty hard-break row
 Scenario Outline: RVN01 Up visits each empty row
  Given a vertical navigation <context> with <count> empty rows
  When the user moves upward through the empty rows
  Then every empty row is visited upward before the preceding text
  And the vertical navigation snapshot is unchanged
  Examples:
   |context|count|
   |paragraph|1|
   |paragraph|3|
   |heading|2|
   |summary|2|
   |body|3|
 Scenario Outline: RVN02 Down visits each empty row
  Given a vertical navigation <context> with <count> empty rows
  When the user moves downward through the empty rows
  Then every empty row is visited downward before the following text
  And the vertical navigation snapshot is unchanged
  Examples:
   |context|count|
   |paragraph|1|
   |paragraph|3|
   |heading|2|
   |summary|2|
   |body|3|
 Scenario Outline: RVN03 Leading and trailing rows remain reachable
  Given a vertical navigation paragraph with 2 <edge> empty rows
  When the user moves through those edge empty rows
  Then the edge empty rows are visited individually
  And the vertical navigation snapshot is unchanged
  Examples:
   |edge|
   |leading|
   |trailing|
 Scenario: RVN04 Font size zoom and painted caret stay consistent
  Given a vertical navigation body with 2 styled empty rows
  When the user inspects typography and native caret while moving vertically
  Then effective font size and painted caret remain consistent
  And the vertical navigation snapshot is unchanged
 Scenario: RVN05 Navigation commits nothing
  Given a vertical navigation paragraph with 3 empty rows
  When the user traverses empty rows in both directions repeatedly
  Then the vertical navigation snapshot is unchanged
 Scenario: RVN06 Typing after upward movement saves exactly at the empty row
  Given a vertical navigation paragraph with 2 empty rows
  When the user moves up types a character saves and undoes
  Then the inserted character was between the original breaks and undo restores the document
 Scenario: RVN07 Modified key and toolbar ownership are retained
  Given a vertical navigation paragraph with 2 empty rows
  When the user extends a selection with Shift and traverses menu controls
  Then the existing selection and control behavior remains usable without a graph mutation
 Scenario: RVN08 Plain row and visual boundary stay with their existing navigation
  Given a vertical navigation ordinary paragraph without empty rows
  When the user moves to its boundaries with ordinary arrows
  Then the empty row repair does not change content or focus ownership
