## ADDED Requirements

### Requirement: Application navigation bar spans the shell
The web shell SHALL render one horizontal navigation bar across the full application width ABOVE the
left sidebar as a left-pinned icon group (Toggle left sidebar, Go back, Go forward, Search — in that
order) and a right-pinned icon group (More, Toggle right sidebar — in that order). The bar hosts no
breadcrumbs and no persistent saved-state label: once every write is acknowledged the bar is silent,
and only transient activity («Сохранение…» while unacknowledged writes exist, «Загрузка…» before the
graph first answers) is announced there. The bar has no fixed height of its own — its height follows
from its buttons plus 8px vertical and 16px horizontal padding.

#### Scenario: Placement above the sidebar
- **GIVEN** the app shell is rendered
- **WHEN** the navigation bar and the sidebar are measured
- **THEN** the bar spans the viewport width at the top of the content area, and the sidebar begins no
  higher than the bar's bottom edge

#### Scenario: Group composition and order
- **GIVEN** the navigation bar is rendered
- **WHEN** its buttons are enumerated
- **THEN** the left group reads Toggle left sidebar, Go back, Go forward, Search, and the right group
  reads More, Toggle right sidebar

#### Scenario: Inert reserved controls
- **GIVEN** the right sidebar cycle has not started
- **WHEN** the shell renders the right group
- **THEN** Toggle right sidebar is visible but disabled

#### Scenario: The idle bar stays silent about saving
- **GIVEN** a page whose every draft has been committed to the graph
- **WHEN** the navigation bar is inspected
- **THEN** it holds no saved-state text such as «Все изменения сохранены»

#### Scenario: Bar height follows its content
- **GIVEN** the shell is rendered on a desktop viewport
- **WHEN** the navigation bar's box and its buttons are measured
- **THEN** the bar's height equals the button height plus 16px of vertical padding, with no fixed
  height applied

### Requirement: Document header carries the breadcrumbs
An open page or journal day SHALL show the navigation breadcrumbs in the document header, directly
above the page title, in the place of the former «СТРАНИЦА» eyebrow: a link to the namespace root
(«Страницы» for ordinary pages, «Журнал» for journal days) followed by the open document's display
title. The navigation bar hosts no breadcrumbs.

#### Scenario: Breadcrumbs on a page
- **GIVEN** an ordinary page is open
- **WHEN** its document header is inspected
- **THEN** it shows a link to the pages index followed by the page title, and the navigation bar
  contains no breadcrumb element

#### Scenario: Breadcrumbs on a journal day
- **GIVEN** a journal day is open
- **WHEN** its document header is inspected
- **THEN** it shows a link to the journal feed followed by the day's display title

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
