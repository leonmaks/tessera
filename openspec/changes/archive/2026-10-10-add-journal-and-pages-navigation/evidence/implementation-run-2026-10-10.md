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

## 2. Зелёные прогоны после минимальных правок

Хост тот же, что и в красной базе: `node --version` = `v24.21.0`, `pnpm --version` = `10.33.0`
(замер команды см. §1.6). Производственные файлы после BASE_COMMIT `0561abb` и букинга PRE
`309d807`: `packages/domain/src/routes.ts`, `packages/domain/src/index.ts`,
`packages/desktop-cli-runtime/src/shell-routes.ts`, `packages/desktop-cli-runtime/src/desktop-policy.ts`,
`apps/desktop/src/main.ts`, `apps/web/src/router.ts`, `apps/web/src/journal-views.ts`,
`apps/web/src/main.tsx`, `apps/web/src/style.css`.

### 2.1/2.2 Грамматика маршрутов и политика оболочки

`pnpm test tests/unit/app-routes.test.ts tests/unit/desktop-lifecycle.test.ts tests/unit/desktop-policy-close-bounds-zoom.test.ts`

```
 ✓ tests/unit/app-routes.test.ts (9 tests) 7ms
 ✓ tests/unit/desktop-lifecycle.test.ts (3 tests) 5ms
 ✓ tests/unit/desktop-policy-close-bounds-zoom.test.ts (12 tests) 9ms

 Test Files  3 passed (3)
      Tests  24 passed (24)
```

Закреплённые красной базой строки (`desktop-policy-close-bounds-zoom.test.ts:82`, `:83` и
`desktop-lifecycle.test.ts:4` про `index.html#page`) прошли без правок. Статические проверки границ:

```
> node scripts/check-boundaries.mjs
Architecture boundaries: OK
```

Разрешитель «ассет или маршрут» вынесен в `packages/desktop-cli-runtime/src/shell-routes.ts`, а
наружу отдаётся через уже публичный подпуть `…/desktop-policy` (`export { resolveShellRequest }`), а
не через новую запись в `packages/desktop-cli-runtime/package.json`: карта `exports` этого пакета
находится вне забукированного `IMPLEMENTATION_SCOPE`, поэтому расширять её «тихо» нельзя — см. также
правило о STOP вместо расширения scope. `apps/desktop/src/main.ts::protocol.handle` теперь: любой
адрес с query отвергается до ветвей (`400`), `resolveShellRequest` решает «ассет vs маршрут», маршрут
получает собранный `index.html` с теми же `Content-Security-Policy` и `X-Content-Type-Options:
nosniff`, а неизвестный путь остаётся ошибкой (`404`), а не документом-запасным вариантом.

### 2.3–2.6 Роутер, экраны `/journal`, `/pages` и состояние «не найдено»

`pnpm test:bdd --tags @journal-navigation`

```
16 scenarios (16 passed)
108 steps (108 passed)
```

`pnpm test:e2e session-restore.spec.ts navigation.spec.ts --reporter=line --workers=1`

```
Running 13 tests using 1 worker
 …navigation.spec.ts › 9 прогонов — все ok
 …session-restore.spec.ts › 4 прогона — все ok
  13 passed (41.5s)
```

Отдельно `pnpm test:e2e stale-session.spec.ts --reporter=line --workers=1` → `1 passed (6.1s)`
(Verify второй половины 2.3).

Три правки в собственных тестах красной базы, найденные на зелёной фазе (ослабления ожиданий нет,
изменены только шаги/носители события):

1. Сценарий `Date-titled ordinary page stays ordinary` не содержал `When the journal feed is read`,
   поэтому Then про ленту читал незаполненное поле мира (`лента должна что-то показать → false`).
   Добавлен шаг чтения; множество предпосылок и все Then остались прежними. После правки — `16/16`.
2. Тест истории: ошибка в учёте стека — после двух `goForward` приложение стоит на `/pages/<uuid>`,
   и черновик открывался на экране реальной страницы, а следующий `goBack` ожидался на ленте. Добавлен
   шаг назад на экран дня перед открытием правки; утверждение «черновик дня сохраняется до смены экрана
   историей» осталось тем же (тот же маркер, та же проверка снапшота дня).
