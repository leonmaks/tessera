import {readFileSync,writeFileSync} from 'node:fs';
const mainPath='apps/web/src/main.tsx';let main=readFileSync(mainPath,'utf8');
main=main.replace('isCanonicalRichTableDocument, richTableAtSelection,','EditorMenuGroup, EditorMenuIcon, isCanonicalRichTableDocument, richTableAtSelection,');
const start=main.indexOf('  const editorMenu = menuOpen ?'),end=main.indexOf('  // Stable editor key',start),old=main.slice(start,end);
const lines=old.split('\n'),find=text=>{const line=lines.find(l=>l.includes(text));if(!line)throw Error('Missing '+text);return line;};
const quick=(name,icon)=>find(`aria-label="${name}"`).replace('tabIndex={-1} ','').replace(/>\s*<(b|i)>.*?<\/(b|i)><\/button>/,`><EditorMenuIcon name="${icon}"/></button>`).replace(' title=',` aria-pressed={liveEditor?.isActive('${icon}')??false} title=`);
const section=[find('aria-label="Вставить секцию"'),find('aria-label="Убрать секцию"')].join('\n');
const expand=find("{!basicView && <button").replace('tabIndex={-1} ','').replace('<DirectionalArrowIcon direction={max ? \'down\' : \'up\'} />','<EditorMenuIcon name={max ? \'collapse\' : \'expand\'} />');
const result=[lines[0].replace('rich-toolbar--typography','rich-toolbar--typography rich-toolbar--compact'),quick('Жирный','bold'),quick('Курсив','italic'),
'      <span className="editor-menu-divider" aria-hidden="true"/>',
'      <EditorMenuGroup label="Текст" icon="text" hint="Текст: стиль строки, шрифт, размер и списки">',
find('<select data-rich-menu-focus aria-label="Стиль строки"'),find('<label className="rich-font-field">Шрифт'),find('<label className="rich-font-field">Размер'),find('{sizeError&&'),
find('aria-label="Список"').replace('tabIndex={-1} ',''),find('aria-label="Очистить формат"').replace('tabIndex={-1} ',''),
'      </EditorMenuGroup>',
find('<RichTableControls ').replace(' />',`>${section}</RichTableControls>`),
'      <span className="editor-menu-spacer"/>',expand,'    </div> : null;\n'].join('\n');
main=main.slice(0,start)+result+main.slice(end);
main=main.replace("requestAnimationFrame(()=>menuRef.current?.querySelector<HTMLElement>('.rich-table-controls [data-rich-menu-focus]:not(:disabled)')?.focus());",`requestAnimationFrame(()=>{const trigger=menuRef.current?.querySelector<HTMLButtonElement>('.rich-table-controls > [data-editor-menu-group="Таблица"] > button');trigger?.focus();if(trigger?.getAttribute('aria-expanded')!=='true')trigger?.click();});`);
writeFileSync(mainPath,main);

const path='packages/editor-ui/src/rich-table-controls.tsx';let source=readFileSync(path,'utf8');
source=source.replace("import {useEffect", "import {EditorMenuGroup} from './editor-menu-popover.js';\nimport {useEffect");
source=source.replace('readonly editor:Editor|undefined|null;','readonly children?:ReactNode;readonly editor:Editor|undefined|null;');
source=source.replace('RichTableControls({editor,beforeAction,onBoundary,onMutation}:Props)','RichTableControls({editor,beforeAction,onBoundary,onMutation,children}:Props)');
const i=source.indexOf(' return <span className="rich-table-controls"'),tail=source.slice(i),tableLines=tail.split('\n');
const take=text=>{const line=tableLines.find(l=>l.includes(text));if(!line)throw Error('Missing '+text);return line;};
const mapLine=take('{actions.map(').replace('{actions.map(', 'actions.filter(([action])=>names.includes(action)).map(').replace(/}\s*$/,'');
const helper=` const actionButtons=(names:readonly RichTableAction[])=>${mapLine.trim()};\n`;
const group=(label,icon,items)=>`   <EditorMenuGroup label="${label}" icon="${icon}" compact={false}>\n${items.join('\n')}\n   </EditorMenuGroup>`;
const table=[group('Строки','rows',["    {actionButtons(['addRowBefore','addRowAfter','moveRowUp','moveRowDown','deleteRow'])}"]),group('Столбцы','columns',["    {actionButtons(['addColumnBefore','addColumnAfter','moveColumnLeft','moveColumnRight','deleteColumn'])}",take('<label>Ширина'),take('<span role="separator"')]),group('Ячейки','cells',['Маркированный список','Нумерованный список','Увеличить отступ списка','Уменьшить отступ списка','Новый абзац в ячейке','Выделить ячейку','Очистить ячейки','После таблицы'].map(name=>take(`aria-label="${name}"`))),group('Копирование','copy',[take('aria-label="Копировать таблицу"'),take('aria-label="Копировать таблицу в Markdown"')]),group('Заголовки','headers',[take('aria-label="Заголовки сверху"'),take('aria-label="Заголовки слева"')]),"   <hr/>{actionButtons(['deleteTable'])}"].join('\n');
source=source.slice(0,i)+helper+[take(' return <span'),
'  <EditorMenuGroup label="Вставка" icon="insert" hint="Вставка: таблица, текст из буфера и секция">',
take('<label>Строки'),take('<label>Столбцы'),take('aria-label="Шапка новой таблицы"'),take('aria-label="Вставить таблицу"'),take('aria-label="Вставить таблицу из буфера"'),'<hr/>{children}',
'  </EditorMenuGroup>',
'  {context&&<EditorMenuGroup label="Таблица" icon="table" hint="Таблица: строки, столбцы, ячейки и копирование">',table,'  </EditorMenuGroup>}',
'  {error&&<span className="editor-menu-notice" role="alert">{error}</span>}',' </span>;','}\n'].join('\n');
writeFileSync(path,source);
