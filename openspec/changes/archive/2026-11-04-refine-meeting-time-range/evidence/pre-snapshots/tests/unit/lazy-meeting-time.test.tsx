import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {LazyMeetingTime} from '../../apps/web/src/lazy-meeting-time.js';
import {meetingTimeLoader} from '../../apps/web/src/meeting-time-loader.js';
it('closed SSR time fields remain lightweight and retain both raw optional bounds',()=>{
 const html=renderToStaticMarkup(<LazyMeetingTime active={false} value={['13:','']} onChange={()=>{}}/>);
 expect(meetingTimeLoader.peek()).toBeUndefined();expect(html).not.toContain('ant-picker');expect(html).not.toContain('Загрузка');expect(html.match(/type="text"/g)).toHaveLength(2);expect(html).toContain('value="13:"');expect(html).toContain('aria-invalid="true"');expect(html).toContain('Время завершения');
});