3. Клик с модификатором: замер при зелёной интеграции показал, что Chromium открывает вкладку по
   Ctrl+click в фоне и сообщает о ней на контексте, а не событием `popup` на странице:
   `контекст: ["http://127.0.0.1:4180/journal","http://127.0.0.1:4180/journal/2026-03-03"] |
   текущая: http://127.0.0.1:4180/journal`. Ожидание переведено на `context.waitForEvent('page')`;
   проверялось также, что обработчик приложения на модифицированный клик не вызывает
   `preventDefault` (`defaultPrevented=false`).

### 2.2/2.5 Наблюдаемая находка: левый навигатор был кликабелен только частично

Первый в наборе клик по ссылке списка страниц (`nav[aria-label="Страницы"] a`) упёрся в
перехват указателя; замер геометрии при окне 1280×720:

```
ссылок=3 | nav clientHeight=19 scrollHeight=129 | nav rect top=537 bottom=556
последняя ссылка rect top=624 bottom=663 | elementFromPoint центра=FOOTER.
```

То есть флекс-колонка сайдбара сжимала `nav` до 19 px, ссылки выходили за его бокс и оказывались под
`<footer>`/`<form class="new-page">`. Это состояние существовало и до change (список рендерился теми
же правилами), но пока ссылки были кнопками, по ним никто не ходил; пункт 6 постановки требует
работающий левый навигатор, поэтому в `apps/web/src/style.css` (внутри `IMPLEMENTATION_SCOPE`)
добавлено: сайдбар прокручивается целиком, `nav` внутри него получает минимальную высоту. Замер после
правки при тех же 1280×720:

```
ссылок=5 nav clientHeight=180 scrollHeight=213 rect=537..717 — клик по последней ссылке прошёл,
URL стал адресом этой страницы
```

Минимальная высота выбрана так, чтобы список гарантированно вмещал несколько строк, а остальная
панель оставалась доступной прокруткой; правок в сетке календаря и редактора нет.

### 2.4/2.5/2.6 Чем именно закреплены контрактные сценарии

- 2.4 — `pnpm test tests/unit/app-routes.test.ts` → `Tests 9 passed (9)` (транскрипт §2.1/2.2). Closed-
  таблица case-sensitive (`/Journal`, `/PAGES`, `/journal/2026-10-26/extra` → `undefined`), ровно один
  хвостовой слэш нормализуется (`/journal/` → лента), календарная валидность даты (`2026-02-30`,
  `2026-13-45` отвергаются, то есть строже `\d{4}-\d{2}-\d{2}` из `packages/domain/src/journals.ts:4`),
  UUID через тот же `z.uuid()`, что и `packages/domain/src/editor-protocol.ts:3`; `hrefFor(parseRoute(p)) === p`
  для канонических путей и `undefined` для неканонических — обратимость, и `hrefFor` остаётся единственным
  местом сборки href (в `apps/web/src` буквальных путей маршрутов не осталось, кроме двух подсказок
  namespace-состояния, где адрес выводится из даты). Слой графа не затронут: в `packages/{domain,graph-worker,graph-client}`
  изменены только `src/routes.ts` (новый) и `src/index.ts` (строка реэкспорта); ни один открытый блок,
  свёрнутое поддерево, черновик или фокус в этих прогонах не участвует — маршрут это только входной
  параметр представления (свойство проверяет сценарий «History traversal keeps the unsaved day draft»).
- 2.5 — `pnpm test:e2e navigation.spec.ts --reporter=line --workers=1` → `9 passed (16.1s)`. Отказ
  несуществующего адреса и адреса с query закреплён на уровне оболочки desktop-прогоном «route: unknown,
  malformed and query-carrying addresses are refused while routes get the document» (§3.3), а на вебе —
  прогонами «a canonical date without a day and a non-canonical date both resolve to nothing and write
  nothing» и «an address without a page draws the listing instead of some page». Разделение имён:
  реальные страницы дают ровно `{uuid, title}` в исходном порядке снапшота (`ordinaryPages`), дни —
  `{uuid, date, blocks}` с датой вместо заголовка (`journalFeed`); множества не пересекаются ни по uuid,
  ни по строке (`2026-10-26` в списке страниц ≠ день с тем же текстом), имя дня остаётся пустым, а
  переименование реальной страницы не может захватить адрес дня — сценарий «Renaming an ordinary page
  cannot capture a journal date identity» зелёный и до правки (закреплённый отказ воркера
  `packages/graph-worker/src/editor-runtime.ts:86-88`), и после.
