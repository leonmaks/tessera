## ADDED Requirements

### Requirement: Editor navigation uses shareable first-party page URLs
The editor SHALL address pages through first-party URLs and navigation controls SHALL be anchors
exposing those URLs, so that a user can copy, reload and share the address of the shown page.
In-app activation of such a control SHALL update the browser history without discarding the running
editor session, and traversing history SHALL restore the addressed view. Only addresses the editor
can resolve SHALL be handled in-app; anything else SHALL NOT be rewritten silently. Uncommitted
editing work SHALL be settled before the view changes, whatever caused the change, including
history traversal.

#### Scenario: Page control exposes an address
- **GIVEN** a saved page is offered in navigation
- **WHEN** its control is rendered
- **THEN** the control SHALL be an anchor carrying the address of that page

#### Scenario: Activation keeps the editor session
- **GIVEN** the editor shows one page
- **WHEN** the user activates another page's control without modifiers
- **THEN** the shown page SHALL change without a full document reload
- **AND** unsaved editing work SHALL be committed before the view changes

#### Scenario: History traversal restores the addressed view
- **GIVEN** the user visited three addresses in one session
- **WHEN** the user navigates back and then forward
- **THEN** the corresponding addressed views SHALL be restored in order

#### Scenario: Address survives reload
- **GIVEN** any resolvable page address
- **WHEN** the document is reloaded at that address
- **THEN** the same page SHALL be displayed after the reload

#### Scenario: Modifier clicks keep native semantics
- **GIVEN** a page control with an address
- **WHEN** the user activates it with a browser modifier or a non-primary button
- **THEN** the in-app history interception SHALL NOT swallow that activation

#### Scenario: Unresolvable address explains itself
- **GIVEN** an address whose page no longer exists
- **WHEN** it is opened
- **THEN** the editor SHALL state that the page was not found
- **AND** the address bar SHALL NOT be silently rewritten to another location

#### Scenario: Listing screen is not replaced by some page
- **GIVEN** a graph with at least one page and an address that does not address any page
- **WHEN** that address is opened
- **THEN** the listing of the addressed section SHALL be displayed
- **AND** no other page SHALL be substituted for the missing addressed page

### Requirement: Ordinary pages have a dedicated navigator
The editor SHALL offer a first-party ordinary-page navigator whose tree lists ordinary pages by
their stored titles and exposes their blocks as descendants, addressing each page by its own
address. Journal day pages SHALL NOT appear in this navigator. Creating a page from the editor
SHALL land on the created page's own address.

#### Scenario: Navigator lists real titles only
- **GIVEN** ordinary pages titled `Проект А` and `2026-10-26` plus a journal day for `2026-10-26`
- **WHEN** the ordinary-page navigator is opened
- **THEN** both ordinary titles SHALL be listed verbatim
- **AND** the journal day SHALL NOT be listed

#### Scenario: Blocks appear as descendants of their page
- **GIVEN** an ordinary page with a root block that has a child block
- **WHEN** the ordinary-page navigator is opened
- **THEN** the child block SHALL be presented under its parent block under the page

#### Scenario: Opening a page from the navigator
- **GIVEN** the ordinary-page navigator is open
- **WHEN** the user activates a listed page
- **THEN** that page's editable content SHALL be shown at the page's own address
- **AND** its title SHALL remain editable

#### Scenario: Creation lands on the new address
- **GIVEN** the editor is showing the journal feed
- **WHEN** the user creates a page named `Проект Б`
- **THEN** the created page SHALL be displayed at its own address
- **AND** the graph revision SHALL have advanced by that one creation operation
