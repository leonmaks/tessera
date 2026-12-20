@rich-editor-row-typography
Feature: Independent row typography and consistent native caret

  Scenario: RTY01 Inspect current values without saving
    Given a typography block contains ordinary text and independently styled title and body rows
    When I move the typography caret between those rows
    Then font and pixel size fields follow the effective row without saving

  Scenario: RTY02 Inspect and normalize mixed legacy font marks
    Given a typography row contains mixed canonical font marks and a marked link
    When I select the mixed text and set its font size
    Then only size overrides of that row normalize and other marks and links remain

  Scenario Outline: RTY03 Configure only the current logical row
    Given independently styled typography sections with the caret in the <target>
    When I choose a font and confirm a size in the existing block menu
    Then only the current logical row changes with its caret and neighbors retained
    Examples:
      | target        |
      | paragraph     |
      | heading       |
      | section title |
      | body row      |

  Scenario: RTY04 Font size does not change semantic heading level
    Given a saved typography heading is H2
    When I set its text size to sixteen pixels and reopen it
    Then it remains H2 at sixteen pixels in reading and editing
    When I explicitly choose Heading 2 again
    Then its standard heading size returns and siblings remain unchanged

  Scenario: RTY05 Persist an empty section title style
    Given an empty typography section title
    When I change its font and size and save and reopen
    Then its font and size survive without placeholder text in the document

  Scenario: RTY06 Invalid values and targets do not mutate content
    Given a typography block and recorded canonical bytes
    When invalid numeric values and unsupported selections attempt formatting
    Then no typography mutation occurs and a reason is available

  Scenario: RTY07 Keyboard confirmation cancellation and caret continuity
    Given a reversed typography selection within one row
    When I edit size with Escape Enter and Tab through the menu
    Then only confirmed size applies once and the editing selection remains valid

  Scenario: RTY08 Native caret stays the same on the empty hard-break line
    Given a long unformatted typography paragraph with two consecutive hard breaks
    When I move the native caret between its text and empty line
    Then the painted caret heights agree within one pixel and fields show Inter fourteen
    When I type on the empty hard-break line
    Then the typed text appears between the original breaks without a structural split

  Scenario: RTY09 One semantic batch repeat and undo
    Given a pending typography edit and an active block subscription
    When the edit is saved repeated and undone through the actual semantic runtime
    Then one effective batch commits and undo restores the preceding complete document

  Scenario: RTY10 Rejected and stale typography drafts remain recoverable
    Given independently styled typography title and body rows
    When a save is rejected or becomes stale and retry is attempted
    Then the complete styled draft remains recoverable without overwriting foreign content

  Scenario: RTY11 Legacy font marks roundtrip and invalid overrides reject
    Given canonical typography font marks and invalid override fixtures
    When the actual codec editor and semantic save boundary process them
    Then legacy data stays intact and every invalid override is rejected atomically

  Scenario: RTY12 Reachable narrow typography controls
    Given a narrow typography editor with its existing menu open
    When the two new fields are used with keyboard and pointer
    Then the controls remain reachable with no duplicate toolbar or covered text
