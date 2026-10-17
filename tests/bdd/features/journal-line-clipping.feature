@journal-line-clipping
Feature: Journal line and resize presentation
  Scenario: Text tail and its triangle transition at the same midpoint
    Given basic journal blocks with hierarchy and multiline rich text
    When the user crosses a text-line midpoint while resizing
    Then the browser preserves one last text line with its marker and stable delayed resize styling
