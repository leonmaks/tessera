# Project Journals Specification

## Purpose

Define DB-graph project hierarchies and dated meeting, task and note views that share canonical entities, editable blocks and acknowledged persistence across the workspace.

## Requirements

### Requirement: Project navigation uses live typed graph nodes
The Projects section SHALL provide a live graph-backed catalog of groups, projects and initiatives. Groups SHALL organize the hierarchy, while projects and initiatives SHALL expose a scoped Journal child view. The catalog and scoped Journal views SHALL NOT create duplicate storage graphs or synthetic persisted event copies. An empty catalog SHALL offer creation rather than report provider unavailability. File-graph support is not selected by this capability.

#### Scenario: PJ01 Empty catalog is available without mutation
- **GIVEN** an open DB graph without project nodes
- **WHEN** Projects is selected
- **THEN** its catalog SHALL be empty and offer creation
- **AND** graph revision SHALL remain unchanged

#### Scenario: PJ02 Create an initiative under a group
- **GIVEN** a live group G
- **WHEN** an initiative I is created under G
- **THEN** I SHALL appear under G with a persistent UUID and an initiative marker
- **AND** observers SHALL see one complete operation

### Requirement: Project hierarchy preserves identity and rejects cycles
Project-node parentage SHALL form an ordered tree with at most one parent per node. Its parentage SHALL be independent of block-content parentage. Reparenting SHALL preserve project UUIDs, descendants, event associations and content. Project and group names SHALL follow the existing ordinary-page title uniqueness boundary; an existing ordinary page SHALL NOT be silently reclassified. An initiative SHALL be promotable to a project without a new identity.

#### Scenario: PJ03 Promote initiative without changing identity
- **GIVEN** initiative I has content and associated event E
- **WHEN** I is promoted to a project
- **THEN** I SHALL keep its UUID, content and association with E
- **AND** its type marker SHALL become Project in all projections

#### Scenario: PJ04 Name collision cannot reclassify another page
- **GIVEN** ordinary page U already has title CRM
- **WHEN** project creation requests the same title
- **THEN** the command SHALL fail with an actionable collision message
- **AND** U, its class and graph revision SHALL remain unchanged

#### Scenario: PJ05 Reparent a project subtree
- **GIVEN** project P has child Q and both have associated events
- **WHEN** P is moved beneath group G
- **THEN** P and Q SHALL keep their UUIDs and relative parentage
- **AND** event associations and block parentage SHALL remain unchanged

#### Scenario: PJ06 Reject a project hierarchy cycle
- **GIVEN** P is an ancestor of Q
- **WHEN** P is moved below Q
- **THEN** the move SHALL be rejected
- **AND** the tree, facts and revision SHALL remain unchanged

### Requirement: A scoped journal is a reference projection
The Journal child of a project or initiative SHALL show references to canonical events associated with that node. Opening or expanding that child SHALL NOT create a second journal-owned event or change an event's content ownership. Meeting, task and note views SHALL retain event UUID and owned block UUIDs in the general journal, every associated project journal and the ordinary-page editor.

#### Scenario: PJ07 Opening a project journal creates no storage node
- **GIVEN** project P has event E
- **WHEN** P's Journal is opened repeatedly
- **THEN** E SHALL be displayed with its original UUID
- **AND** no extra page, block or transaction SHALL be created

#### Scenario: PJ08 Each event kind shares identity across views
- **GIVEN** a meeting, task or note E is associated with projects A and B
- **WHEN** E is opened from the general journal, A, B and its ordinary-page address
- **THEN** every view SHALL resolve the same event UUID and owned block UUIDs
- **AND** no content copy SHALL be stored for a view

### Requirement: Event associations are many-to-many relations
An event SHALL support zero or more distinct live project or initiative references. Adding an association SHALL change only the relation and corresponding projections. Removing an association SHALL NOT delete the event, its text, other associations or content blocks. A group or missing node SHALL NOT be accepted as a project target. The general journal SHALL list an event once per date, regardless of how many projects it references. The event card SHALL offer creating and naming a missing project or initiative and associating it in one atomic operation without leaving the card.

#### Scenario: PJ09 Associate one meeting with two projects
- **GIVEN** meeting M is associated with A
- **WHEN** association B is added twice
- **THEN** A and B SHALL each show M once and the general journal SHALL show M once per date
- **AND** the repeated association SHALL be a no-op without another revision

