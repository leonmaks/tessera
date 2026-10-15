# Planning BDD source. No runtime step definitions or production tests are added by this planning change.
@project-journals
Feature: Shared project journals in one DB graph
  One canonical event and its blocks are edited through several dated and project views.

  @PJ01 @ui @admission
  Scenario: PJ01 Empty catalog is available without mutation
    Given an open DB graph without project nodes
    When Projects is selected
    Then its catalog must be empty and offer creation
    And graph revision must remain unchanged

  @PJ02 @domain
  Scenario: PJ02 Create an initiative under a group
    Given a live group G
    When an initiative I is created under G
    Then I must appear under G with a persistent UUID and an initiative marker
    And observers must see one complete operation

  @PJ03 @domain
  Scenario: PJ03 Promote initiative without changing identity
    Given initiative I has content and associated event E
    When I is promoted to a project
    Then I must keep its UUID, content and association with E
    And its type marker must become Project in all projections

  @PJ04 @domain
  Scenario: PJ04 Name collision cannot reclassify another page
    Given ordinary page U already has title CRM
    When project creation requests the same title
    Then the command must fail with an actionable collision message
    And U, its class and graph revision must remain unchanged

  @PJ05 @domain
  Scenario: PJ05 Reparent a project subtree
    Given project P has child Q and both have associated events
    When P is moved beneath group G
    Then P and Q must keep their UUIDs and relative parentage
    And event associations and block parentage must remain unchanged

  @PJ06 @domain
  Scenario: PJ06 Reject a project hierarchy cycle
    Given P is an ancestor of Q
    When P is moved below Q
    Then the move must be rejected
    And the tree, facts and revision must remain unchanged

  @PJ07 @runtime
  Scenario: PJ07 Opening a project journal creates no storage node
    Given project P has event E
    When P's Journal is opened repeatedly
    Then E must be displayed with its original UUID
    And no extra page, block or transaction must be created

  @PJ08 @runtime
  Scenario Outline: PJ08 Each event kind shares identity across views
    Given a <eventKind> E is associated with projects A and B
    When E is opened from the general journal, A, B and its ordinary-page address
    Then every view must resolve the same event UUID and owned block UUIDs
    And no content copy must be stored for a view

    Examples:
      | eventKind |
      | meeting   |
      | task      |
      | note      |

  @PJ09 @domain
  Scenario: PJ09 Associate one meeting with two projects
    Given meeting M is associated with A
    When association B is added twice
    Then A and B must each show M once and the general journal must show M once per date
    And the repeated association must be a no-op without another revision

  @PJ10 @domain
  Scenario: PJ10 Unlink one project preserves all content
    Given E belongs to A and B and has a written protocol
    When association A is removed
    Then E must disappear from A and remain in B and the general journal
    And E, its protocol and all block UUIDs must remain unchanged

  @PJ11 @domain
  Scenario: PJ11 Removing the last association returns the event to the inbox
    Given E is associated only with A
    When association A is removed
    Then E must appear in the general journal's Without Project selection
    And E must not be deleted or moved to another content page

  @PJ12 @domain
  Scenario Outline: PJ12 Invalid relation target is rejected atomically
    Given event E and an invalid relation target <target>
    When E is associated with <target>
    Then the command must fail with an actionable target error
    And no association or revision must be added

    Examples:
      | target        |
      | group G       |
      | absent node X |

  @PJ55 @domain
  Scenario: PJ55 Create and associate a missing topic inline
    Given saved event E and no project named New Topic
    When the user creates initiative New Topic from E's association field
    Then the initiative and E's reference to it must appear after one complete operation
    And E's text, UUID and editing context must remain available in the card

  @PJ13 @ui
  Scenario: PJ13 Capture inside a project prefills its association
    Given P's Journal is open at date D
    When the user starts a meeting and enters text
    Then the meeting must acquire date D and association P without another form
    And text must belong to one canonical event

  @PJ14 @ui @admission
  Scenario: PJ14 Capture first and classify later
    Given the general journal is open at D
    When the user starts a note and immediately types text without a title or project
    Then a dated note with an automatic title must be saved
    And it must appear in the general journal and Without Project selection

  @PJ15 @ui
  Scenario: PJ15 Untouched provisional capture creates nothing
    Given a new capture was opened but no content or metadata was edited
    When it is dismissed
    Then no event, empty template or transaction must remain

  @PJ16 @runtime
  Scenario: PJ16 Draft survives held creation and reload
    Given event creation acknowledgement is held
    When the user types the final character and the document is reloaded after its draft is persisted
    Then that full text and the same pending creation identity must be restored
    And the draft must not be dropped merely because its block is not yet live

  @PJ17 @runtime
  Scenario: PJ17 Lost acknowledgement does not duplicate an event
    Given creation O committed but its response was lost and the worker restarted
    When the identical creation O is retried and its latest draft is saved
    Then exactly one event with the original UUID must exist
    And creation replay must not advance revision or overwrite newer draft text

  @PJ18 @domain
  Scenario: PJ18 Failed composite creation leaves no partial data
    Given creation includes event, schema, association and content structure
    When one assertion or persistence step fails before commit
    Then none of those changes must be visible
    And revision must stay unchanged and draft input must remain recoverable

  @PJ19 @runtime
  Scenario: PJ19 Same displayed title does not merge events
    Given two distinct meeting creations use the same displayed title and recording date
    When both creations are acknowledged
    Then they must have different event UUIDs and independent owned blocks
    And neither must reuse the other's page through ordinary title lookup

  @PJ52 @runtime
  Scenario: PJ52 Reversed creation cannot resurrect through old replay
    Given creation O committed and was subsequently reversed by undo
    When an old pending copy of O is encountered during recovery
    Then the deleted event must not be automatically resurrected
    And its unsaved text must remain available for deliberate recovery

  @PJ57 @domain
  Scenario: PJ57 Conflicting creation replay is rejected
    Given creation O committed with one semantic payload
    When O is reused with a different event UUID or creation payload
    Then the request must fail as an operation conflict
    And graph facts and revision must remain unchanged

  @PJ59 @runtime
  Scenario: PJ59 Draft storage failure remains visible and recoverable
    Given creation acknowledgement is held and writing the draft session fails
    When the user enters content
    Then that content must remain copyable in the current capture with a visible persistence error
    And no success claim or transition discarding that unacknowledged input must occur

  @PJ20 @domain
  Scenario: PJ20 Invalid recording date is rejected
    Given a new or existing event
    When its recording date is missing or is an impossible date such as 2031-02-29
    Then the command must fail without graph changes
    And the previous value or unsaved input must remain available

  @PJ21 @runtime
  Scenario: PJ21 Host time zone cannot shift a dated event
    Given E has recording date 2031-03-19 and local time 10:30
    When the host time zone or journal display format changes
    Then E must remain grouped under 2031-03-19 and show local time 10:30
    And neither E nor its date property must be rewritten

  @PJ56 @runtime
  Scenario: PJ56 Date correction regroups the same event
    Given note E is recorded on D and is associated with A and B
    When its recording date is corrected to D2
    Then all journal views must group that same E under D2
    And E's UUID and every content block's UUID and parentage must remain unchanged

  @PJ22 @runtime
  Scenario: PJ22 One task is visible on recording start and due dates
    Given T was recorded on 2031-03-19, starts on 2031-03-21 and is due on 2031-03-25
    When the general and associated project journals are read
    Then the respective dates must show Recorded, Start and Due roles for the same T UUID
    And all rows must open the same owned content

  @PJ23 @runtime
  Scenario: PJ23 Equal task dates coalesce roles
    Given T's recording, start and due dates are equal
    When its date is displayed
    Then T must appear once with all three date roles

  @PJ24 @runtime
  Scenario: PJ24 Task status changes everywhere
    Given T is Todo and is associated with A and B
    When T is changed to Doing from B
    Then A, B, the general journal and task queries must observe Doing after commit
    And no second task-state authority must exist

  @PJ25 @runtime
  Scenario: PJ25 Repeating task keeps existing completion semantics
    Given T repeats daily and starts on D
    When T is completed
    Then the same T UUID must acquire its existing configured next status and next scheduled date in one operation
    And its recording date and owned text must remain unchanged

  @PJ26 @runtime
  Scenario: PJ26 Existing journal blocks are not migrated on read
    Given day D owns blocks B and C and a new event E is dated D
    When D is displayed
    Then B and C must remain their original daily content and E must appear as an event reference
    And no text, hierarchy, UUID or revision must change

  @PJ27 @runtime
  Scenario: PJ27 Empty daily page cleanup leaves shared events
    Given the opened physical day D is empty and independent event E is dated D
    When the user leaves D
    Then existing empty-day cleanup must affect only the physical day
    And E must remain live and visible in the date and project projections

  @PJ28 @runtime
  Scenario: PJ28 Promote a legacy block without copying content
    Given B has descendants and is owned by daily page D
    When B is promoted into a new note event E dated D
    Then B and its descendants must keep their UUIDs, rich documents and relative order under E
    And page membership and event metadata must change atomically without a copied B

  @PJ29 @ui
  Scenario: PJ29 Collapse a universal content field
    Given M has multiple notes and minutes blocks
    When Notes or Minutes is collapsed and expanded
    Then that field must change only its visibility
    And all content, block UUIDs and revision must remain unchanged

  @PJ30 @ui
  Scenario: PJ30 Minutes edited through B are seen through A
    Given meeting M is associated with A and B
    When its Minutes is edited and acknowledged in B's view
    Then A's view and the general journal must show the same saved text
    And the Minutes block UUIDs must be unchanged

  @PJ31 @ui
  Scenario: PJ31 Participants are unique references
    Given live participant page U
    When U is added twice to M and then renamed
    Then M must contain one participant reference to U and show U's current label
    And no duplicate participant entity or string-valued copy must be created

  @PJ48 @runtime
  Scenario: PJ48 Empty body settle does not delete an event
    Given E has typed date metadata and an emptied content leaf
    When that editing pass ends
    Then the existing empty-leaf rule must remove only that eligible content leaf
    And E and its labelled field structure must remain live

  @PJ32 @runtime
  Scenario: PJ32 Rejected event save retains source context
    Given M is being edited through A and saving is rejected
    When navigation requests B or the general journal
    Then A, its address and the full draft must remain available
    And explicit retry must complete saving before the target context is published

  @PJ33 @runtime
  Scenario: PJ33 Newer input survives an older acknowledgement
    Given M's earlier content acknowledgement is held
    When the user enters differing newer text before releasing it
    Then the older acknowledgement must not clear or overwrite the newer draft
    And navigation must wait for the final input to be acknowledged

  @PJ34 @runtime
  Scenario: PJ34 Stale association edit preserves its intention
    Given association removal was submitted against an old revision
    When the worker rejects it as stale
    Then the committed graph must remain unchanged and the intended removal must stay retryable
    And retry must validate against refreshed authority rather than overwrite an unrelated association

  @PJ35 @runtime
  Scenario: PJ35 Late projection cannot replace a new context
    Given A's query is pending and B is now committed as active context
    When A's result arrives with an old generation or revision
    Then B's navigator and main view must remain coherent

  @PJ36 @runtime
  Scenario: PJ36 Reading different views leaves the graph unchanged
    Given saved E is linked to A and B and no legacy lifecycle cleanup is due
    When general journal, A, B and E's ordinary-page view are visited and filtered
    Then all graph facts and revision must remain unchanged

  @PJ49 @runtime
  Scenario: PJ49 Journal query is bounded and deterministic
    Given unchanged graph data with equal-time events and configured query limits
    When the same journal query is executed twice or exceeds its limit
    Then successful results must have identical canonical ordering
    And an over-limit query must return an error without partial rows

  @PJ58 @runtime
  Scenario: PJ58 Invalid projection cannot replace the last good view
    Given a valid committed project context is displayed
    When a projection reply has malformed UUIDs, mismatched scope or unsupported schema version
    Then that reply must be rejected with a recoverable error
    And it must not create graph state or publish corrupted navigator or main content

  @PJ37 @ui
  Scenario Outline: PJ37 New addresses resolve in web and desktop
    Given live project P and event E associated with P
    When address <address> is directly opened in the <shell> shell
    Then they must show the addressed canonical identities and survive reload
    And old ordinary-page and journal-day addresses must retain their behavior

    Examples:
      | shell   | address                        |
      | web     | /projects/P                    |
      | web     | /projects/P/journal            |
      | web     | /projects/P/journal/E          |
      | web     | /events/E                      |
      | desktop | /projects/P                    |
      | desktop | /projects/P/journal            |
      | desktop | /projects/P/journal/E          |
      | desktop | /events/E                      |

  @PJ38 @ui
  Scenario: PJ38 Address cannot create a missing association
    Given E is live but is not associated with P
    When P's scoped address for E is opened
    Then the view must explain the scope mismatch and offer E's canonical address
    And no association, event or revision must be created

  @PJ39 @ui
  Scenario: PJ39 History returns to the same event in its original context
    Given E was visited through the general journal and P's journal
    When Back, Forward or an explicit reload is requested
    Then the matching addressed context must return with E's original UUID
    And pending edits must be acknowledged before an in-app transition

  @PJ40 @ui
  Scenario: PJ40 Restore project view preferences safely
    Given saved project expansion, kind/date filters and scroll positions
    When the section is restored or those preferences are malformed
    Then valid preferences must restore without activating an editor and malformed values must fall back safely
    And no event or project must be created

  @PJ41 @domain
  Scenario: PJ41 Bootstrap conflict cannot alter existing schema
    Given a reserved feature schema identity has incompatible stored meaning
    When first project or event creation is requested
    Then the command must report a schema conflict and retain input
    And no schema, user entity or revision must change

  @PJ42 @domain
  Scenario: PJ42 Undo respects content and relation operation order
    Given E was linked to B and its Notes was then edited
    When undo is executed once and then again
    Then the first undo must reverse the latest content operation and the second must reverse the association operation
    And E and its unrelated association A must remain live without dangling membership

  @PJ43 @ui
  Scenario: PJ43 Descendant rollup is explicit and deduplicated
    Given P contains Q and E is associated with both P and Q
    When P's journal toggles Include Descendants
    Then direct and rolled-up scopes must be distinguished and E must occur once per date
    And no association or revision must change

  @PJ44 @ui
  Scenario: PJ44 Future capture needs no preparatory graph page
    Given future date D has no physical daily page
    When D is selected and a task is then recorded there
    Then selection alone must create nothing and the saved task must be projected at D
    And it must not require a copied event under a new daily page

  @PJ45 @runtime
  Scenario: PJ45 Missing event stays missing
    Given an explicit event address whose target is absent and no valid pending creation exists
    When that address is opened or a stale cached row is selected
    Then not-found state must be shown without silently changing the address
    And no entity or transaction must be created

  @PJ51 @runtime
  Scenario: PJ51 Foreign workspace intent cannot replay automatically
    Given a saved capture intent belongs to another runtime scope
    When this workspace starts
    Then its text must remain available for deliberate recovery
    And the intent must not create or modify an entity in this graph automatically

  @PJ53 @runtime
  Scenario: PJ53 Reopen preserves graph identity without view mutations
    Given a DB graph initialized with graph identity G and existing user pages
    When its worker is restarted and Projects is opened after readiness
    Then scoped reads must still report G
    And user page facts must remain unchanged and reopening or selecting Projects must create no additional identity transaction

  @PJ54 @runtime
  Scenario: PJ54 Conflicting graph identities fail before capture
    Given stored system metadata declares multiple incompatible graph identities
    When runtime initialization is attempted
    Then the runtime must report an initialization error before accepting capture
    And no metadata, user content or revision must be changed

  @PJ46 @domain
  Scenario Outline: PJ46 Promote a generic note without losing its notes
    Given note E has written content and associations
    When E is promoted to <eventKind>
    Then its UUID, content blocks and associations must remain unchanged
    And relevant typed fields must become available after one commit

    Examples:
      | eventKind |
      | Meeting   |
      | Task      |

  @PJ47 @domain
  Scenario: PJ47 Unsupported kind conversion preserves all data
    Given M is a meeting with written Minutes or T is a task with task dates
    When an unsupported conversion to another kind is submitted
    Then it must be rejected without changing type, content, metadata or revision

  @PJ50 @ui
  Scenario: PJ50 Unsupported graph mode cannot accept creation
    Given an unsupported graph runtime
    When Projects or capture is requested
    Then the missing capability must be explained
    And no simulated persisted project or event must be displayed

  @PJ60 @ui
  Scenario: PJ60 First creation acknowledgement preserves the active editor
    Given a provisional capture has an active editor with a caret inside newer text
    When its first creation acknowledgement arrives
    Then the editor DOM, caret and latest document must remain intact
    And no duplicate event row or automatic context transition must be introduced
