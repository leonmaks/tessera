import {expect,it} from 'vitest';
import {createMeetingRange,editMeetingTime,editMeetingDuration,durationError} from '../../apps/web/src/meeting-range-draft.js';
it('uses30 by default and derives real saved duration without editing inputs',()=>{
 expect(createMeetingRange().duration).toBe('30');expect(createMeetingRange('10:00','10:45').duration).toBe('45');expect(durationError(createMeetingRange('10:00','10:00'))).toBe('');
 expect(createMeetingRange('23:45','00:15',0,1).duration).toBe('30');expect(createMeetingRange('23:45','00:15',-1,0).duration).toBe('30');
});
it('fills either missing bound and auto values follow the manual anchor and duration',()=>{
 let d=editMeetingTime(createMeetingRange(),0,'23:45');expect(d.end).toMatchObject({text:'00:15',dayOffset:1,source:'auto'});
 d=editMeetingDuration(d,'45');expect(d.end.text).toBe('00:30');d=editMeetingTime(d,0,'23:30');expect(d.end.text).toBe('00:15');
 const e=editMeetingTime(editMeetingDuration(createMeetingRange(),'37'),1,'00:15');expect(e.start).toMatchObject({text:'23:38',dayOffset:-1});expect(e.end.dayOffset).toBe(0);
});
it('protects prefilled and explicit invalid bounds, while deliberate clear never fills itself back',()=>{
 let d=editMeetingTime(createMeetingRange('10:00','11:00'),0,'09:00');expect(d.end.text).toBe('11:00');d=editMeetingDuration(d,'90');expect(d.end.text).toBe('11:00');
 d=editMeetingTime(d,1,'13:');d=editMeetingTime(d,0,'12:00');expect(d.end.text).toBe('13:');d=editMeetingTime(d,0,'');expect(d.start.text).toBe('');expect(d.end.text).toBe('13:');
 let auto=editMeetingTime(createMeetingRange(),0,'10:00');auto=editMeetingTime(auto,1,'11:00');auto=editMeetingDuration(auto,'60');expect(auto.start.text).toBe('10:00');expect(auto.end.text).toBe('11:00');
});
it('keeps invalid duration as a draft and rejects it for submit without destroying times',()=>{
 for(const text of ['', '0','-1','1.5','1440','Infinity','1e2',' 30']){const d=editMeetingDuration(createMeetingRange('10:00','11:00'),text);expect(d.duration).toBe(text);expect(durationError(d)).not.toBe('');expect(d.start.text).toBe('10:00');expect(d.end.text).toBe('11:00');}
 for(const text of ['10','15','30','45','60','90','120','37','1439'])expect(durationError(editMeetingDuration(createMeetingRange(),text))).toBe('');
});