#### Scenario: PJ10 Unlink one project preserves all content
- **GIVEN** E belongs to A and B and has a written protocol
- **WHEN** association A is removed
- **THEN** E SHALL disappear from A and remain in B and the general journal
- **AND** E, its protocol and all block UUIDs SHALL remain unchanged

#### Scenario: PJ11 Removing the last association returns the event to the inbox
- **GIVEN** E is associated only with A
- **WHEN** association A is removed
- **THEN** E SHALL appear in the general journal's Without Project selection
- **AND** E SHALL not be deleted or moved to another content page

#### Scenario: PJ12 Invalid relation target is rejected atomically
- **GIVEN** event E and group G or absent project X
- **WHEN** E is associated with G or X
- **THEN** the command SHALL fail with an actionable target error
- **AND** no association or revision SHALL be added

#### Scenario: PJ55 Create and associate a missing topic inline
- **GIVEN** saved event E and no project named New Topic
- **WHEN** the user creates initiative New Topic from E's association field
- **THEN** the initiative and E's reference to it SHALL appear after one complete operation
- **AND** E's text, UUID and editing context SHALL remain available in the card

### Requirement: Capture starts with content rather than required classification
The journal SHALL offer quick capture for a meeting, task or note, with Note as the generic default. The selected date SHALL prefill the required recording date. A project journal SHALL prefill its project reference. The title, participants and project selection SHALL NOT be prerequisites for entering text. Merely opening and dismissing an untouched provisional capture SHALL create no graph data; the first explicit content or metadata edit SHALL start acknowledged creation.

#### Scenario: PJ13 Capture inside a project prefills its association
- **GIVEN** P's Journal is open at date D
- **WHEN** the user starts a meeting and enters text
- **THEN** the meeting SHALL acquire date D and association P without another form
- **AND** text SHALL belong to one canonical event

#### Scenario: PJ14 Capture first and classify later
- **GIVEN** the general journal is open at D
- **WHEN** the user starts a note and immediately types text without a title or project
- **THEN** a dated note with an automatic title SHALL be saved
- **AND** it SHALL appear in the general journal and Without Project selection

#### Scenario: PJ15 Untouched provisional capture creates nothing
- **GIVEN** a new capture was opened but no content or metadata was edited
- **WHEN** it is dismissed
- **THEN** no event, empty template or transaction SHALL remain

### Requirement: Pending creation retains recoverable input and replay identity
Input entered before creation acknowledgement SHALL remain recoverable in the shared draft session, together with the stable semantic creation intent. Recovery SHALL distinguish a pending creation from an ordinary draft whose entity was deleted. Replaying a committed identical creation after a worker restart SHALL NOT create another event or advance revision; conflicting reuse of its operation identity SHALL be rejected. Every creation SHALL commit its event, metadata, required schema and content structure atomically. A storage failure SHALL NOT be presented as successful draft persistence.

#### Scenario: PJ16 Draft survives held creation and reload
- **GIVEN** event creation acknowledgement is held
- **WHEN** the user types the final character and the document is reloaded after its draft is persisted
- **THEN** that full text and the same pending creation identity SHALL be restored
- **AND** the draft SHALL not be dropped merely because its block is not yet live

#### Scenario: PJ17 Lost acknowledgement does not duplicate an event
- **GIVEN** creation O committed but its response was lost and the worker restarted
- **WHEN** the identical creation O is retried and its latest draft is saved
- **THEN** exactly one event with the original UUID SHALL exist
- **AND** creation replay SHALL not advance revision or overwrite newer draft text

#### Scenario: PJ18 Failed composite creation leaves no partial data
- **GIVEN** creation includes event, schema, association and content structure
- **WHEN** one assertion or persistence step fails before commit
- **THEN** none of those changes SHALL be visible
- **AND** revision SHALL stay unchanged and draft input SHALL remain recoverable

#### Scenario: PJ19 Same displayed title does not merge events
- **GIVEN** two distinct meeting creations use the same displayed title and recording date
- **WHEN** both creations are acknowledged
- **THEN** they SHALL have different event UUIDs and independent owned blocks
- **AND** neither SHALL reuse the other's page through ordinary title lookup

#### Scenario: PJ52 Reversed creation cannot resurrect through old replay
- **GIVEN** creation O committed and was subsequently reversed by undo
- **WHEN** an old pending copy of O is encountered during recovery
- **THEN** the deleted event SHALL not be automatically resurrected
- **AND** its unsaved text SHALL remain available for deliberate recovery

