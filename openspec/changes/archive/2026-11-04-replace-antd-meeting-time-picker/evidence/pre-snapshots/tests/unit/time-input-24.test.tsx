import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {asUUID} from '@tessera-ts/domain';
import {BasicBlockMetadata} from '../../apps/web/src/basic-block-metadata.js';
import {EventCard} from '../../apps/web/src/event-card.js';
import {EventRow} from '../../apps/web/src/project-journal.js';
import {formatBlockTimestamp} from '../../apps/web/src/block-timestamps.js';
const uuid=asUUID('24000000-0000-4000-8000-000000000001');
it('meeting popover renders explicit24-hour text inputs while task dates stay native',()=>{
 const html=renderToStaticMarkup(<BasicBlockMetadata value={{kind:'meeting',meetingStart:'13:05',meetingEnd:'23:59'}} onChange={async()=>{}}/>);
 expect(html.match(/type="text"/g)).toHaveLength(2);expect(html).not.toContain('type="time"');expect(html.match(/inputMode="numeric"/g)).toHaveLength(2);expect(html.match(/placeholder="ЧЧ:ММ"/g)).toHaveLength(2);expect(html).toContain('pattern=');expect(html).toContain('13:05 — 23:59');
 const task=renderToStaticMarkup(<BasicBlockMetadata value={{kind:'task'}} onChange={async()=>{}}/>);expect(task.match(/type="date"/g)).toHaveLength(2);
});
it('event card uses the same explicit time control and retains the recording date control',()=>{
 const html=renderToStaticMarkup(<EventCard event={{uuid,eventKind:'meeting',displayTitle:'Meeting',recordingDate:'2026-10-14',localTime:'13:05',projects:[],participants:[],fields:[],fieldStatus:'valid'}} nodes={[]} pages={[]} semantic={()=>{}} renderField={()=>null} expanded={()=>false} disclose={()=>{}}/>);
 expect(html).not.toContain('type="time"');expect(html).toContain('inputMode="numeric"');expect(html).toContain('placeholder="ЧЧ:ММ"');expect(html).toContain('value="13:05"');expect(html).toContain('type="date"');
});
it('read-only local timestamps and event rows retain padded24-hour time',()=>{
 for(const hour of [0,12,13,23])expect(formatBlockTimestamp(new Date(2026,9,14,hour,5).getTime())).toBe(`26.10.14 ${String(hour).padStart(2,'0')}:05`);
 const html=renderToStaticMarkup(<EventRow row={{eventUuid:uuid,date:'2026-10-14',roles:['Recorded'],kind:'meeting',displayTitle:'Meeting',localTime:'23:59',projects:[]}}/>);expect(html).toContain('23:59');expect(html).not.toMatch(/AM|PM/);
});
