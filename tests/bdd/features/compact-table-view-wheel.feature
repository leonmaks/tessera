@compact-table-view-wheel
Feature: Continue scrolling from compact table settings

  Scenario: TVW01 Fixed-pointer wheel navigation and Escape
    Given a short table in the compact settings workspace
    When the user wheels from the end of settings to the table and back at a fixed pointer position
    Then Escape restores the original table position and removes temporary space

  Scenario: TVW02 Normal settings retain their own scrolling
    Given table settings are open in the ordinary view with overflow
    When the user keeps wheeling after the end of the form
    Then the document does not scroll
