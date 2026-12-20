import {expect,it} from 'vitest';import {renderToStaticMarkup} from 'react-dom/server';
import {BasicBlockView} from '../../apps/web/src/basic-block-view.js';
import {DEFAULT_BASIC_BLOCK_STATE} from '../../apps/web/src/basic-block-presentation.js';
import {projectBlockContent} from '../../apps/web/src/block-content-folding.js';
import {plainTextToDocument} from '@tessera-ts/domain';
it('BA01 journal renders supplied action without dates without adding selection gutter',()=>{
 const html=renderToStaticMarkup(<BasicBlockView uuid="test" projection={projectBlockContent(plainTextToDocument('Текст'),'Текст')} state={DEFAULT_BASIC_BLOCK_STATE} full="Текст" actionFooter={<button aria-label="Действия блока">⋯</button>}  onChange={()=>{}} onMouseDown={()=>{}} onActivate={()=>{}}/>);
 expect(html).toContain('aria-label="Действия блока"');expect(html).not.toContain('Создан:');expect(html).not.toContain('Выбрать блок');
});
