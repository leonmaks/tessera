@rich-editor-section-01
Feature: Editable disclosure sections with independent caret-row styles
  Title, supporting context and details stay inside the same saved block.
  Disclosure is presentation state and removing a wrapper retains its content and title style.
  The existing top block editing menu formats only the logical rich-text row at the caret.

  Scenario: RES01-01 Insert between existing paragraphs
    Given an editable block contains top-level paragraphs "A" and "B"
    And the collapsed caret is at the end of paragraph "A"
    When I choose "Вставить секцию"
    Then an expanded empty section appears between "A" and "B"
    And the caret is in its empty title and placeholders are not document text
    And the graph block identity metadata and descendants are unchanged

  Scenario Outline: RES01-02 Unsupported insertion preserves content
    Given the editor selection is <selection>
    When I inspect or attempt "Вставить секцию"
    Then the action is unavailable with a reason
    And the canonical document is unchanged
    Examples:
      | selection              |
      | inside a section title  |
      | inside a table cell     |
      | inside a column         |

  @section-creation-target
  Scenario: RES20-01 Selected text moves into the section body
    Given a top-level Heading 2 with a backwards selection of its middle word
    When I create a section around the selected fragment
    Then the selected fragment moves inside and the unselected styled fragments stay outside

  @section-creation-target
  Scenario: RES20-02 A section splits the row at the caret
    Given a top-level Heading 2 with a caret in its middle
    When I create an empty section at that caret
    Then both Heading 2 fragments survive on either side of the new section

  @section-creation-target
  Scenario: RES20-03 Named undo cancels the section creation
    Given a block with a backwards text selection and the editing menu open
    When I create a section and immediately click page Undo
    Then the exact previous draft and backwards selection are restored

  @section-creation-target
  Scenario: RES20-04 Saved undo retains typing that preceded section creation
    Given the editing menu is open and the block can accept typing at its caret
    When I type, create a section, wait for its save and click page Undo
    Then the section is removed and the previously typed text remains saved

  @section-creation-target
  Scenario: RES20-05 Saved block-menu undo replaces the visible document
    Given the block editor remains active during section autosave
    When I create a section, wait for its save and choose block Undo
    Then both the graph and the visible block show the pre-creation content

  @section-creation-target
  Scenario: RES20-06 Two pending creations do not leave intermediate graph history
    Given the editor holds typing that has yet to autosave
    When I create and immediately cancel two sections before saving
    Then saving keeps the earlier typing as the only graph history entry

  @section-creation-target
  Scenario: RES20-07 Recreating an undone section saves on confirmation
    Given a block with an existing supported selection and the section button available
    When I save the section, undo it, recreate it identically and confirm immediately
    Then the recreated section is present in the worker document

  Scenario: RES01-03 Edit title and body
    Given an expanded section has title "Обоснование" and body "Первый вариант"
    When I edit the title and body and apply supported bold formatting
    Then the canonical section retains the edited text marks and hard breaks

  Scenario Outline: RES01-04 Existing unusual content is preserved
    Given a saved schema-valid section contains <legacyContent>
    When I open the block for editing and save without changing that section
    Then the canonical section subtree is unchanged
    And content that cannot be edited safely is readable with an explanation
    Examples:
      | legacyContent               |
      | an unknown opaque node      |
      | an unusual parts arrangement |

  Scenario Outline: RES01-05 Toggle without graph mutation
    Given a saved expanded section is shown in <mode>
    When I activate its disclosure control twice
    Then its body is hidden and then shown
    And canonical bytes graph revision timestamps history and save queue are unchanged
    And disclosure alone does not start an editing pass
    Examples:
      | mode    |
      | reading |
      | editing |

  Scenario: RES01-06 Honour legacy initial state
    Given three saved sections have open true open false and no open attribute
    When each section is mounted afresh
    Then their initial visibility is expanded collapsed and collapsed
    And mounting emits no save intention

  Scenario: RES01-07 Unwrap a populated section
    Given the document contains A then a section with marked ordinary title T and body C D then B
    When I choose "Убрать секцию" on that section
    Then the document contains A then paragraph T then C then D then B
    And all marks and hard breaks are preserved
    And the caret is at the start of the first retained body text
    When I undo the wrapper removal
    Then the complete original section and surrounding content are restored

  Scenario: RES01-08 Unwrap an empty title
    Given a section has an empty title and a nonempty body
    When I choose "Убрать секцию" on that section
    Then its body remains in place without an extra title paragraph

  Scenario Outline: RES01-09 Save and reopen
    Given a newly created section has a nonempty edited title and body with bold text
    When autosave finishes and I <reopen>
    Then the same block retains the section boundaries title body and marks
    Examples:
      | reopen                   |
      | reload the web page      |
      | restart the desktop host |

  Scenario: RES01-10 Save exactly once and undo
    Given one pending section-content batch and an active block subscription
    When the batch is saved and the acknowledged content is submitted again
    Then one operationId one revision and one applied publication are observed
    When shared undo is executed
    Then the complete preceding document is restored with graph identity and membership unchanged

  Scenario Outline: RES01-11 Empty section follows empty-block settlement
    Given an edited block contains only an empty section and <descendants>
    When I end its editing pass
    Then the existing empty-block result is <result>
    And placeholder labels have not become saved text
    Examples:
      | descendants         | result                              |
      | no graph descendants | deletion reversible with undo      |
      | graph descendants    | retention of the block and children |

  Scenario: RES01-12 Recover after rejected save
    Given an edited section draft and a save adapter that rejects the write
    And its edited title is Heading 2 and its edited body row is Heading 4
    When autosave is attempted
    Then the complete unsaved section stays editable with the rejection reason
    And authoritative content is unchanged
    When I explicitly retry and the adapter accepts the write
    Then the complete draft and its independent Heading 2 and Heading 4 styles are saved exactly once

  Scenario: RES01-13 Stale edit is not overwritten
    Given my section draft is based on revision R
    And its edited title and body have independent heading styles
    And another writer has committed revision R plus one
    When my stale draft is submitted
    Then it is rejected without a graph mutation
    And reload retains authoritative content and my recoverable styled draft without overwriting

  Scenario Outline: RES01-14 Enter and commit preserve text
    Given the caret is inside the section <part>
    When I press <lineKey> and then Ctrl+Enter
    Then exactly one hard break is saved at the caret
    And no graph split or extra commit-time break occurs
    Examples:
      | part  | lineKey     |
      | title | Enter       |
      | title | Shift+Enter |
      | body  | Enter       |
      | body  | Shift+Enter |

  Scenario: RES01-15 Collapse with a body caret
    Given the caret is in the expanded section body
    When I collapse the section using its disclosure control
    Then focus is on the control with expanded false and no hidden caret
    When I activate the control using the keyboard
    Then its body reopens without a graph mutation

  Scenario: RES01-16 Continue after a final section
    Given a section is the last substantive content of a block
    When I navigate beyond its body and type "После секции"
    Then that text appears in a following paragraph of the same graph block
    And Backspace at a title or body boundary does not unwrap or merge graph blocks

  Scenario Outline: RES01-17 Presentation controls stay independent
    Given a <context> block has a section graph descendants and <presentation> presentation
    When I change section disclosure block sizing and descendant disclosure
    Then each control affects only its own presentation
    And the complete document stays reachable in full or editing view
    Examples:
      | context        | presentation |
      | ordinary page  | fullscreen   |
      | journal day    | fixed-height |
      | event field    | normal       |

  Scenario: RES01-18 Hidden references retain their meaning
    Given a closed section contains a genuine page reference and a code-marked page-looking literal
    When its document is saved and its reference projection is read
    Then only the genuine page reference is materialized
    And closed body text is present in the plain-text projection without disclosure labels

  @rich-editor-section-04
  Scenario: RES04-01 Choose style from the existing menu
    Given an edited block has two sections and its top editing menu is open
    When I inspect the existing "Меню редактирования" panel
    Then it contains one "Стиль строки" selector with ordinary text and Heading 1 through Heading 6
    And neither section has a separate style selector or a block-wide section-style setting

  @rich-editor-section-04
  Scenario: RES04-02 Style section titles independently
    Given sections A and B have ordinary titles and unchanged body paragraphs
    When I place the caret in title A and choose Heading 2 in the block editing menu
    And I place the caret in title B and choose Heading 3 in the same menu
    Then title A is Heading 2 and title B is Heading 3 with both bodies unchanged
    When I create another section
    Then its title is ordinary text regardless of the previously selected heading style

  @rich-editor-section-04
  Scenario: RES04-01 Existing heading shortcuts share current-row formatting
    Given two sections retain independent title and body styles
    And the caret is inside the first section title
    When I apply all existing heading shortcuts Ctrl+Alt+1 through Ctrl+Alt+6 and Ctrl+Alt+0
    Then every shortcut changes only that title and keeps the selection
    When I select multiple logical rows and use Ctrl+Alt+2
    Then all selected rows remain unchanged and formatting is unavailable

  @rich-editor-section-04
  Scenario: RES04-03 Style one body row
    Given a section body contains paragraphs P1 P2 and P3 with marked text in P2
    And the caret is in paragraph P2
    When I choose Heading 4 in the block editing menu
    Then only P2 becomes Heading 4 with its text marks and links unchanged
    And P1 P3 the section title and all sibling sections retain their content and styles

  @rich-editor-section-04
  Scenario Outline: RES04-04 Follow the caret without mutation
    Given row A is Heading 2 row B is Heading 3 and row C is ordinary text
    When I move the caret between A B and C using the <input>
    Then the selector shows Heading 2 Heading 3 and ordinary text for the respective rows
    And document graph revision timestamps save queue and history are unchanged
    Examples:
      | input    |
      | pointer  |
      | keyboard |

  @rich-editor-section-04
  Scenario Outline: RES04-05 Continue typing at the original position
    Given the caret is after "Alpha " and before "Beta Gamma" in the section <target>
    When I choose Heading 2 through the top block editing menu and type "X"
    Then the same target contains exactly "Alpha XBeta Gamma" with the caret after X
    And every other row retains its content and style
    Examples:
      | target   |
      | title    |
      | body row |

  @rich-editor-section-04
  Scenario Outline: RES04-06 Invalid target does not reuse an old row
    Given the previous formatting target was a title in block A
    And the current editing context is <context>
    When I inspect or attempt the row-style action
    Then it is unavailable with a reason and no row is changed
    And the previous target in block A is not formatted
    Examples:
      | context                                |
      | a selection spanning two logical rows  |
      | an opaque or nontext target            |
      | reading mode                           |
      | a completed editing pass               |
      | a new block with no valid caret target |

  @rich-editor-section-04
  Scenario: RES04-07 Change and undo one row style
    Given independent section styles have been saved
    When I change one row style save it and select that same style again
    Then one effective format action is saved once and the repeated style choice is a no-op
    When I undo the effective format action
    Then only its preceding row style is restored with all content and other styles retained

  @rich-editor-section-04
  Scenario Outline: RES04-08 Reopen independent styles
    Given title A is Heading 2 title B is Heading 3 and one body row is Heading 4
    When save completes and I <reopen> and switch between reading and editing
    Then those title and body levels persist independently with matching heading semantics
    Examples:
      | reopen                   |
      | reload the web page      |
      | restart the desktop host |

  @rich-editor-section-04
  Scenario: RES04-09 Read a legacy ordinary title
    Given a saved legacy section title has no heading level
    When I load the block and place the caret in its title
    Then the title and selector show ordinary text without rewriting or saving the document

  @rich-editor-section-04
  Scenario: RES04-10 Unwrap a heading title
    Given a section has a Heading 3 title with marks and a following body
    When I choose "Убрать секцию" on that section
    Then its title becomes a Heading 3 followed by the same body nodes with marks retained
    When I undo the wrapper removal
    Then the section and its independent title level are restored

  @rich-editor-section-04
  Scenario Outline: RES04-11 Save acknowledgement preserves the latest caret
    Given I changed the current row style with the caret after "Alpha " and before "Beta Gamma"
    And <manualMove>
    When its save is acknowledged or an unchanged snapshot is published and I type "X"
    Then the target text is exactly <expectedText> and no acknowledgement format action is emitted
    Examples:
      | manualMove                                              | expectedText         |
      | I keep the caret at its original position                | "Alpha XBeta Gamma"  |
      | I manually move the caret to the end before acknowledgement | "Alpha Beta GammaX" |

  @rich-editor-section-04
  Scenario: RES04-12 Wrapping does not change the target
    Given one logical rich-text row has a hard break and wraps onto visual lines in a narrow window
    When I place the caret in its wrapped fragment and choose Heading 2
    Then the logical row becomes Heading 2 with its text and hard break preserved
    And resizing or zoom does not change another row style or redirect the caret target

  @rich-editor-section-04
  Scenario Outline: RES04-13 Reject an invalid heading level
    Given a saved valid section and an incoming title heading level <level>
    When that document is submitted through the semantic save boundary
    Then the complete input is rejected with a visible reason before any graph mutation
    And canonical content revision and history remain unchanged and the input stays recoverable
    Examples:
      | level             |
      | integer zero      |
      | integer seven     |
      | a negative number |
      | a fraction        |
      | a string          |
      | null              |
