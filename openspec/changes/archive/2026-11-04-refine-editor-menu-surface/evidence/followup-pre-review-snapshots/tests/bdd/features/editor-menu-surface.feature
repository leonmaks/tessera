@editor-menu-surface
Feature: Flush sage editor menu
  Scenario Outline: Menu surface in each editor
    Given an editor menu surface case "<kind>"
    When Ctrl Shift P opens its real editor menu
    Then the menu has the requested sage background one pixel underline and no top gap

    Examples:
      | kind     |
      | ordinary |
      | journal  |
