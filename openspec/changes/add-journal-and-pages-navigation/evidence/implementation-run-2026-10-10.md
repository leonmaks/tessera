# Реализация add-journal-and-pages-navigation — прогоны и замеры

Хост: Windows, `cmd.exe`; замеры версии сняты командой в этом же наборе:
`node --version` → `v24.21.0`, `pnpm --version` → `10.33.0`.
Составная форма `&`/`&&` не использовалась — по одной команде на вызов.
Контрольная точка планинг-сета и PRE-гейта: `BASE_COMMIT 0561abb33ed5248d08867a4011cb82ff9faa1333`,
букинг PRE PASS и флип в `IMPLEMENTATION` — `309d807` (красная база снята с этого HEAD).

## §1 Красная базовая линия (снята до любой production-правки)

Ниже — фактические прогоны задач 1.1–1.5. Причина каждого провала — отсутствие маршрутизации и
производных представлений (недостающий модуль/отсутствие маршрута в политике оболочки), а не
инфраструктура: ни один существующий assert не изменён и ни один тест не помечен skipped.
Подтверждение additions-only по существующим файлам (`git diff --numstat`):
`tests/desktop/client.spec.ts` `77 0`, `tests/unit/desktop-policy-close-bounds-zoom.test.ts` `36 0`.
Новые файлы: `tests/unit/app-routes.test.ts`, `tests/bdd/features/journal-navigation.feature`,
`tests/bdd/steps/journal-navigation.steps.ts`, `tests/e2e/navigation.spec.ts`; `git status
--porcelain` перечисляет ровно эти шесть путей — все внутри `IMPLEMENTATION_SCOPE` (`tests/**`).

### 1.1 `pnpm test tests/unit/app-routes.test.ts` — красный по причине «модуля нет»

```
 ❯ tests/unit/app-routes.test.ts (0 test)
 Test Files  1 failed (1)
      Tests  no tests
 FAIL  tests/unit/app-routes.test.ts [ tests/unit/app-routes.test.ts ]
Error: Cannot find module '../../packages/domain/src/routes.js' imported from C:/Work/gigacode/tessera/tests/unit/app-routes.test.ts
      2| import { parseRoute, hrefFor, isFirstPartyPath } from '../../packages/…
Exit Code: 1
```

### 1.2 `pnpm test tests/unit/desktop-policy-close-bounds-zoom.test.ts` — 1 провал из 12

```
 ❯ tests/unit/desktop-policy-close-bounds-zoom.test.ts (12 tests | 1 failed) 13ms
   ✓ keeps the existing renderer and export policies exported beside the new ones 0ms
   × trusts every first-party route address of the closed table 6ms
   ✓ refuses malformed routes beside each accepted shape 0ms
   ✓ keeps query strings, foreign origins and non-main frames refused on a route address 0ms
 Test Files  1 failed (1)
      Tests  1 failed | 11 passed (12)
 FAIL ... > trusts every first-party route address of the closed table
AssertionError: expected false to be true // Object.is equality
     97|   expect(trustedRenderer('tessera://app/journal', true)).toBe(true);
```

Зелёные пары отказов ожидаемы: политика сегодня и так fail-closed, поэтому они не могут быть
красными; красным обязан стать положительный случай маршрута — им он и стал. Закреплённые ожидания
(`:82` доверие `index.html`, `:83` отказ чужому хосту и `desktop-lifecycle.test.ts:4` про
`index.html#page`) остались без изменений и прошли.

### 1.3 `pnpm test:bdd --tags @journal-navigation` — 15 провалов из 16

```
16 scenarios (1 passed, 15 failed)
107 steps (68 passed, 24 skipped, 15 failed)
  1) Days with content are listed newest first # tests\bdd\features\journal-navigation.feature:9
       When the journal feed is read # tests\bdd\steps\journal-navigation.steps.ts:118
           Error [ERR_MODULE_NOT_FOUND]: Cannot find module 'C:\Work\gigacode\tessera\apps\web\src\journal-views.js'
```

Все 15 провалов — один и тот же `ERR_MODULE_NOT_FOUND` на `apps/web/src/journal-views.js` (лента,
производное дерево и множество реальных страниц ещё не существуют); модуль подключается лениво,
поэтому остальные фичи набора во время красной фазы не ломаются. Единственный зелёный сценарий —
«Renaming an ordinary page cannot capture a journal date identity»: это закрепленный отказ воркера
(`editor-runtime.ts:86-88`, дедуп заголовков `:84`), он зелёный до изменения кода и обязан остаться
зелёным после (строка 19 таблицы покрытия).

