import {BLOCK_ACTIONS,PAGE_REDO_SHORTCUT} from './block-actions.js';

export type ShortcutScope='global'|'block'|'editing'|'list'|'table'|'code'|'resize'|'menu'|'time';
export interface ShortcutContext {readonly screen:string;readonly blocks:boolean;readonly editing:boolean;readonly detail?:ShortcutScope;}
export interface ShortcutEntry {readonly id:string;readonly label:string;readonly chord:string;readonly category:string;readonly when:string;readonly scope:ShortcutScope;}
const row=(id:string,label:string,chord:string,category:string,when:string,scope:ShortcutScope):ShortcutEntry=>Object.freeze({id,label,chord,category,when,scope});
const global=(id:string,label:string,chord:string,when='Все экраны; фокус в приложении')=>row(id,label,chord,'Приложение',when,'global');
const edit=(id:string,label:string,chord:string,when='Редактирование текста блока')=>row(id,label,chord,'Редактор',when,'editing');
const local=(id:string,label:string,chord:string,scope:ShortcutScope,when:string)=>row(id,label,chord,'Контекстные элементы',when,scope);
/** Reference only: actual command handlers retain authority over key dispatch. */
export const SHORTCUTS:readonly ShortcutEntry[]=Object.freeze([
 global('app.save','Сохранить изменения','Ctrl+S','Все экраны; также Ctrl+Shift+S; в macOS — Cmd+S'),
 global('app.zoomIn','Увеличить масштаб','Ctrl++','Все экраны; Ctrl+=, в macOS — Cmd+='),
 global('app.zoomOut','Уменьшить масштаб','Ctrl+-','Все экраны; в macOS — Cmd+-'),
 global('app.zoomReset','Масштаб 100%','Ctrl+0','Все экраны; в macOS — Cmd+0'),
 global('app.escape','Закрыть открытое меню или навигатор','Escape','Открыто меню «Ещё» или мобильный навигатор'),
 global('native.tab','Следующий элемент интерфейса','Tab','Нативная навигация; вне специального списка / таблицы'),
 global('native.shiftTab','Предыдущий элемент интерфейса','Shift+Tab','Нативная навигация; вне специального списка / таблицы'),
 global('native.activate','Активировать кнопку или ссылку','Enter / Space','Фокус на кнопке; Enter также активирует ссылку'),
 global('desktop.close','Закрыть окно приложения','Alt+F4','Desktop Windows; обычное закрытие с сохранением'),
 global('desktop.fullscreen','Полноэкранный режим','F11','Desktop Windows; меню «Вид»'),
 global('desktop.devtools','Инструменты разработчика','Ctrl+Shift+I','Только Desktop Windows, если разрешён пункт разработчика'),
 ...BLOCK_ACTIONS.map(action=>row(`block.${action.id}`,action.label,action.shortcut,'Блоки',action.id==='undo'?'Блок / страница: история графа; сразу после вставки — отмена вставки в редакторе':'Фокус в блоке страницы, журнала или поля события; вне форм и меню','block')),
 row('page.redo','Повторить действие на странице',PAGE_REDO_SHORTCUT,'Блоки','Страница с доступной командой «Повторить»; фокус вне редактора, полей и меню','block'),
 ...([
  ['nextSibling','Следующий блок без вложений','Ctrl+PgDown'],
  ['previousSibling','Предыдущий блок без вложений','Ctrl+PgUp'],
  ['nextBlock','Следующий блок с вложениями','Ctrl+Shift+PgDown'],
  ['previousBlock','Предыдущий блок с вложениями','Ctrl+Shift+PgUp'],
  ['menu','Открыть меню текущего блока','Shift+F10']
 ] as const).map(([id,label,chord])=>row(`block.${id}`,label,chord,'Блоки','Фокус в блоке; переходы с вложениями раскрывают свёрнутые ветки','block')),
 row('block.disclosure','Раскрыть / свернуть текст выделенного блока','Ctrl+Shift+Space','Блоки','Один выделенный блок; вне редактирования','block'),
 edit('edit.enter','Новая строка внутри блока','Enter','Редактирование, включая внутренние списки и код; новый граф-блок не создаётся'),
 edit('edit.softBreak','Мягкий перенос строки','Shift+Enter'),
 edit('edit.commit','Завершить редактирование','Ctrl+Enter','Редактирование; в macOS — Cmd+Enter'),
 edit('edit.menu','Показать / скрыть панель форматирования','Ctrl+Shift+P'),
 edit('edit.escape','Закрыть панель форматирования / закончить пустой блок','Escape','Сначала закрывает панель; без неё завершает пустой блок по обычным правилам; непустой текст не удаляет'),
 edit('edit.home','Начало / конец видимой строки','Home / End','Редактирование; Shift выделяет до границы строки'),
 edit('edit.documentHome','Начало / конец текста блока','Ctrl+Home / Ctrl+End'),
 edit('native.selection','Выделить весь текст','Ctrl+A','Нативное выделение / редактор; в macOS — Cmd+A'),
 edit('native.copy','Копировать выделение','Ctrl+C','Нативный буфер обмена; в macOS — Cmd+C'),
 edit('native.cut','Вырезать выделение','Ctrl+X','Редактируемый текст; в macOS — Cmd+X'),
 edit('native.paste','Вставить с форматированием','Ctrl+V','Редактор: HTML или Markdown, таблицы и ссылки; в macOS — Cmd+V'),
 edit('native.pastePlain','Вставить буквальный текст','Ctrl+Shift+V'),
 edit('native.caret','Переместить каретку / выделить текст','← / → / ↑ / ↓','Нативная навигация; Shift — выделение; Ctrl+←/→ — по словам'),
 edit('native.delete','Удалить символ / выделение','Backspace / Delete','Текст, а не удаление граф-блока; Ctrl — по словам; контекстные правила списков/таблиц ниже'),
 edit('format.bold','Полужирный','Ctrl+B'),
 edit('format.italic','Курсив','Ctrl+I'),
 edit('format.strike','Зачёркнутый','Ctrl+Shift+S','Редактор; также запускает сохранение из существующего обработчика приложения'),
 edit('format.code','Встроенный код','Ctrl+E'),
 edit('format.quote','Цитата','Ctrl+Shift+B'),
 edit('format.bulletList','Маркированный список внутри текста','Ctrl+Shift+8'),
 edit('format.orderedList','Нумерованный список внутри текста','Ctrl+Shift+7'),
 edit('format.codeBlock','Блок кода внутри текста','Ctrl+Alt+C'),
 edit('format.paragraph','Обычный абзац','Ctrl+Alt+0','Редактор; также сбрасывает масштаб через существующий обработчик Ctrl+0'),
 ...[1,2,3,4,5,6].map(level=>edit(`format.heading${level}`,`Заголовок ${level}`,`Ctrl+Alt+${level}`)),
 edit('edit.redo','Повторить изменение текста','Ctrl+Y / Ctrl+Shift+Z','Фокус в редакторе текста блока; Mod-Shift-я — вариант Tiptap'),
 edit('edit.link','Открыть ссылку при редактировании','Ctrl+Click','На ссылке в редакторе; при чтении — обычный клик'),
 local('list.indent','Увеличить отступ пункта списка','Tab','list','Внутренний список вне таблицы; в таблице используйте кнопку «Увеличить отступ списка»'),
 local('list.outdent','Уменьшить отступ пункта списка','Shift+Tab','list','Курсор в пункте внутреннего списка'),
 local('list.delete','Удалить / объединить содержимое списка','Backspace / Delete / Ctrl+Backspace / Ctrl+Delete','list','Граница пункта внутреннего списка; правила редактора'),
 local('table.next','Следующая ячейка таблицы','Tab','table','Курсор в ячейке: переход по видимым ячейкам; при скрытых данных в конце — выход без новой строки; в полной таблице добавляется строка'),
 local('table.previous','Предыдущая ячейка таблицы','Shift+Tab','table','Переход по видимым ячейкам, также в списке; из первой ячейки среди видимых — абзац перед таблицей'),
 local('table.enter','Перенос строки / следующий пункт списка','Enter / Shift+Enter','table','Enter создаёт перенос; в списке — пункт, пустой пункт завершает список. Shift+Enter — перенос'),
 local('table.range','Расширить диапазон ячеек','Shift+← / → / ↑ / ↓','table','После команды «Выделить ячейку»; невидимые ячейки пропускаются, диапазон через скрытые данные нельзя копировать, очищать или заменять'),
 local('table.filterEscape','Закрыть вид таблицы','Escape','table','Сначала внутренний popup, затем панель; неприменённый черновик сохраняется при повторном открытии. Явная кнопка «Отменить ввод фильтров» возвращает применённые условия'),
 local('table.escape','Снять диапазон ячеек','Escape','table','Сначала локальный popup, затем диапазон, затем меню; сохранённая пустая таблица остаётся'),
 local('table.width','Изменить ширину столбца','← / →','table','Фокус на ручке ширины: шаг 10 px; точное значение — поле «Ширина столбца»'),
 local('table.toolbar','Перейти к управлению таблицей','Alt+F10','table','Курсор в таблице; Tab проходит по контролам, «После таблицы» возвращает каретку. Ctrl+Shift+P открывает панель с действием «Вид текущей таблицы»; кнопка ⋯ также доступна у самой таблицы'),
 local('table.delete','Удалить таблицу целиком','Backspace / Delete / Ctrl+Backspace / Ctrl+Delete','table','Выделены все ячейки таблицы'),
 local('code.tab','Отступ в коде / убрать отступ','Tab / Shift+Tab','code','Курсор внутри блока кода'),
 local('code.exit','Выйти из кода на границе','↑ / ↓ / Backspace','code','Курсор на первой/последней строке или в начале пустого кода; Enter остаётся новой строкой'),
 local('resize.toggle','Автоматическая / фиксированная высота','Enter / Space','resize','Фокус на нижней границе блока'),
 local('resize.step','Изменить высоту на строку','↑ / ↓','resize','Фокус на нижней границе блока'),
 local('resize.largeStep','Изменить высоту на три строки','Shift+↑ / Shift+↓','resize','Фокус на нижней границе блока'),
 local('resize.auto','Автоматическая высота','Home','resize','Фокус на нижней границе блока'),
 local('resize.full','Показать весь текст','End','resize','Фокус на нижней границе блока'),
 local('menu.navigate','Предыдущая / следующая команда меню','↑ / ↓ / Home / End','menu','Открыто меню блока; Home/End — первая/последняя команда'),
 local('menu.close','Закрыть меню блока','Escape / Tab','menu','Escape возвращает фокус; Tab закрывает меню для дальнейшего перехода'),
 local('time.navigate','Перейти по часам / минутам','↑ / ↓ / Home / End','time','Фокус в списке часов или минут'),
 local('time.choose','Выбрать часы / минуты','Enter / Space','time','Фокус на варианте в списке времени'),
 local('time.escape','Закрыть список / завершить форму атрибутов','Escape','time','Сначала закрывается список времени; Escape в форме применяет существующие правила проверки/сохранения'),
 global('title.edit','Подтвердить / отменить название страницы','Enter / Escape','Фокус в поле названия страницы'),
 global('help.escape','Закрыть справочник сочетаний','Escape','Открыто окно «Сочетания клавиш»; возврат к прежнему фокусу')
]);
const normalize=(value:string)=>value.normalize('NFKC').toLocaleLowerCase('ru').replace(/page(?:down|dwn|dn)/g,'pgdown').replace(/pageup/g,'pgup').replace(/[\s+]/g,'');
export function filterShortcuts(context:ShortcutContext,query:string,all:boolean):readonly ShortcutEntry[]{
 const needle=normalize(query.trim());
 return SHORTCUTS.filter(entry=>(all||entry.scope==='global'||entry.scope==='block'&&context.blocks||entry.scope==='editing'&&context.editing||entry.scope===context.detail)&&(!needle||normalize(`${entry.label} ${entry.chord} ${entry.when} ${entry.category}`).includes(needle)));
}
export interface HelpRect {readonly left:number;readonly top:number;readonly width:number;readonly height:number;}
export function helpBounds(viewport:{width:number;height:number;zoom:number},position?:{left:number;top:number}):HelpRect{
 const zoom=Number.isFinite(viewport.zoom)&&viewport.zoom>0?viewport.zoom:1;
 const w=Math.max(1,viewport.width/zoom),h=Math.max(1,viewport.height/zoom),margin=Math.min(12,w/4,h/4),width=Math.min(940,w-2*margin),height=Math.min(640,h-2*margin);
 return {width,height,left:Math.max(margin,Math.min(w-width-margin,position?.left??(w-width)/2)),top:Math.max(margin,Math.min(h-height-margin,position?.top??Math.min(72,(h-height)/2)))};
}
