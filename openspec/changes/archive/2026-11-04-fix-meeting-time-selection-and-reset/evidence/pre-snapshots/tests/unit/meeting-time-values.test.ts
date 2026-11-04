import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {chooseTimePart,timePart} from '../../apps/web/src/meeting-time-values.js';
it('selects only the requested part and keeps a valid companion including partial drafts',()=>{
 expect(chooseTimePart('13:05','hour',23)).toBe('23:05');expect(chooseTimePart('13:05','minute',59)).toBe('13:59');
 expect(chooseTimePart('13:','minute',7)).toBe('13:07');expect(chooseTimePart('24:59','hour',0)).toBe('00:59');expect(chooseTimePart('','hour',0)).toBe('00:00');
 expect(timePart('','hour')).toBeNull();expect(timePart('24:00','hour')).toBeNull();expect(timePart('13:05','minute')).toBe(5);
});
it('rejects impossible option values rather than wrapping or normalizing them',()=>{
 for(const value of [-1,24,1.5,NaN])expect(()=>chooseTimePart('13:05','hour',value)).toThrow(RangeError);
 for(const value of [-1,60,2.5,Infinity])expect(()=>chooseTimePart('13:05','minute',value)).toThrow(RangeError);
});
it('has no Ant Design or Day.js runtime dependency',()=>{
 const manifest:unknown=JSON.parse(readFileSync('package.json','utf8'));expect(manifest).toHaveProperty('dependencies');
 const deps=(manifest as {dependencies:Record<string,unknown>}).dependencies;expect(deps).not.toHaveProperty('antd');expect(deps).not.toHaveProperty('dayjs');
});