- 2.6 — резервная выборка `?? state.pages[0]` из `apps/web/src/main.tsx` удалена; кандидат на очистку
  пустого дня и курсор календаря выводятся из адреса (`addressedUuid`), а не из первой страницы снапшота.
  Закрепляющие прогоны: `pnpm test:e2e stale-session.spec.ts --reporter=line --workers=1` →
  `1 passed (6.1s)`; `pnpm test:e2e session-restore.spec.ts navigation.spec.ts --reporter=line --workers=1`
  → `13 passed (41.5s)`, включая «leaving a day discards a day that was emptied while open» — ожидание
  `страница=2 | блок=0 | транзакция=3` осталось прежним по смыслу (число реальностей считается по
  реальным страницам). Кросс-адресная ссылка из ленты в реальную страницу закреплена шагом «And a link
  from the journal to that page opens the ordinary page address» (BDD), кликабельный вариант — e2e-прогоном
  «the pages navigator lists real titles only and opens a page at its own address».

## 3. Регрессии и перенос носителя адреса в существующих наборах

### 3.0 Первый полный прогон после §2 — два провала, оба разобраны до причины

`pnpm test:e2e --reporter=line --workers=1` → `2 failed, 1 skipped, 54 passed (4.1m)`. Провалы:
`session-restore.spec.ts:1 › session: selection and expanded block survive reload`
(`Received array: []` на `expect(idList(stored?.selected)).toContain(second)` при прохождающем
`stored.pageId`) и `working-editor.spec.ts:1 › pages navigate, rename, search text, select and move
blocks, and export` (`waiting for getByRole('navigation').getByRole('button', { name: 'Pages …' })`).
`1 skipped` — предсуществующий `test.fixme` «@phase-07 backlink panel …»
(`tests/e2e/editor.spec.ts:120`), к change не относится. Бухгалтерская оговорка: один фоновый прогон
упал мгновенно на `Error: Port 4180 is already in use` (дубль запуска при ещё живом предыдущем); ни
один тест в нём не стартовал, к поведению приложения отношения не имеет.

**Провал №2 — носитель, а не ожидание.** Навигатор страниц по пункту 6 постановки отдаёт адреса,
поэтому его элементы стали ссылками (`apps/web/src/main.tsx:526`: `a.page-link href={hrefFor(…)}`).
В `tests/e2e/working-editor.spec.ts:104`,`:115` изменена только роль локатора (`button` → `link`);
множество кликаемых сущностей, переход и все последующие assert (включая байты Markdown-экспорта и
`toHaveCount(1)` после поиска) остались прежними. То же в `tests/desktop/cross-shell.spec.ts:103`,
`:110`,`:111` — там сценарий общий для двух оболочек, то есть дифференциальная проверка выполняется
над одним и тем же носителем в обеих.

**Провал №1 — закреплённый дебаунс против проверки «ключ существует».** Замерялся временным e2e-зондом
(`tests/e2e/tmp-session-probe.spec.ts`, удалён до коммита), который читал
`localStorage['tessera.session.v1']` каждые 500 мс:

```
ЗЗП t=0мс null
ЗЗП t=500мс {"version":1,"pageId":"448dc760-…","selected":["d08a7f4a-…"],"maxBlock":null,…}
…
ЗЗП макс t=0мс {…"maxBlock":null,…}
ЗЗП макс t=500мс {…"selected":["d08a7f4a-…"],"maxBlock":"d08a7f4a-…","focus":{"uuid":"d08a7f4a-…
```

