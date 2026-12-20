import React, {type ReactNode} from 'react';

// Independent, code-native stroke glyphs matching the shell's SVG vocabulary.
const paths:Readonly<Record<string,ReactNode>>={
 bold:<><path d="M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z"/></>,
 italic:<path d="M10 4h9M5 20h9M15 4 9 20"/>,
 text:<><path d="M4 5h16M12 5v15M8 20h8"/></>,
 insert:<><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 8v8M8 12h8"/></>,
 table:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/></>,
 rows:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18"/></>,
 columns:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></>,
 cells:<><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/></>,
 copy:<><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V3H3v13h5"/></>,
 headers:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 9v11"/><path d="M6 6.5h12"/></>,
 list:<><path d="M8 6h12M8 12h12M8 18h12M3 6h.01M3 12h.01M3 18h.01"/></>,
 clear:<><path d="m4 14 9-10 8 7-9 10H9zM9 9l8 7M13 21h8"/></>,
 section:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M7 7h.01M7 14h10M7 17h7"/></>,
 remove:<><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/></>,
 expand:<path d="M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5M3 3l6 6M21 3l-6 6M3 21l6-6M21 21l-6-6"/>,
 collapse:<path d="M3 9h6V3M21 9h-6V3M3 15h6v6M21 15h-6v6M3 3l6 6M21 3l-6 6M3 21l6-6M21 21l-6-6"/>,
 move:<path d="M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4"/>,
 indent:<path d="M11 5h10M11 12h10M11 19h10M3 8l4 4-4 4"/>,
 paragraph:<path d="M13 21V3H9a5 5 0 0 0 0 10h4M18 3v18M9 3h12"/>,
 exit:<path d="M4 4h10v7M4 4v16h16v-5M10 12h11m-4-4 4 4-4 4"/>,
};
export function menuActionIcon(label:string):string{
 if(/Удалить|Убрать/.test(label))return'remove';if(/Переместить/.test(label))return'move';if(/Копировать/.test(label))return'copy';if(/отступ/.test(label))return'indent';if(/список|Список/.test(label))return'list';if(/абзац/.test(label))return'paragraph';if(/После/.test(label))return'exit';if(/Заголовки/.test(label))return'headers';if(/Строка/.test(label))return'rows';if(/Столбец/.test(label))return'columns';if(/ячейк/.test(label))return'cells';if(/секцию/.test(label))return'section';if(/формат/.test(label))return'clear';return'insert';
}
export function EditorMenuIcon({name}:{readonly name:string}):ReactNode{
 return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]??paths.insert}</svg>;
}