#### Scenario: PJ57 Conflicting creation replay is rejected
- **GIVEN** creation O committed with one semantic payload
- **WHEN** O is reused with a different event UUID or creation payload
- **THEN** the request SHALL fail as an operation conflict
- **AND** graph facts and revision SHALL remain unchanged

#### Scenario: PJ59 Draft storage failure remains visible and recoverable
- **GIVEN** creation acknowledgement is held and writing the draft session fails
- **WHEN** the user enters content
- **THEN** that content SHALL remain copyable in the current capture with a visible persistence error
- **AND** no success claim or transition discarding that unacknowledged input SHALL occur

#### Scenario: PJ60 First creation acknowledgement preserves the active editor
- **GIVEN** a provisional capture has an active editor with a caret inside newer text
- **WHEN** its first creation acknowledgement arrives
- **THEN** the editor DOM, caret and latest document SHALL remain intact
- **AND** no duplicate event row or automatic context transition SHALL be introduced

### Requirement: Recording date and local time have explicit meanings
Each event SHALL have a valid canonical ISO recording date. An optional local start time SHALL use HH:mm and SHALL be displayed on that recording date without reinterpretation through the viewer's time zone. Changing a date SHALL regroup projections without moving owned blocks or changing identity. Display-date formatting SHALL remain a preference rather than graph identity.

#### Scenario: PJ20 Invalid recording date is rejected
- **GIVEN** a new or existing event
- **WHEN** its recording date is missing or is an impossible date such as 2031-02-29
- **THEN** the command SHALL fail without graph changes
- **AND** the previous value or unsaved input SHALL remain available

#### Scenario: PJ21 Host time zone cannot shift a dated event
- **GIVEN** E has recording date 2031-03-19 and local time 10:30
- **WHEN** the host time zone or journal display format changes
- **THEN** E SHALL remain grouped under 2031-03-19 and show local time 10:30
- **AND** neither E nor its date property SHALL be rewritten

#### Scenario: PJ56 Date correction regroups the same event
- **GIVEN** note E is recorded on D and is associated with A and B
- **WHEN** its recording date is corrected to D2
- **THEN** all journal views SHALL group that same E under D2
- **AND** E's UUID and every content block's UUID and parentage SHALL remain unchanged

### Requirement: Task dates produce distinct roles for one task
A task event SHALL reuse existing typed task status, schedule, deadline and repeating-task semantics. Recording date SHALL remain distinct from schedule and deadline. Journal rows SHALL identify the roles Recorded, Start and Due, coalescing roles into one row for the same event on the same date. Status and date changes SHALL become visible in every projection after commit without creating another task or content copy.

#### Scenario: PJ22 One task is visible on recording start and due dates
- **GIVEN** T was recorded on 2031-03-19, starts on 2031-03-21 and is due on 2031-03-25
- **WHEN** the general and associated project journals are read
- **THEN** the respective dates SHALL show Recorded, Start and Due roles for the same T UUID
- **AND** all rows SHALL open the same owned content

#### Scenario: PJ23 Equal task dates coalesce roles
- **GIVEN** T's recording, start and due dates are equal
- **WHEN** its date is displayed
- **THEN** T SHALL appear once with all three date roles

#### Scenario: PJ24 Task status changes everywhere
- **GIVEN** T is Todo and is associated with A and B
- **WHEN** T is changed to Doing from B
- **THEN** A, B, the general journal and task queries SHALL observe Doing after commit
- **AND** no second task-state authority SHALL exist

#### Scenario: PJ25 Repeating task keeps existing completion semantics
- **GIVEN** T repeats daily and starts on D
- **WHEN** T is completed
- **THEN** the same T UUID SHALL acquire its existing configured next status and next scheduled date in one operation
- **AND** its recording date and owned text SHALL remain unchanged

### Requirement: Existing daily content remains intact
Legacy journal-day pages and their blocks SHALL remain readable with their original identities, ordering and date formatting. Shared event rows SHALL be combined with daily content without synthesizing child blocks or moving stored text. The existing cleanup of a physically empty day SHALL NOT delete independent event pages. A legacy block subtree SHALL be promotable into an event by moving that same subtree in one operation rather than copying it.

#### Scenario: PJ26 Existing journal blocks are not migrated on read
- **GIVEN** day D owns blocks B and C and a new event E is dated D
- **WHEN** D is displayed
- **THEN** B and C SHALL remain their original daily content and E SHALL appear as an event reference
- **AND** no text, hierarchy, UUID or revision SHALL change