То есть запись происходит без навигации, как и закреплено, но пачкой через ~300–500 мс после шага
(страница и выборка приходят одним снимком). Тест же ждал лишь непустоты ключа
(`expect.poll(…).not.toBeNull()`) и тут же читал снимок — при быстром клике он наблюдал предыдущий
снимок без выборки. Ожидание переписано как те же самые значения
(`tests/e2e/session-restore.spec.ts:131-145`: опрос по `version`/`pageId`/`selected`/`maxBlock`), а
четыре assert ниже сохранены дословно; ослабления ожидания нет — проверка стала строже (ждёт содержимое снимка,
а не факт существования ключа). Изолированный прогон до правки и после:
`pnpm test:e2e session-restore.spec.ts --reporter=line --workers=1` → `4 passed (24.8s)`.

### 3.1/3.2 Перенос носителя в существующих наборах и их регрессии

- `tests/e2e/journal.spec.ts`: единственная hash-навигация заменена адресом ленты (`page.goto('/journal')`
  + `.journal-feed` виден + `[data-block]` = 0) — сценарий «день, который не открывали, не кандидат»;
  счётчик фоновой транзакции пересчитан по `journalDate === undefined` (реальные страницы), инвариант
  «одна принятая фоновая транзакция» не изменился. Шесть сценариев пустого дня + четыре календарных +
  формат даты прошли: `16 passed (55.1s)` до геометрической правки и в составе финального прогона после.
- `tests/e2e/block-settle.spec.ts`, `autosave.spec.ts`, `zoom.spec.ts`, `rich-save-boundary.spec.ts`:
  без правок; зелёные в составе финального полного прогона (§3.4).
- `tests/e2e/session-restore.spec.ts`: открытие дня — `/journal/<дата>`, уход с дня — клик по ссылке
  `/pages/<uuid>` (inside-app, без перезагрузки); пин «пустой день удаляется при уходе» сохранён.

### 3.3 Desktop: пересборка шейла и полный набор

Первая пересборка после правок `apps/desktop/src/main.ts`: `pnpm build:desktop` →
`dist/desktop/web/index.html 0.34 kB`, `assets/index-YUf6Jxmr.css 9.41 kB`,
`assets/index-D72ge2R7.js 716.98 kB`; ассеты в `index.html` объявлены абсолютными путями.
`pnpm test:desktop --reporter=line --workers=1` → `7 failed, 17 passed (3.4m)`. Три прогона `route:`
из задачи 1.5 прошли; шесть провалов — класс «перезапуск окна» и один носитель навигатора.

Замер временным desktop-зондом (`tests/desktop/tmp-relaunch-probe.spec.ts`, удалён до коммита) — два
профиля, различающиеся только паузой перед закрытием:

```
до фикса:
ЗЗП без-паузы: перед закрытием=null
ЗЗП без-паузы: после={"href":"/index.html","feed":1,"document":0,"session":"null","blocks":[]}
ЗЗП пауза-1200: после={"href":"/pages/b761108c-…","feed":0,"document":1,"blocks":["Текст пауза-1200"]}
после фикса:
ЗЗП без-паузы: перед закрытием=null
ЗЗП без-паузы: после={"href":"/pages/98bac346-…","feed":0,"document":1,"blocks":["Текст без-паузы"]}
```

Причина: путь выхода Electron не доходит до `pagehide`-писателя сессии, поэтому при быстром закрытии
payload не появлялся вовсе; раньше это маскировалось резервной выборкой первой страницы, которую
убирает задача 2.6. Закреплённый контракт при этом существовал и до change —
`openspec/specs/desktop-cli-runtime/spec.md:166-172` («On launch the desktop shell SHALL restore the
previous session one-to-one … last opened page»). Исправление — production, а не тест:
в подтверждённом пути закрытия (`apps/web/src/main.tsx::onClose`, сразу после `flush()`) добавлен
синхронный `persistSessionImmediate()`; ветка `inspect` по-прежнему ничего не пишет, путь ошибки —
тем более. Восстановление адреса после перезапуска подтверждено тем же замером (правая колонка выше).
Носитель: в `tests/desktop/client.spec.ts::ownership: explicit existing graph` холодный старт на
`index.html` теперь экран списка, поэтому прикрепление хоста читается открытием существующей страницы
по её адресу (`getByRole('navigation').getByRole('link', …)`); assert по снапшоту хоста
(`snapshot.pages` равны сохранённому) не изменялся.