### 1.4 `pnpm test:e2e navigation.spec.ts --retries=0` — 8 провалов из 9

```
  x  1 › the journal feed lists non-empty days newest first and every day link carries its canonical path (6.7s)
  x  2 › the journal section control leads to the feed address (6.0s)
  x  3 › the pages navigator lists real titles only and opens a page at its own address (6.2s)
  ok 4 › a deep link to a journal day serves that day and survives a document reload (1.5s)
  x  5 › history traversal restores the addressed views and settles the open editing pass (30.1s)
  x  6 › a journal day UUID under the ordinary page address explains itself without showing the day (6.2s)
  x  7 › a canonical date without a day and a non-canonical date both resolve to nothing and write nothing (6.1s)
  x  8 › an address without a page draws the listing instead of some page (6.3s)
  x  9 › a modifier click keeps the native browser behaviour (6.1s)
  8 failed / 1 passed (1.7m)
```

Провалы — на отсутствии ленты, ссылок-якорей с путями и состояния «не найдено»:
`locator('.journal-feed a.feed-day')` / `getByRole('link', { name: 'ЖУРНАЛ' })` /
`locator('nav[aria-label="Дерево страниц"]')` / `locator('.not-found')` → «element(s) not found».
Честная оговорка про единственный зелёный прогон №4: глубокая ссылка сегодня «проходит» по запасной
выборке первой страницы снапшота (`apps/web/src/main.tsx:105`) и по SPA-fallback dev-сервера, а не
потому, что маршрут существует; после §2 он обязан оставаться зелёным по настоящей причине, и
задача 2.6 как раз убирает резервную выборку, которая сейчас его маскирует.

### 1.5 `pnpm build:desktop` → `pnpm test:desktop client.spec.ts -g "route:"` — 3 провала из 3

Сборка шейла: `dist/desktop/web/index.html 0.34 kB`, `assets/index-BzPfjbJC.css 8.04 kB`,
`assets/index-BuCXqlvB.js 711.10 kB`; в собранном `index.html` ассеты объявлены абсолютными путями
(`<script type="module" crossorigin src="/assets/index-….js">`,
`<link rel="stylesheet" crossorigin href="/assets/index-….css">`), то есть зарегистрированный
PRE-замечанием риск относительных путей подтверждён как отсутствующий.

```
  x  1 › route: a journal day address receives the editor document and its absolute assets (12.1s)
  x  2 › route: renderer trust at a route address keeps the close handshake and the Markdown export (32.0s)
  x  3 › route: unknown, malformed and query-carrying addresses are refused while routes get the document (1.9s)
  3 failed
```

Причины прогонов по порядку: навигация главного кадра на `tessera://app/journal/<дата>` сегодня
отвергается guard'ом (`apps/desktop/src/main.ts:115` читает `trustedRenderer`, которая знает только
`/` и `/index.html`), поэтому документ на маршруте не появляется; прогон №2 падает следом за тем же
(`Текст блока` не найден после отменённой навигации); прогон №3 вскрывает отдельный реальный пробел,
который закрепляет дельта-сценарий «Query-carrying address is refused»:

```
Error: отказ обязан быть у каждого адреса, получено: 400, 400, 400, 400, 200, 400, 400
```

Пятая позиция — `/index.html?next=//evil`, и сегодня `protocol.handle` (`apps/desktop/src/main.ts:105-107`)
отдаёт по нему `index.html`, потому что `assetPath` получает только `pathname` и query вообще не
участвует в решении. Это не ослабление ожидания, а находка красной базы: §2 обязан отказаться и от
любого адреса с query, включая базовый.

### 1.6 Итог красной базы

Красная линия зафиксирована: 1.1 — модуль не резолвится; 1.2 — маршрут не доверен; 1.3 — 15/16
сценариев падают на отсутствии представлений; 1.4 — 8/9 e2e падают на отсутствии маршрутизации;
1.5 — все три desktop-прогона падают, включая неподтверждённый отказ по query. Ни один assert
существующего теста не изменён (`git diff --numstat` даёт нули удалённых строк), skipped-флагов нет.