#### Scenario: PJ27 Empty daily page cleanup leaves shared events
- **GIVEN** the opened physical day D is empty and independent event E is dated D
- **WHEN** the user leaves D
- **THEN** existing empty-day cleanup SHALL affect only the physical day
- **AND** E SHALL remain live and visible in the date and project projections

#### Scenario: PJ28 Promote a legacy block without copying content
- **GIVEN** B has descendants and is owned by daily page D
- **WHEN** B is promoted into a new note event E dated D
- **THEN** B and its descendants SHALL keep their UUIDs, rich documents and relative order under E
- **AND** page membership and event metadata SHALL change atomically without a copied B

### Requirement: Universal fields edit canonical content and typed metadata
An event card SHALL expose a compact labelled field shell with disclosure state, keyboard access and appropriate editors. Text fields SHALL reuse canonical block content and existing editor behavior. Structured fields SHALL edit typed values and entity references rather than parsing free text as authority. Meetings SHALL have independently editable Notes and Minutes sections; participants SHALL be unique references to live ordinary-page entities. Collapsing a field SHALL preserve its content and create no transaction. Typed header containers SHALL survive ordinary empty-content cleanup.

#### Scenario: PJ29 Collapse a universal content field
- **GIVEN** M has multiple notes and minutes blocks
- **WHEN** Notes or Minutes is collapsed and expanded
- **THEN** that field SHALL change only its visibility
- **AND** all content, block UUIDs and revision SHALL remain unchanged

#### Scenario: PJ30 Minutes edited through B are seen through A
- **GIVEN** meeting M is associated with A and B
- **WHEN** its Minutes is edited and acknowledged in B's view
- **THEN** A's view and the general journal SHALL show the same saved text
- **AND** the Minutes block UUIDs SHALL be unchanged

#### Scenario: PJ31 Participants are unique references
- **GIVEN** live participant page U
- **WHEN** U is added twice to M and then renamed
- **THEN** M SHALL contain one participant reference to U and show U's current label
- **AND** no duplicate participant entity or string-valued copy SHALL be created

#### Scenario: PJ48 Empty body settle does not delete an event
- **GIVEN** E has typed date metadata and an emptied content leaf
- **WHEN** that editing pass ends
- **THEN** the existing empty-leaf rule SHALL remove only that eligible content leaf
- **AND** E and its labelled field structure SHALL remain live

### Requirement: Context changes use one acknowledged editing session
Every event or project context transition SHALL reuse the current save-before-transition coordinator and one draft carrier. A rejected save SHALL retain source context and retryable input. A late acknowledgement SHALL NOT remove differing newer input. Simultaneous views SHALL NOT introduce independently owned copies of the same block's draft. Pending metadata operations SHALL receive the same recovery and navigation protection as content.

#### Scenario: PJ32 Rejected event save retains source context
- **GIVEN** M is being edited through A and saving is rejected
- **WHEN** navigation requests B or the general journal
- **THEN** A, its address and the full draft SHALL remain available
- **AND** explicit retry SHALL complete saving before the target context is published

#### Scenario: PJ33 Newer input survives an older acknowledgement
- **GIVEN** M's earlier content acknowledgement is held
- **WHEN** the user enters differing newer text before releasing it
- **THEN** the older acknowledgement SHALL not clear or overwrite the newer draft
- **AND** navigation SHALL wait for the final input to be acknowledged

#### Scenario: PJ34 Stale association edit preserves its intention
- **GIVEN** association removal was submitted against an old revision
- **WHEN** the worker rejects it as stale
- **THEN** the committed graph SHALL remain unchanged and the intended removal SHALL stay retryable
- **AND** retry SHALL validate against refreshed authority rather than overwrite an unrelated association

### Requirement: Projections are immutable revisioned reads
Project trees and journal views SHALL derive from committed graph query semantics and include an authoritative revision. They SHALL reject invalid replies, ignore late previous-context results and reload incompatible projections rather than merge stale memberships. Opening, filtering, sorting and expanding views SHALL not mutate graph data, except for explicitly retained legacy lifecycle operations. Query limits SHALL fail without partial output; date/time/UUID ordering SHALL be deterministic.

#### Scenario: PJ35 Late projection cannot replace a new context
- **GIVEN** A's query is pending and B is now committed as active context
- **WHEN** A's result arrives with an old generation or revision
- **THEN** B's navigator and main view SHALL remain coherent