Итог после фикса и пересборки: `pnpm build:desktop` →
`dist/desktop/web/index.html 0.34 kB`, `assets/index-YUf6Jxmr.css 9.41 kB`,
`assets/index-cZnB8tMR.js 716.98 kB`; `pnpm test:desktop --reporter=line --workers=1` →
`24 passed (1.4m)`, включая `route: a journal day address receives the editor document and its
absolute assets`, `route: renderer trust at a route address keeps the close handshake and the
Markdown export` и `route: unknown, malformed and query-carrying addresses are refused while routes
get the document` (замер красной базы — §1.5, где все три падали, а отказ по query отсутствовал).
Постоянными регрессионными фикстурами этого фикса остаются прогоны
`client.spec.ts:33 › SQLite runtime: independent editor saves and restarts` и
`close-autosave.spec.ts:83/:112`: все три закрывают окно сразу после подтверждения сохранения, без
паузы, то есть падают при любой потере сессии на выходе.

### 3.4 unit/property и статические проверки поверх итогового дерева

Хост тот же, что и в красной базе: `node --version` = `v24.21.0`, `pnpm --version` = `10.33.0`
(переснято командой на этом этапе).

- `pnpm test` → `Test Files  1 failed | 102 passed (103)`, `Tests  1 failed | 390 passed (391)`,
  `Duration 186.89s`. Единственный провал —
  `FAIL tests/parity/parser-references.test.ts > executes the same parser fixture against the pinned
  upstream provider — AssertionError: promise rejected "Error: UPSTREAM_PARSER_ORACLE_MISSING"`.
- `pnpm test:parity --reporter=dot` → `Test Files  1 failed | 16 passed (17)`,
  `Tests  1 failed | 35 passed (36)` — тот же провал, и только он.
- `pnpm test:bdd` → `142 scenarios (142 passed)`, `613 steps (613 passed)`, `3m 34.663s` — весь
  BDD-набор, а не только `@journal-navigation`.
- `pnpm typecheck` (`tsc -p tsconfig.json --noEmit`) → exit 0 без вывода.
- `pnpm check:boundaries` → `Architecture boundaries: OK`.
- `pnpm check:specs` → `Specs: OK (21 capabilities)`.

Провал паритетного/parser-набора — не наблюдение маршрутизации, а стоячий блокер окружения: тест
требует `.reference/logseq/deps/graph-parser/script/tessera_parser_oracle.cljs`
(`tests/parity/parser-references.test.ts:16`), которого на этом хосте нет по задокументированному
операторскому исключению (`docs/VERIFICATION-LEDGER.md`, строка `restore-upstream-parity-oracles`:
Maven `deps/graph-parser` игнорирует truststore → PKIX под корпоративным MITM-корнем, поэтому оракул
не был написан), и оно несётся отдельным черновиком `openspec/changes/restore-parser-oracle`.
Совпадение с красной базой проверено составом дерева: `git status --porcelain` не содержит ни одного
пути под `packages/parser`, `packages/references` или `tests/parity`, то есть change не мог ни
вызвать этот провал, ни снять его. Ослабления ожидания нет: тест не помечен skipped и его assert не
редактировался; следствие честно перенесено в `pnpm verify` (§5.2) и в реестр.

### 3.5 Финальные прогоны поверх итогового дерева (после правки close-пути в §3.3)

Правка `persistSessionImmediate()` в `apps/desktop/src/main.ts` и перевод wait'а в
`tests/e2e/session-restore.spec.ts` были последними правками дерева, поэтому все наборы ниже сняты
уже поверх них, а не унаследованы из §3.1–§3.4.

- `pnpm test:e2e --reporter=line --workers=1` (весь web-набор, 57 прогонов) →
  `1 skipped`, `56 passed (5.2m)`, exit code 0. Для сравнения: тот же набор в первом прогоне после
  §2 давал `2 failed, 1 skipped, 54 passed (4.1m)` (§3.0) — оба провала закрыты, состав прогона не
  менялся. Единственный пропущенный предсуществующий и не связан с change: `test.fixme`
  `tests/e2e/editor.spec.ts › @phase-07 backlink panel is derived from the worker semantic projection`
  (отложен backlink-контракт Phase 07); он пропускался и в красной базе.
