@journal-block-types
Feature: Journal block types retain all content and metadata
  Scenario: Note meeting task use the same durable block
    Given journal blocks with rich text and nested children
    When a block changes type and optional time or dates are saved
    Then summaries popovers validation and reload preserve all content and hidden attributes
