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

  Scenario: Descendant triangle points toward the toggle action
    Given a nested journal parent child and leaf
    When descendants are toggled by pointer Enter and Space in reading and editing
    Then hidden children show a right triangle and revealed children a down triangle without graph changes