- Изолированный набор под Verify-строки задач 3.1/3.2 —
  `pnpm test:e2e autosave.spec.ts session-restore.spec.ts zoom.spec.ts rich-save-boundary.spec.ts
  editor.spec.ts --reporter=line --workers=1` → `1 skipped`, `22 passed (2.0m)`, exit code 0.
  Регистрируется как есть: Playwright фильтрует файлы по подстроке, поэтому `editor.spec.ts` затянул
  и `working-editor.spec.ts` (всего 23 протестированных прогона вместо задуманных 17: autosave 2,
  editor 4, rich-save-boundary 4, session-restore 4, zoom 2, working-editor 6 + 1 skip). Лишние
  прогоны — только дополнительная проверка, ничего не снято и не ослаблено.
- `pnpm test` → `Test Files  1 failed | 102 passed (103)`, `Tests  1 failed | 390 passed (391)`,
  `Duration 181.98s`; состав провала идентичен §3.4 (`UPSTREAM_PARSER_ORACLE_MISSING`).
- `pnpm test:parity --reporter=dot` → `Test Files  1 failed | 16 passed (17)`,
  `Tests  1 failed | 35 passed (36)`, `Duration 9.04s`.
- `pnpm typecheck` → exit 0; `pnpm check:boundaries` → `Architecture boundaries: OK`;
  `pnpm check:specs` → `Specs: OK (21 capabilities)` — все три пересняты именно на итоговом дереве.
- `pnpm test:e2e journal.spec.ts --reporter=line --workers=1` → `16 passed (1.6m)`, exit 0
  (первый изолированный прогон того же файла, §2.7, давал `16 passed (55.1s)`).

#### Уточнение к букве шага 3.1 (регистрируется, не ослабляется)

Verify-строка задачи 3.1 ссылается на `pnpm test:e2e block-settle.spec.ts`, которого в репозитории
нет: settle-механика была вынесена из e2e в runtime-управляемый BDD-файл
`tests/bdd/features/block-settle.feature` (архивированный носитель
`archive/2026-10-09-add-active-day-marking-and-empty-cleanup`, задачи 1.1–1.2) вместе с шагами
`tests/bdd/steps/block-settle.steps.ts`. Опечатка в собственной задаче этого change, а не отсутствие
покрытия; Verify-строка не переписывается. Фактический носитель снят отдельно:
`pnpm test:bdd --tags @block-settle` → `4 scenarios (4 passed)`, `31 steps (31 passed)`.

Оприходованные сценарии из смежной области сопоставлены исполнителям по букве main-спеки
(`openspec/specs/tasks-journals/spec.md`); все они прошли и в изолированном наборе, и в финальном
полном прогоне (BDD — в составе `142 scenarios (142 passed)` из §3.4):

- Requirement `A journal day without blocks is removed when the user leaves it` (:138) — шесть
  сценариев: `Emptied day disappears on leave` (:149) → e2e `journal.spec.ts:381`, `:397`, `:412`;
  `Day with content survives leaving` (:156) → BDD `journal.feature:47 A journal day that still has
  blocks survives a removal`; `Ordinary empty pages are never removed by this path` (:161) → e2e
  `journal.spec.ts:445` и BDD `journal.feature:56`; `A day that was never opened is not a removal
  candidate` (:168) → e2e `journal.spec.ts:468`; `Reopening a removed day creates a fresh page`
  (:176) → e2e `journal.spec.ts:428` и BDD `journal.feature:64`; `One undo restores the removed day`
  (:182) → BDD `journal.feature:38` (шаг `tests/bdd/steps/journal.steps.ts:151`).
- Requirement `The journal calendar marks the open journal day` (:103) — четыре сценария
  (:113, :119, :125, :131): e2e `journal.spec.ts:271` (открытый день + отметка сегодня), `:299`
  (месяц открытого дня), `:319` и `:348` (отход от дня и возврат Today), `:359` (разметка не трогает
  граф).
- Requirement `Journal date display format is a persisted preference` (:81) — три сценария
  (:87, :93, :98): e2e `journal.spec.ts:95` (мгновенная перезагрузка вида + персистентность + «не
  трогает граф» одним прогоном) и BDD-пара `journal.feature:4`, `:13` по каноническому заголовку.

