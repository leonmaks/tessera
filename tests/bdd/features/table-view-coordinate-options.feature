@table-view-coordinate-options
Feature: Personal table-view coordinate choices remain exact after edits
 Scenario: CEM07 Numeric choices survive sort and follow structural dimensions
  Given TVCO: the permanent table coordinate-choice fixture
  When TVCO: the table is sorted and both dimensions grow and shrink
  Then TVCO: all coordinate values and sorted data remain correct

 Scenario: CEM10 Delayed keyboard opening precedes pointer group navigation
  Given TVCO: the permanent keyboard-opening schedule fixture
  When TVCO: the second keyboard menu opening overlaps attempted pointer navigation
  Then TVCO: both named coordinate scenarios pass with exact choices and no competing parent pointer toggle