#### Scenario: PJ36 Reading different views leaves the graph unchanged
- **GIVEN** saved E is linked to A and B and no legacy lifecycle cleanup is due
- **WHEN** general journal, A, B and E's ordinary-page view are visited and filtered
- **THEN** all graph facts and revision SHALL remain unchanged

#### Scenario: PJ49 Journal query is bounded and deterministic
- **GIVEN** unchanged graph data with equal-time events and configured query limits
- **WHEN** the same journal query is executed twice or exceeds its limit
- **THEN** successful results SHALL have identical canonical ordering
- **AND** an over-limit query SHALL return an error without partial rows

#### Scenario: PJ58 Invalid projection cannot replace the last good view
- **GIVEN** a valid committed project context is displayed
- **WHEN** a projection reply has malformed UUIDs, mismatched scope or unsupported schema version
- **THEN** that reply SHALL be rejected with a recoverable error
- **AND** it SHALL not create graph state or publish corrupted navigator or main content

### Requirement: Project and event addresses preserve routing compatibility
The shell SHALL resolve explicit project, scoped-journal and event addresses through the same closed first-party grammar in web and desktop. Existing page/day/index/settings addresses and modified-click semantics SHALL remain valid. A scoped event address SHALL verify association with its project rather than silently add one. Direct addresses SHALL outrank remembered context and retain not-found semantics.

#### Scenario: PJ37 New addresses resolve in web and desktop
- **GIVEN** live project P and event E associated with P
- **WHEN** their project, scoped-journal and event addresses are directly opened in either shell
- **THEN** they SHALL show the addressed canonical identities and survive reload
- **AND** old ordinary-page and journal-day addresses SHALL retain their behavior

#### Scenario: PJ38 Address cannot create a missing association
- **GIVEN** E is live but is not associated with P
- **WHEN** P's scoped address for E is opened
- **THEN** the view SHALL explain the scope mismatch and offer E's canonical address
- **AND** no association, event or revision SHALL be created

#### Scenario: PJ39 History returns to the same event in its original context
- **GIVEN** E was visited through the general journal and P's journal
- **WHEN** Back, Forward or an explicit reload is requested
- **THEN** the matching addressed context SHALL return with E's original UUID
- **AND** pending edits SHALL be acknowledged before an in-app transition

### Requirement: Project view preferences contain presentation only
Project expansion, journal filters, selection and independent navigator/main positions SHALL be optional view preferences containing only UUIDs, addresses and display values. They SHALL NOT contain event text or become a graph store. Malformed preferences SHALL degrade safely. Draft persistence failure SHALL remain distinguishable from optional preference failure.

#### Scenario: PJ40 Restore project view preferences safely
- **GIVEN** saved project expansion, kind/date filters and scroll positions
- **WHEN** the section is restored or those preferences are malformed
- **THEN** valid preferences SHALL restore without activating an editor and malformed values SHALL fall back safely
- **AND** no event or project SHALL be created

### Requirement: Schema bootstrap is explicit atomic and collision-safe
Typed project/event definitions SHALL be created idempotently as part of the first explicit mutation that needs them. Reading an empty workspace SHALL not initialize domain data. Existing incompatible schema identities SHALL be reported as conflicts without overwriting them. Legacy user pages SHALL not be inferred as projects or events from their names or Markdown text.

#### Scenario: PJ41 Bootstrap conflict cannot alter existing schema
- **GIVEN** a reserved feature schema identity has incompatible stored meaning
- **WHEN** first project or event creation is requested
- **THEN** the command SHALL report a schema conflict and retain input
- **AND** no schema, user entity or revision SHALL change

### Requirement: Compound commands participate in semantic undo
Creation, association changes, project reparenting and legacy-block promotion SHALL enter the existing user operation history as one reversible operation. Their undo SHALL reverse the relevant content and metadata effects atomically, preserve entity identity on redo and respect subsequent operation ordering. Undo SHALL not silently overwrite a conflicting foreign mutation.

#### Scenario: PJ42 Undo respects content and relation operation order
- **GIVEN** E was linked to B and its Notes was then edited
- **WHEN** undo is executed once and then again
- **THEN** the first undo SHALL reverse the latest content operation and the second SHALL reverse the association operation
- **AND** E and its unrelated association A SHALL remain live without dangling membership

