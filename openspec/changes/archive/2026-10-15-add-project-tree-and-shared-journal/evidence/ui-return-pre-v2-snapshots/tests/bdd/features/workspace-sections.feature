@workspace-sections
Feature: Tessera workspace sections share one graph and preserve recording work
  A persistent activity bar changes the section context.
  Journal, Projects and Knowledge Base present one graph through different navigators.
  Hover never interrupts recording, and leaving a section cannot discard its draft.
  Executable bindings preserve these observations across unit and browser checks.

  @WS01 @ui
  Scenario: WS01 Activity bar placement and order
    Given workspace setup: the normal Tessera application shell
    When workspace action: I inspect the section navigation
    Then workspace outcome: the activity bar is below the full-width top bar and left of the navigator
    And workspace outcome: its links are ordered "Журнал, Проекты, База знаний"

  @WS02 @ui
  Scenario: WS02 Hover does not navigate
    Given workspace setup: Journal has an active block editing pass
    And workspace setup: I remember the address, graph revision and editing surface
    When workspace action: I hover over the Projects section link
    Then workspace outcome: I see the tooltip "Проекты"
    And workspace outcome: the address, graph revision and editing pass are unchanged

  @WS03 @ui
  Scenario: WS03 Click switches section
    Given workspace setup: Journal has no pending edits
    When workspace action: I click the Projects section link
    Then workspace outcome: Projects is the only current section
    And workspace outcome: both navigator and main view belong to Projects

  @WS04 @ui
  Scenario: WS04 Keyboard is equivalent to click
    Given workspace setup: I tab to the Knowledge Base section link
    When workspace action: I press Enter
    Then workspace outcome: the Knowledge Base section opens
    And workspace outcome: its accessible name is "База знаний" and its current-page marker is present

  @WS05 @ui
  Scenario: WS05 Journal layout replaces knowledge layout
    Given workspace setup: Knowledge Base displays an ordinary page
    When workspace action: I select Journal
    Then workspace outcome: its navigator shows the journal calendar and date navigation
    And workspace outcome: its main view displays the addressed journal
    And workspace outcome: the journal navigator does not retain the ordinary-page list

  @WS06 @domain-view
  Scenario: WS06 Knowledge uses the existing ordinary pages
    Given workspace setup: ordinary pages and journal days exist in the same graph
    When workspace action: I select Knowledge Base
    Then workspace outcome: its navigator lists the ordinary pages with their original UUIDs and titles
    And workspace outcome: its navigator contains no journal day page

  @WS07 @ui
  Scenario: WS07 Project provider is unavailable
    Given workspace setup: no project-view provider is available
    When workspace action: I select Projects
    Then workspace outcome: the navigator and main view show an unavailable state
    And workspace outcome: I see neither fabricated projects nor a persisted-project creation control

  @WS08 @provider-contract
  Scenario: WS08 Project provider supplies a coherent layout
    Given workspace setup: an immutable available project-view provider fixture
    When workspace action: I select Projects
    Then workspace outcome: the navigator and main view present its project projection together
    And workspace outcome: navigating that projection preserves its canonical entity identities

  @WS09 @ui
  Scenario: WS09 Right panel has no implementation
    Given workspace setup: there is no right-panel provider
    When workspace action: I traverse the three sections
    Then workspace outcome: the reserved right-panel toggle stays disabled
    And workspace outcome: no blank right-panel column consumes the main width

  @WS10 @provider-contract
  Scenario: WS10 Late previous-section result is ignored
    Given workspace setup: a Journal provider response is delayed
    And workspace setup: Knowledge Base has become the committed section
    When workspace action: the delayed Journal response arrives
    Then workspace outcome: all displayed regions still belong to Knowledge Base

  @WS11 @save @ui
  Scenario: WS11 Immediate transition saves the last typed character
    Given workspace setup: I have typed "Последний символ!" in a journal block
    And workspace setup: the autosave timer has not fired
    When workspace action: I immediately select Knowledge Base
    Then workspace outcome: the target is not published until the complete draft is acknowledged
    When workspace action: I return to that journal day
    Then workspace outcome: the same block UUID contains exactly "Последний символ!"

  @WS12 @save @ui
  Scenario: WS12 Refused save retains the source
    Given workspace setup: a journal draft whose next commit is rejected
    When workspace action: I select Projects
    Then workspace outcome: Journal stays displayed with the complete recoverable draft
    And workspace outcome: the refusal reason and explicit retry are visible
    And workspace outcome: no discard confirmation is requested

  @WS13 @save
  Scenario: WS13 Stale save is retried from an authoritative revision
    Given workspace setup: a section transition is blocked by a stale-revision rejection
    And workspace setup: an authoritative reload supplies the current revision
    When workspace action: I explicitly retry saving
    Then workspace outcome: the preserved draft is submitted using that revision
    And workspace outcome: the requested target opens only after acknowledgement

  @WS14 @save
  Scenario: WS14 Rapid choices commit once and show the latest target
    Given workspace setup: a journal draft has an unresolved leave operation
    When workspace action: I request Projects and then Knowledge Base
    Then workspace outcome: that draft has only one committed content change
    And workspace outcome: only Knowledge Base is published when leaving succeeds

  @WS15 @domain-view
  Scenario: WS15 Clean navigation does not mutate graph data
    Given workspace setup: canonical nonempty journal pages and ordinary pages already exist
    And workspace setup: all editing work is acknowledged
    And workspace setup: I remember the canonical graph snapshot and revision
    When workspace action: I traverse Journal, Projects and Knowledge Base without changing data
    Then workspace outcome: the canonical snapshot and revision remain unchanged

  @WS16 @ui @save
  Scenario: WS16 Current-section activation is a no-op
    Given workspace setup: Journal has an active editing pass at its remembered address
    When workspace action: I activate the Journal section link again
    Then workspace outcome: the editing pass and logical caret are unchanged
    And workspace outcome: no history entry or graph transaction is added

  @WS17 @routing
  Scenario: WS17 Old page address selects Knowledge Base
    Given workspace setup: ordinary page P already exists
    When workspace action: I directly open and reload its legacy UUID page address
    Then workspace outcome: Knowledge Base displays the same editable page P

  @WS18 @routing @desktop
  Scenario Outline: WS18 New section roots are resolvable in both shells
    Given workspace setup: the <shell> shell
    When workspace action: I directly open "<path>"
    Then workspace outcome: the <section> section root resolves
    And workspace outcome: encoded, malformed and foreign paths remain outside the trusted route grammar

    Examples:
      | shell   | path       | section        |
      | web     | /projects  | Projects       |
      | web     | /knowledge | Knowledge Base |
      | desktop | /projects  | Projects       |
      | desktop | /knowledge | Knowledge Base |

  @WS19 @routing @save
  Scenario: WS19 Browser history restores section and address
    Given workspace setup: I successfully visited a journal day, Projects and an ordinary page
    When workspace action: I traverse Back and Forward
    Then workspace outcome: the visited sections and addresses appear in the original order
    And workspace outcome: pending edits are settled before each target layout is published

  @WS20 @routing
  Scenario: WS20 Modified clicks remain native
    Given workspace setup: a section link exposes a first-party target address
    When workspace action: I activate it with a modifier or a non-primary button
    Then workspace outcome: the local router does not consume that activation

  @WS21 @restore
  Scenario: WS21 Direct link outranks remembered context
    Given workspace setup: Journal remembers day "2026-10-13"
    When workspace action: I directly open "/journal/2026-10-14"
    Then workspace outcome: day "2026-10-14" is displayed rather than the remembered day

  @WS22 @routing
  Scenario: WS22 Settings preserves section context
    Given workspace setup: Knowledge Base is active
    When workspace action: I open Settings from the More menu
    Then workspace outcome: the address is "/settings" and Knowledge Base remains the section context
    When workspace action: I cold-open Settings without remembered context
    Then workspace outcome: Journal is the section context

  @WS23 @restore @ui
  Scenario: WS23 Return restores independent positions
    Given workspace setup: Journal and Knowledge Base have different addresses and reading positions
    When workspace action: I leave and return to each section
    Then workspace outcome: each restores its own address, navigator expansion and scroll positions
    And workspace outcome: restoring reading state does not reopen an editing pass or steal navigation focus

  @WS24 @restore
  Scenario: WS24 Restart restores view preferences
    Given workspace setup: valid section preferences refer to unchanged entities
    When workspace action: I restart the application at its default entry
    Then workspace outcome: its remembered active section and valid target are restored
    And workspace outcome: explicit direct addresses still take precedence

  @WS25 @restore
  Scenario: WS25 Bad preferences cannot break the shell
    Given workspace setup: section preferences are malformed or have an unsupported version
    When workspace action: I start the application
    Then workspace outcome: a usable default context appears without an exception or graph mutation

  @WS26 @restore
  Scenario: WS26 Remembered deleted entity falls back safely
    Given workspace setup: the remembered Knowledge Base page was deleted
    When workspace action: I select Knowledge Base without a direct deep link
    Then workspace outcome: its index opens without recreating that page

  @WS27 @restore @save
  Scenario: WS27 Optional storage failure is not a save acknowledgement
    Given workspace setup: writing view preferences fails
    When workspace action: I perform a clean section transition
    Then workspace outcome: navigation still works in this session
    And workspace outcome: no unrelated pending draft is reported as saved

  @WS28 @resize @restore
  Scenario: WS28 Visibility and widths have distinct lifetimes
    Given workspace setup: I chose different navigator widths in Journal and Knowledge Base
    When workspace action: I revisit each section in this session
    Then workspace outcome: each keeps its width and the activity bar keeps its own width
    When workspace action: I restart the application
    Then workspace outcome: navigator widths reset and global persisted visibility is retained

  @WS29 @ui
  Scenario: WS29 Hidden navigator still permits section changes
    Given workspace setup: the navigator is collapsed
    When workspace action: I select another section
    Then workspace outcome: its main context opens and the activity bar remains reachable
    And workspace outcome: the navigator remains collapsed

  @WS30 @ui
  Scenario: WS30 Search belongs to the active section
    Given workspace setup: Knowledge Base has a hidden navigator
    When workspace action: I activate Search
    Then workspace outcome: that navigator opens and its search field receives focus
    When workspace action: Projects has no available search provider
    Then workspace outcome: Search is disabled rather than targeting another section's field

  @WS31 @layout @ui
  Scenario: WS31 Narrow shell uses an overlay
    Given workspace setup: a 320px-wide window at normal zoom
    When workspace action: I open its navigator
    Then workspace outcome: a dismissible overlay appears without squeezing a parallel main column
    And workspace outcome: section navigation remains reachable without document horizontal scrolling

  @WS32 @layout @ui
  Scenario: WS32 Panes retain independent scroll and maximized exit
    Given workspace setup: both the navigator and main view contain overflowing content
    When workspace action: I scroll each pane separately
    Then workspace outcome: the other pane and activity bar keep their positions
    When workspace action: I maximize a long block
    Then workspace outcome: the block scrolls and its exit control stays operable

  @WS33 @resize
  Scenario: WS33 Content minimum follows the active navigator
    Given workspace setup: Journal has a calendar and Knowledge Base has none
    When workspace action: I resize each navigator to its content minimum
    Then workspace outcome: Journal keeps a complete calendar including its paddings
    And workspace outcome: Knowledge Base does not measure a hidden Journal calendar

  @WS34 @resize
  Scenario: WS34 Width clamp preserves the main area
    Given workspace setup: the 70 percent cap would violate the usable main-area minimum
    When workspace action: I widen the navigator
    Then workspace outcome: the maximum is reduced to preserve the main area
    And workspace outcome: an impossible minimum-to-maximum range uses the overlay layout

  @resize-regression @ui
  Scenario: Resize highlight keeps the existing quick fade
    Given workspace setup: the navigator is open
    When workspace action: I hover over its right boundary for 400 milliseconds
    Then workspace outcome: a bright resize band and horizontal-resize cursor are visible
    When workspace action: I move away for 400 milliseconds
    Then workspace outcome: the band has faded away

  @resize-regression @ui
  Scenario: Navigator cap excludes the activity bar
    Given workspace setup: a desktop viewport with room for the main minimum at the cap
    When workspace action: I drag the navigator boundary far right
    Then workspace outcome: the navigator width is 70 percent of the window inner width
    And workspace outcome: the activity bar width is unchanged

  @resize-regression @ui
  Scenario: Journal minimum includes the complete calendar
    Given workspace setup: the Journal navigator in side-by-side layout
    When workspace action: I drag its boundary far left
    Then workspace outcome: the complete calendar and its paddings fit
    And workspace outcome: document and main view have no horizontal scrollbar

  @resize-regression @ui
  Scenario: Resize pointer accounts for rail offset and zoom
    Given workspace setup: the navigator follows the activity bar at zoom 1.3
    When workspace action: I drag its boundary to a pointer position inside the width limits
    Then workspace outcome: the released boundary lies within 2 visual pixels of the pointer
    And workspace outcome: grabbing it caused no positional jump

  @sidebar-regression @ui
  Scenario: Toggle hides and shows with a slide
    Given workspace setup: an open left sidebar
    When workspace action: Toggle left sidebar is pressed twice
    Then workspace outcome: the sidebar slides out and back without losing main view state
    And workspace outcome: the activity bar remains reachable throughout

  @sidebar-regression @ui
  Scenario: Visibility survives a reload
    Given workspace setup: the left sidebar was hidden
    When workspace action: the page is reloaded
    Then workspace outcome: the sidebar is still hidden and toggling again restores it

  @sidebar-regression @ui
  Scenario: Search reveals a hidden sidebar
    Given workspace setup: the active section offers search and its sidebar is hidden
    When workspace action: Search is activated
    Then workspace outcome: the sidebar opens and that section search field takes focus
