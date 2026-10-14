@workspace-sections
Feature: Tessera workspace sections share one graph and preserve recording work
  A persistent activity bar changes the section context.
  Journal, Projects and Knowledge Base present one graph through different navigators.
  Hover never interrupts recording, and leaving a section cannot discard its draft.
  Executable bindings preserve these observations across unit and browser checks.

  @WS01 @ui
  Scenario: WS01 Activity bar placement and order
    Given the normal Tessera application shell
    When I inspect the section navigation
    Then the activity bar is below the full-width top bar and left of the navigator
    And its links are ordered "Журнал, Проекты, База знаний"

  @WS02 @ui
  Scenario: WS02 Hover does not navigate
    Given Journal has an active block editing pass
    And I remember the address, graph revision and editing surface
    When I hover over the Projects section link
    Then I see the tooltip "Проекты"
    And the address, graph revision and editing pass are unchanged

  @WS03 @ui
  Scenario: WS03 Click switches section
    Given Journal has no pending edits
    When I click the Projects section link
    Then Projects is the only current section
    And both navigator and main view belong to Projects

  @WS04 @ui
  Scenario: WS04 Keyboard is equivalent to click
    Given I tab to the Knowledge Base section link
    When I press Enter
    Then the Knowledge Base section opens
    And its accessible name is "База знаний" and its current-page marker is present

  @WS05 @ui
  Scenario: WS05 Journal layout replaces knowledge layout
    Given Knowledge Base displays an ordinary page
    When I select Journal
    Then its navigator shows the journal calendar and date navigation
    And its main view displays the addressed journal
    And the journal navigator does not retain the ordinary-page list

  @WS06 @domain-view
  Scenario: WS06 Knowledge uses the existing ordinary pages
    Given ordinary pages and journal days exist in the same graph
    When I select Knowledge Base
    Then its navigator lists the ordinary pages with their original UUIDs and titles
    And its navigator contains no journal day page

  @WS07 @ui
  Scenario: WS07 Project provider is unavailable
    Given no project-view provider is available
    When I select Projects
    Then the navigator and main view show an unavailable state
    And I see neither fabricated projects nor a persisted-project creation control

  @WS08 @provider-contract
  Scenario: WS08 Project provider supplies a coherent layout
    Given an immutable available project-view provider fixture
    When I select Projects
    Then the navigator and main view present its project projection together
    And navigating that projection preserves its canonical entity identities

  @WS09 @ui
  Scenario: WS09 Right panel has no implementation
    Given there is no right-panel provider
    When I traverse the three sections
    Then the reserved right-panel toggle stays disabled
    And no blank right-panel column consumes the main width

  @WS10 @provider-contract
  Scenario: WS10 Late previous-section result is ignored
    Given a Journal provider response is delayed
    And Knowledge Base has become the committed section
    When the delayed Journal response arrives
    Then all displayed regions still belong to Knowledge Base

  @WS11 @save @ui
  Scenario: WS11 Immediate transition saves the last typed character
    Given I have typed "Последний символ!" in a journal block
    And the autosave timer has not fired
    When I immediately select Knowledge Base
    Then the target is not published until the complete draft is acknowledged
    When I return to that journal day
    Then the same block UUID contains exactly "Последний символ!"

  @WS12 @save @ui
  Scenario: WS12 Refused save retains the source
    Given a journal draft whose next commit is rejected
    When I select Projects
    Then Journal stays displayed with the complete recoverable draft
    And the refusal reason and explicit retry are visible
    And no discard confirmation is requested

  @WS13 @save
  Scenario: WS13 Stale save is retried from an authoritative revision
    Given a section transition is blocked by a stale-revision rejection
    And an authoritative reload supplies the current revision
    When I explicitly retry saving
    Then the preserved draft is submitted using that revision
    And the requested target opens only after acknowledgement

  @WS14 @save
  Scenario: WS14 Rapid choices commit once and show the latest target
    Given a journal draft has an unresolved leave operation
    When I request Projects and then Knowledge Base
    Then that draft has only one committed content change
    And only Knowledge Base is published when leaving succeeds

  @WS15 @domain-view
  Scenario: WS15 Clean navigation does not mutate graph data
    Given canonical nonempty journal pages and ordinary pages already exist
    And all editing work is acknowledged
    And I remember the canonical graph snapshot and revision
    When I traverse Journal, Projects and Knowledge Base without changing data
    Then the canonical snapshot and revision remain unchanged

  @WS16 @ui @save
  Scenario: WS16 Current-section activation is a no-op
    Given Journal has an active editing pass at its remembered address
    When I activate the Journal section link again
    Then the editing pass and logical caret are unchanged
    And no history entry or graph transaction is added

  @WS17 @routing
  Scenario: WS17 Old page address selects Knowledge Base
    Given ordinary page P already exists
    When I directly open and reload its legacy UUID page address
    Then Knowledge Base displays the same editable page P

  @WS18 @routing @desktop
  Scenario Outline: WS18 New section roots are resolvable in both shells
    Given the <shell> shell
    When I directly open "<path>"
    Then the <section> section root resolves
    And encoded, malformed and foreign paths remain outside the trusted route grammar

    Examples:
      | shell   | path       | section        |
      | web     | /projects  | Projects       |
      | web     | /knowledge | Knowledge Base |
      | desktop | /projects  | Projects       |
      | desktop | /knowledge | Knowledge Base |

  @WS19 @routing @save
  Scenario: WS19 Browser history restores section and address
    Given I successfully visited a journal day, Projects and an ordinary page
    When I traverse Back and Forward
    Then the visited sections and addresses appear in the original order
    And pending edits are settled before each target layout is published

  @WS20 @routing
  Scenario: WS20 Modified clicks remain native
    Given a section link exposes a first-party target address
    When I activate it with a modifier or a non-primary button
    Then the local router does not consume that activation

  @WS21 @restore
  Scenario: WS21 Direct link outranks remembered context
    Given Journal remembers day "2026-10-13"
    When I directly open "/journal/2026-10-14"
    Then day "2026-10-14" is displayed rather than the remembered day

  @WS22 @routing
  Scenario: WS22 Settings preserves section context
    Given Knowledge Base is active
    When I open Settings from the More menu
    Then the address is "/settings" and Knowledge Base remains the section context
    When I cold-open Settings without remembered context
    Then Journal is the section context

  @WS23 @restore @ui
  Scenario: WS23 Return restores independent positions
    Given Journal and Knowledge Base have different addresses and reading positions
    When I leave and return to each section
    Then each restores its own address, navigator expansion and scroll positions
    And restoring reading state does not reopen an editing pass or steal navigation focus

  @WS24 @restore
  Scenario: WS24 Restart restores view preferences
    Given valid section preferences refer to unchanged entities
    When I restart the application at its default entry
    Then its remembered active section and valid target are restored
    And explicit direct addresses still take precedence

  @WS25 @restore
  Scenario: WS25 Bad preferences cannot break the shell
    Given section preferences are malformed or have an unsupported version
    When I start the application
    Then a usable default context appears without an exception or graph mutation

  @WS26 @restore
  Scenario: WS26 Remembered deleted entity falls back safely
    Given the remembered Knowledge Base page was deleted
    When I select Knowledge Base without a direct deep link
    Then its index opens without recreating that page

  @WS27 @restore @save
  Scenario: WS27 Optional storage failure is not a save acknowledgement
    Given writing view preferences fails
    When I perform a clean section transition
    Then navigation still works in this session
    And no unrelated pending draft is reported as saved

  @WS28 @resize @restore
  Scenario: WS28 Visibility and widths have distinct lifetimes
    Given I chose different navigator widths in Journal and Knowledge Base
    When I revisit each section in this session
    Then each keeps its width and the activity bar keeps its own width
    When I restart the application
    Then navigator widths reset and global persisted visibility is retained

  @WS29 @ui
  Scenario: WS29 Hidden navigator still permits section changes
    Given the navigator is collapsed
    When I select another section
    Then its main context opens and the activity bar remains reachable
    And the navigator remains collapsed

  @WS30 @ui
  Scenario: WS30 Search belongs to the active section
    Given Knowledge Base has a hidden navigator
    When I activate Search
    Then that navigator opens and its search field receives focus
    When Projects has no available search provider
    Then Search is disabled rather than targeting another section's field

  @WS31 @layout @ui
  Scenario: WS31 Narrow shell uses an overlay
    Given a 320px-wide window at normal zoom
    When I open its navigator
    Then a dismissible overlay appears without squeezing a parallel main column
    And section navigation remains reachable without document horizontal scrolling

  @WS32 @layout @ui
  Scenario: WS32 Panes retain independent scroll and maximized exit
    Given both the navigator and main view contain overflowing content
    When I scroll each pane separately
    Then the other pane and activity bar keep their positions
    When I maximize a long block
    Then the block scrolls and its exit control stays operable

  @WS33 @resize
  Scenario: WS33 Content minimum follows the active navigator
    Given Journal has a calendar and Knowledge Base has none
    When I resize each navigator to its content minimum
    Then Journal keeps a complete calendar including its paddings
    And Knowledge Base does not measure a hidden Journal calendar

  @WS34 @resize
  Scenario: WS34 Width clamp preserves the main area
    Given the 70 percent cap would violate the usable main-area minimum
    When I widen the navigator
    Then the maximum is reduced to preserve the main area
    And an impossible minimum-to-maximum range uses the overlay layout

  @resize-regression @ui
  Scenario: Resize highlight keeps the existing quick fade
    Given the navigator is open
    When I hover over its right boundary for 400 milliseconds
    Then a bright resize band and horizontal-resize cursor are visible
    When I move away for 400 milliseconds
    Then the band has faded away

  @resize-regression @ui
  Scenario: Navigator cap excludes the activity bar
    Given a desktop viewport with room for the main minimum at the cap
    When I drag the navigator boundary far right
    Then the navigator width is 70 percent of the window inner width
    And the activity bar width is unchanged

  @resize-regression @ui
  Scenario: Journal minimum includes the complete calendar
    Given the Journal navigator in side-by-side layout
    When I drag its boundary far left
    Then the complete calendar and its paddings fit
    And document and main view have no horizontal scrollbar

  @resize-regression @ui
  Scenario: Resize pointer accounts for rail offset and zoom
    Given the navigator follows the activity bar at zoom 1.3
    When I drag its boundary to a pointer position inside the width limits
    Then the released boundary lies within 2 visual pixels of the pointer
    And grabbing it caused no positional jump

  @sidebar-regression @ui
  Scenario: Toggle hides and shows with a slide
    Given an open left sidebar
    When Toggle left sidebar is pressed twice
    Then the sidebar slides out and back without losing main view state
    And the activity bar remains reachable throughout

  @sidebar-regression @ui
  Scenario: Visibility survives a reload
    Given the left sidebar was hidden
    When the page is reloaded
    Then the sidebar is still hidden and toggling again restores it

  @sidebar-regression @ui
  Scenario: Search reveals a hidden sidebar
    Given the active section offers search and its sidebar is hidden
    When Search is activated
    Then the sidebar opens and that section search field takes focus