Ни одно ожидание перечисленных сценариев этим change не правилось: их диффы нет ни в одном коммите
носителя (проверяется `git diff --name-only` по `tests/e2e/journal.spec.ts` — там изменены только
шаги перехода и счётчик реальных страниц, см. §2.7).

## §4 Отклонения и само-находки процесса (регистрируются, не обходятся)

### 4.1 Нарушение SHA-заморозки `design.md` — найдено машинным гейтом, откатано побайтово

После букинга PRE планирующий набор заморожен картой `evidence/pre-implementation-gate.json`
(`design.md` = `34d6734a36f7dafc915e254b22a3ac027798a5efaad09b845bef5231ba2e52fd`), и разрешённые
пост-букинг-правки перечислены в `fingerprintProvenance`: флип `PHASE_STATUS` и тик задачи 0.3, после
которых обновляются **только** SHA-записи `CURRENT_PHASE.md` и `tasks.md`. В этой сессии в `design.md`
(D8) был дописан абзац наблюдения зелёной фазы — 17 строк, попавших в коммит `9e6af1c`. Это нарушение
заморозки, а не «мелкая правка документации».

Нарушение нашлось не глазами, а гейтом: `node scripts/phase-quality-gate.mjs --post` до букинга
POST-отчёта выдал ровно четыре находки, три из которых — `stale fingerprint` для `design.md`,
`tasks.md` и `docs/phase-control/CURRENT_PHASE.md`, четвёртая — `missing post review report`.
Ремонт выполнен по букве стоячего правила, а не ослаблением карты: абзац из `design.md` удалён, файл
вернулся к забукрованному отпечатку (пересчёт `node -e crypto createHash sha256` по байтам рабочего
дерева → `34d6734a36f7dafc915e254b22a3ac027798a5efaad09b845bef5231ba2e52fd`, `git diff 309d807 -- design.md`
пуст), содержание перенесено сюда (§4.2). SHA-записи `tasks.md` и `CURRENT_PHASE.md` будут обновлены
машинно, выводом команды; остальные 15 записей карты не тронуты. Никаких других правок замороженного
набора (proposal, `.openspec.yaml`, три дельты) нет: `git diff --name-only 309d807 HEAD` по дереву
change даёт `design.md` (откатан), `tasks.md` (разрешено) и `evidence/implementation-run-2026-10-10.md`
(доказательства).

### 4.2 Содержание, которое не может жить в замороженном design D8

Замер при переносе носителя показал, что выход Electron не доходит до `pagehide`-писателя: закрытие окна
сразу после подтверждения сохранения оставляло `tessera.session.v1` отсутствующим, поэтому восстанавливать
`pageId` было не из чего (§3.3). До change это выглядело работающим лишь потому, что отсутствующая
страница разрешалась в первую страницу снапшота — тем самым резервом, который задача 2.6 убирает.
Закреплённое требование `openspec/specs/desktop-cli-runtime/spec.md` («On launch … SHALL restore … last
opened page») от этого не изменилось, поэтому в подтверждённом пути закрытия
(`apps/web/src/main.tsx:457`, сразу после `await flush()`) добавлен синхронный
`persistSessionImmediate()`: это запись состояния представления, ноль графовых транзакций (операторский
Non-Goal «на закрытии ничего не удаляется» не затронут), ветка `inspect` и путь ошибки не пишут ничего.
Дельта спеки ради этого не вводится — требование уже живёт в main-спеке, change лишь перестаёт его
обходить; счётчики дельт (`+7 требований / +36 сценариев`, пересняты: 19 + 11 + 6) не изменились. Это не
заявка и на отложенное операторское ожидание «полное восстановление состояния после
закрытия/перезагрузки»: закрывается ровно тот разрыв, который обнажил перенос носителя. Отклонённая
альтернатива — перевести шесть desktop-прогонов на явную навигацию после рестарта и оставить разрыв
открытым — означала бы выпуск заведомо неисполняемого закреплённого требования.

### 4.3 Прочие зарегистрированные отклонения

- Контрольная запись получила не только флип статуса: над `PHASE_STATUS: VERIFICATION` добавлен
  блок «Verification flip (2026-10-10)» с измеренными счётчиками и хешами. Поля контроля
  (`ACTIVE_CHANGE`, `ACTIVE_PHASE`, `BASE_COMMIT`, модели, оба scope-списка, `NEXT_PHASE_ALLOWED: false`,
  `ARCHIVE_ALLOWED: false`) не изменялись — это проверяется построчно при POST-ревью.
