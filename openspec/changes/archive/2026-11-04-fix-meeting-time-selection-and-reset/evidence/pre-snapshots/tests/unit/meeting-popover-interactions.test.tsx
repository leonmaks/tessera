import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {BasicBlockMetadata} from '../../apps/web/src/basic-block-metadata.js';
import {MeetingTimePicker} from '../../apps/web/src/meeting-time-picker.js';
it('MP02 exposes non-saving Close and an accessible duration without a visible caption',()=>{
 const html=renderToStaticMarkup(<BasicBlockMetadata value={{kind:'meeting'}} onChange={async()=>{}}/>);
 expect(html).toContain('>Закрыть</button>');expect(html).toContain('aria-label="Длительность"');expect(html.replace(/<[^>]*>/g,'')).not.toContain('Длительность');
});
it('MP04 empty hours have a visible navigation cursor09 without selecting a time',()=>{
 const html=renderToStaticMarkup(<MeetingTimePicker value={['','']} onChange={()=>{}}/>);
 expect(html).toMatch(/aria-selected="false"[^>]*data-value="9"[^>]*data-cursor="true"[^>]*>09<\/button>/);
 expect(html.match(/value=""/g)).toHaveLength(2);
});
