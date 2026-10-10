## ADDED Requirements

### Requirement: Application navigation bar spans the shell
The web shell SHALL render one horizontal navigation bar across the full application width ABOVE the
left sidebar, containing breadcrumbs and the save status between a left-pinned icon group (Toggle left
sidebar, Go back, Go forward, Search — in that order) and a right-pinned icon group (Toggle right
sidebar, More — in that order). The bar is below the system Electron menu and replaces nothing about it.

#### Scenario: Placement above the sidebar
- **GIVEN** the app shell is rendered
- **WHEN** the navigation bar and the sidebar are measured
- **THEN** the bar spans the viewport width at the top of the content area, and the sidebar begins no
  higher than the bar's bottom edge

#### Scenario: Group composition and order
- **GIVEN** the navigation bar is rendered
- **WHEN** its buttons are enumerated
- **THEN** the left group reads Toggle left sidebar, Go back, Go forward, Search, and the right group
  reads Toggle right sidebar, More

#### Scenario: Inert reserved controls
- **GIVEN** the right sidebar cycle has not started
- **WHEN** the shell renders the right group
- **THEN** Toggle right sidebar is visible but disabled

### Requirement: Left sidebar collapses smoothly and remembers its state
The renderer SHALL toggle the left sidebar with a smooth slide animation, persist its visibility across
reloads as a renderer layout preference, and let the Search control reveal a hidden sidebar and focus
its search field.

#### Scenario: Toggle hides and shows with a slide
- **GIVEN** an open left sidebar
- **WHEN** Toggle left sidebar is pressed twice
- **THEN** the sidebar leaves the layout with an animated slide on the first press and slides back open
  on the second, without the main pane losing its state

#### Scenario: Visibility survives a reload
- **GIVEN** the left sidebar was hidden
- **WHEN** the page is reloaded
- **THEN** the sidebar is still hidden, and toggling again restores it

#### Scenario: Search reveals a hidden sidebar
- **GIVEN** the left sidebar is hidden
- **WHEN** the Search control is pressed
- **THEN** the sidebar opens and its search field takes focus

### Requirement: Shell panes scroll independently
The shell SHALL lock itself to the viewport height and give the left sidebar and the main pane each
their own scrolling context with its own scrollbar, so that scrolling one pane never scrolls the other.

#### Scenario: Main pane scrolls alone
- **GIVEN** a page whose content exceeds the pane height
- **WHEN** the person scrolls inside the main pane
- **THEN** the main pane scrolls and the sidebar's scroll position does not change

#### Scenario: Sidebar scrolls alone
- **GIVEN** a sidebar whose content exceeds the pane height
- **WHEN** the person scrolls inside the sidebar
- **THEN** the sidebar scrolls and the main pane's scroll position does not change

### Requirement: Page export lives in the More menu
The More control SHALL open a dropdown menu of two groups separated by a horizontal divider — page
export in the upper group and a settings entry in the lower group — with export performing the same
markdown export the article toolbar button performed, and the menu closing on Escape and outside
presses. The article toolbar no longer hosts the export control.

#### Scenario: Menu structure
- **GIVEN** the navigation bar is rendered
- **WHEN** More is pressed
- **THEN** the menu opens with an upper group containing «Экспорт страницы» and a lower group
  containing «Настройки», separated by a divider, and More reports the expanded state

#### Scenario: Export from the menu
- **GIVEN** an open page and the More menu open
- **WHEN** «Экспорт страницы» is chosen
- **THEN** the markdown file download for the page is offered exactly as the former toolbar button did,
  and the menu closes

#### Scenario: Menu dismissal
- **GIVEN** the More menu is open
- **WHEN** the person presses Escape or clicks outside the menu
- **THEN** the menu closes without performing any action

#### Scenario: Inert settings entry
- **GIVEN** the More menu is open
- **WHEN** the lower group is inspected
- **THEN** «Настройки» is present but disabled, and pressing it performs nothing