### Requirement: Project journal scope is explicit
A project journal SHALL default to direct associations. An explicit Include Descendants control SHALL include events associated with descendant projects/initiatives, deduplicated by event UUID and date. Selecting kind, date or Without Project filters SHALL not reclassify or move events. Groups SHALL remain organizational nodes rather than event-association targets.

#### Scenario: PJ43 Descendant rollup is explicit and deduplicated
- **GIVEN** P contains Q and E is associated with both P and Q
- **WHEN** P's journal toggles Include Descendants
- **THEN** direct and rolled-up scopes SHALL be distinguished and E SHALL occur once per date
- **AND** no association or revision SHALL change

#### Scenario: PJ44 Future capture needs no preparatory graph page
- **GIVEN** future date D has no physical daily page
- **WHEN** D is selected and a task is then recorded there
- **THEN** selection alone SHALL create nothing and the saved task SHALL be projected at D
- **AND** it SHALL not require a copied event under a new daily page

### Requirement: Missing targets never become new entities by navigation
Absent or removed targets SHALL be distinguished from stale view preferences and unconfirmed creations. Explicit missing addresses SHALL show a recoverable not-found state. Only a validated pending creation intent belonging to the active runtime scope SHALL be replayable; an arbitrary unknown UUID or a foreign workspace draft SHALL not authorize entity recreation.

#### Scenario: PJ45 Missing event stays missing
- **GIVEN** an explicit event address whose target is absent and no valid pending creation exists
- **WHEN** that address is opened or a stale cached row is selected
- **THEN** not-found state SHALL be shown without silently changing the address
- **AND** no entity or transaction SHALL be created

#### Scenario: PJ51 Foreign workspace intent cannot replay automatically
- **GIVEN** a saved capture intent belongs to another runtime scope
- **WHEN** this workspace starts
- **THEN** its text SHALL remain available for deliberate recovery
- **AND** the intent SHALL not create or modify an entity in this graph automatically

### Requirement: Runtime graph identity is durable and initialized before readiness
The active runtime SHALL expose the persisted UUID identity of its authoritative graph for scoped project/event reads and recovery. First initialization SHALL atomically add only required system identity metadata before readiness; reopening the same graph SHALL reuse that identity without another initialization commit. Project/event schema initialization SHALL remain separate from ordinary view reads. Conflicting graph identities SHALL cause explicit initialization failure without modifying user content.

#### Scenario: PJ53 Reopen preserves graph identity without view mutations
- **GIVEN** a DB graph initialized with graph identity G and existing user pages
- **WHEN** its worker is restarted and Projects is opened after readiness
- **THEN** scoped reads SHALL still report G
- **AND** user page facts SHALL remain unchanged and reopening or selecting Projects SHALL create no additional identity transaction

#### Scenario: PJ54 Conflicting graph identities fail before capture
- **GIVEN** stored system metadata declares multiple incompatible graph identities
- **WHEN** runtime initialization is attempted
- **THEN** the runtime SHALL report an initialization error before accepting capture
- **AND** no metadata, user content or revision SHALL be changed

### Requirement: Generic notes can gain meeting or task semantics safely
A captured generic note SHALL be promotable to a meeting or task while retaining its event identity and all content blocks. Promotion SHALL add the relevant typed fields and task semantics atomically. Other kind conversions SHALL be rejected until a data-preserving conversion policy is separately specified.

#### Scenario: PJ46 Promote a generic note without losing its notes
- **GIVEN** note E has written content and associations
- **WHEN** E is promoted to Meeting or Task
- **THEN** its UUID, content blocks and associations SHALL remain unchanged
- **AND** relevant typed fields SHALL become available after one commit

#### Scenario: PJ47 Unsupported kind conversion preserves all data
- **GIVEN** M is a meeting with written Minutes or T is a task with task dates
- **WHEN** an unsupported conversion to another kind is submitted
- **THEN** it SHALL be rejected without changing type, content, metadata or revision

### Requirement: Unsupported graph modes are explicit
These project-journal behaviors SHALL be available only for the selected DB-graph runtime. A file-graph or unsupported runtime SHALL report unavailable capability before accepting a project/event mutation rather than interpreting ordinary text as equivalent authoritative data.

#### Scenario: PJ50 Unsupported graph mode cannot accept creation
- **GIVEN** an unsupported graph runtime
- **WHEN** Projects or capture is requested
- **THEN** the missing capability SHALL be explained
- **AND** no simulated persisted project or event SHALL be displayed
