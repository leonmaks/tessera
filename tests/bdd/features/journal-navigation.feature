@journal-navigation
Feature: Journal navigation views are derived from block attachment and one namespace per page kind
  A `/journal` listing is a derived reading of the immutable editor snapshot: only days that carry
  at least one live block appear, newest date first, and the blocks of a day are shown as the tree
  their parent/order/page relationships already define. Journal days and ordinary pages stay two
  disjoint navigation namespaces inside one UUID space, distinguished by the canonical journal date.
  Reading any of these listings writes nothing to the graph.

  Scenario: Days with content are listed newest first
    Given an empty local editor graph
    And journal days with a block exist for "2026-10-24", "2026-10-26" and "2026-10-25"
    When the journal feed is read
    Then the journal feed lists the days "2026-10-26, 2026-10-25, 2026-10-24"

  Scenario: Empty day is absent from the feed
    Given an empty local editor graph
    And journal days with a block exist for "2026-10-24", "2026-10-26" and "2026-10-25"
    And a journal day "2026-10-20" with no blocks
    When the journal feed is read
    Then the journal feed lists the days "2026-10-26, 2026-10-25, 2026-10-24"
    And the journal feed does not list the day "2026-10-20"

  Scenario: Day becomes listed once it has content
    Given an empty local editor graph
    And a journal day "2026-10-20" with no blocks
    When the journal feed is read
    Then the journal feed does not list the day "2026-10-20"
    When I save a block on journal day "2026-10-20"
    Then the journal feed lists the days "2026-10-20"

  Scenario: Feed reading writes nothing
    Given an empty local editor graph
    And journal days with a block exist for "2026-10-24", "2026-10-26" and "2026-10-25"
    And an ordinary page titled "Проект А" holding a block "План"
    When the journal feed is read
    And the journal feed is read again
    Then reading the journal feed did not advance the graph revision

  Scenario: Ordinary pages are not part of the journal feed
    Given an empty local editor graph
    And journal days with a block exist for "2026-10-24", "2026-10-26" and "2026-10-25"
    And an ordinary page titled "Проект А" holding a block "План"
    When the journal feed is read
    Then the journal feed lists only journal days
    And the journal feed does not list the ordinary page "Проект А"

  Scenario: Root blocks attach under their day
    Given an empty local editor graph
    And a journal day "2026-10-26" with the root blocks "Первая" and "Вторая"
    Then the journal day "2026-10-26" shows its root blocks "Первая, Вторая"

  Scenario: Nested group stays a group
    Given an empty local editor graph
    And a journal day "2026-10-26" where the block "Родитель" holds the child blocks "Первый" and "Второй"
    Then on the journal day "2026-10-26" the child blocks "Первый, Второй" stay grouped under the block "Родитель"

  Scenario: Collapsed subtree stays collapsed
    Given an empty local editor graph
    And a journal day "2026-10-26" where the block "Родитель" holds the child blocks "Первый" and "Второй"
    And the graph revision is remembered
    When the nested group of the block "Родитель" is collapsed for this renderer
    Then on the journal day "2026-10-26" the descendants of the block "Родитель" stay hidden
    And the journal day "2026-10-26" shows the block "Родитель"
    And the remembered graph revision did not change

  Scenario: Moving a block reattaches it in the view
    Given an empty local editor graph
    And a journal day "2026-10-26" with the root blocks "Первая" and "Вторая"
    And a journal day "2026-10-24" with no blocks
    When I move the block "Вторая" to the journal day "2026-10-24"
    Then the journal day "2026-10-26" no longer shows the block "Вторая"
    And the journal day "2026-10-24" shows the block "Вторая"
    And the block "Вторая" keeps its UUID

  Scenario: Date-titled ordinary page stays ordinary
    Given an empty local editor graph
    And an ordinary page titled "2026-10-26" holding a block "Обычная запись"
    And a journal day "2026-10-26" with the root blocks "Запись дня"
    When the journal feed is read
    Then the ordinary page "2026-10-26" and the journal day "2026-10-26" are distinct live pages
    And the ordinary-page navigator omits every journal day
    And the journal feed lists only journal days

  Scenario: Ordinary navigator omits journal days
    Given an empty local editor graph
    And journal days with a block exist for "2026-10-24", "2026-10-26" and "2026-10-25"
    And an ordinary page titled "Проект А" holding a block "План"
    And an ordinary page titled "Проект Б" holding a block "Смета"
    Then the ordinary-page navigator counts 2 pages
    And the ordinary-page navigator lists the title "Проект А"
    And the ordinary-page navigator omits every journal day

  Scenario: Journal listings omit ordinary pages
    Given an empty local editor graph
    And journal days with a block exist for "2026-10-26"
    And an ordinary page titled "Проект А" holding a block "План"
    When the journal feed is read
    Then the journal feed lists the days "2026-10-26"
    And the journal feed lists only journal days

  Scenario: Blocks appear as descendants of their page
    Given an empty local editor graph
    And an ordinary page titled "Проект А" where the block "Этап" holds the child block "Задача"
    Then on the ordinary page "Проект А" the block "Задача" is presented under the block "Этап"

  Scenario: Creation lands on the new address
    Given an empty local editor graph
    And journal days with a block exist for "2026-10-26"
    And an ordinary page titled "Проект А" holding a block "План"
    When I create an ordinary page titled "Проект Б"
    Then the created page is an ordinary page
    And the creation advanced the graph revision by exactly one
    And the ordinary-page navigator counts 2 pages

  Scenario: Page creation cannot cross into the journal namespace
    Given an empty local editor graph
    And a journal day "2026-10-26" with the root blocks "Запись дня"
    And the ordinary-page navigator is counted
    When I create an ordinary page titled "2026-10-26"
    Then the creation resolves to the journal day "2026-10-26"
    And no ordinary page titled "2026-10-26" exists
    And the creation did not advance the graph revision
    And the ordinary-page navigator count is unchanged

  Scenario: Renaming an ordinary page cannot capture a journal date identity
    Given an empty local editor graph
    And a journal day "2026-10-26" with the root blocks "Запись дня"
    And an ordinary page titled "Проект А" holding a block "План"
    When I try to rename that ordinary page to "2026-10-26"
    Then the rename is refused and the ordinary page keeps the title "Проект А"
    And the journal day "2026-10-26" still resolves to its own page
