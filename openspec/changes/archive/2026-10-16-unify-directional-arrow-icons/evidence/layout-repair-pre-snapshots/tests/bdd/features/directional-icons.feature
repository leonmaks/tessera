@directional-icons
Feature: One supplied arrow for navigation and disclosure
  Scenario Outline: Direction rotates one supplied geometry
    Given the supplied decorative directional arrow
    When its direction is "<direction>"
    Then the supplied filled geometry has rotation <degrees> degrees
    Examples:
      | direction | degrees |
      | right     | 0       |
      | down      | 90      |
      | left      | 180     |
      | up        | 270     |

  Scenario: Real controls retain identity and graph state
    Given live navigation, project, field, content and journal buttons
    When their directions and disclosure states change
    Then the browser controls retain the same arrow and unchanged graph