- Замер задачи 3.1 цитировался как `55.1s` из прогонов до последней правки; поверх итогового дерева
  файл переснят (`16 passed (1.6m)`, §3.5) — оба значения оставлены в записи, подмена невозможна.
- Изолированный набор 3.1/3.2 затянул `working-editor.spec.ts` из-за подстрочной фильтрации
  Playwright (23 прогона вместо 17) — избыточная проверка, ничего не снято (§3.5).
- Ошибка Verify-имени в собственной задаче 3.1 (`block-settle.spec.ts`) не переписывается; фактический
  носитель снят отдельно (§3.5 «Уточнение к букве шага»).
- Красная база §1.3/§1.4 снималась с `--retries=0` там, где это меняло состав прогона; финальные прогоны
  шли с настройками конфига по умолчанию (`retry=1` для e2e), флешащих повторных провалов не было —
  count-строки в §3.5 относятся к первому успешному прохождению каждого прогона.

## §5 POST-ревью и букинг POST-гейта

- Основание ревью: HEAD `e31607418c0bc541f0a923f6e077e016d70b6ae8`, чистое дерево. Ревью — свежий строго
  read-only контекст (делегированный read-only субагент без истории реализующей сессии), честная
  самоаттестация класса — максимум Qwen-class tier 2 при требуемом REVIEW_MODEL
  `Qwen3.8-Flash-Next-262k` (гейт сравнивает тиры через `>=`).
- Вердикт ревьюера: **POST PASS**, `mustFix` пуст, восемь косметических находок перенесены в
  `post-implementation-gate.json → nonCriticalFindings[]`. Ревьюер независимо переснял 24 отпечатка и все
  перечитанные production-диффы; полные наборы не перезапускал (бюджет 15 минут) и пометил это в
  `verification[]` — реализующая сессия приняла их count-строки как забуканные в §3.4/§3.5.
- Ключевая находка ревьюера — не продуктовая, а процессная: подтверждён полный побайтовый откат
  замороженного `design.md` (`34d6734a36f7dafc915e254b22a3ac027798a5efaad09b845bef5231ba2e52fd`) и
  признано достаточным, что нарушение заморозки (§4.1) осталось в истории коммита `9e6af1c` как
  зарегистрированный факт, а не переписывается.
- Refresh карты PRE выполнен машинно (скрипт подставляет пересчитанные значения): `tasks.md`
  `e1fd436f… → fcd3cca4…`, `CURRENT_PHASE.md` `c7c36f19… → 84f1050f…`; после refresh все 13 записей карты
  дают `MATCH` при пересчёте по байтам worktree, `git diff` файла = ровно 2 изменённые строки.
- Лестница прогонов гейта (дословно): до букинга POST-отчёта — `GATE_STATUS: FAIL` с тремя находками
  (`stale fingerprint …/tasks.md`, `stale fingerprint docs/phase-control/CURRENT_PHASE.md`,
  `missing post review report`); сразу после букинга — `GATE_STATUS: FAIL` с
  `.tmp-book-post.mjs: changed outside approved implementation/process scope` и
  `.tmp-fix-concat.mjs: changed outside approved implementation/process scope` (два временных скрипта
  пересчёта отпечатков лежали вне scope как untracked; удалены, scope не расширялся); финальный прогон на
  чистом дереве — `pnpm phase:post` → `GATE_STATUS: PASS`, exit 0, и `pnpm check:phase-gate` →
  `GATE_STATUS: PASS` с прежним `MODEL_RECOMMENDATION`. Ожидания гейта ни разу не правились.
- Букированный отчёт: `evidence/post-implementation-gate.json` (24 отпечатка, снятые машиной; из 24
  значении 23 побайтово совпали со снятыми ревьюером, разошёлся только `pre-implementation-gate.json` —
  он обновлялся уже после ревью по standing-правилу и забукрован новым значением `c22252f5…`).
  `ARCHIVE_ALLOWED` в control-записи остаётся `false` до задачи 5.3.

