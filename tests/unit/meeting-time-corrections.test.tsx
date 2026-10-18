import {expect,it} from 'vitest';import {renderToStaticMarkup} from 'react-dom/server';
import {BasicBlockMetadata} from '../../apps/web/src/basic-block-metadata.js';
import {chooseTimePart} from '../../apps/web/src/meeting-time-values.js';
import {createMeetingRange,editMeetingTime} from '../../apps/web/src/meeting-range-draft.js';
it('MT01 minute-first uses09 while a valid hour remains literal',()=>{
 expect(chooseTimePart('','minute',30)).toBe('09:30');expect(chooseTimePart('13:','minute',30)).toBe('13:30');expect(chooseTimePart('','hour',5)).toBe('05:00');
});
it('MT02 saved end follows an explicit start including zero-duration and overnight',()=>{
 expect(editMeetingTime(createMeetingRange('02:00','02:30'),0,'05:00').end).toMatchObject({text:'05:30',dayOffset:0,source:'auto'});
 expect(editMeetingTime(createMeetingRange('09:00','09:00'),0,'10:00').end.text).toBe('10:00');
 expect(editMeetingTime(createMeetingRange('02:00','02:30'),0,'23:45').end).toMatchObject({text:'00:15',dayOffset:1});
 expect(editMeetingTime(createMeetingRange('02:00','13:'),0,'05:00').end.text).toBe('13:');
});
it('MT03 saved meeting exposes a reset cross, empty meeting and task do not',()=>{
 const render=(value:Parameters<typeof BasicBlockMetadata>[0]['value'])=>renderToStaticMarkup(<BasicBlockMetadata value={value} onChange={async()=>{}}/>);
 expect(render({kind:'meeting',meetingStart:'09:45'})).toContain('aria-label="Сбросить время встречи"');
 expect(render({kind:'meeting'})).not.toContain('aria-label="Сбросить время встречи"');expect(render({kind:'task',meetingStart:'09:45'})).not.toContain('aria-label="Сбросить время встречи"');
});
