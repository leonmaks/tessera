import {expect,it,vi} from 'vitest';
import {createMeetingTimeLoader,retryModuleUrl} from '../../apps/web/src/meeting-time-loader.js';

it('does not load before request and shares concurrent and successful requests',async()=>{
 let finish!:(value:{ready:boolean})=>void;
 const load=vi.fn(()=>new Promise<{ready:boolean}>(resolve=>{finish=resolve;}));
 const cache=createMeetingTimeLoader(load);expect(load).not.toHaveBeenCalled();expect(cache.peek()).toBeUndefined();
 const first=cache.load(),second=cache.load();expect(first).toBe(second);expect(load).toHaveBeenCalledTimes(1);
 const module={ready:true};finish(module);expect(await first).toBe(module);expect(cache.peek()).toBe(module);expect(await cache.load()).toBe(module);expect(load).toHaveBeenCalledTimes(1);
});
it('retains no poisoned promise after rejection and allows explicit retry',async()=>{
 const module={ready:true},load=vi.fn<()=>Promise<typeof module>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(module);
 const cache=createMeetingTimeLoader(load);await expect(cache.load()).rejects.toThrow('offline');expect(cache.peek()).toBeUndefined();
 expect(await cache.load()).toBe(module);expect(load).toHaveBeenCalledTimes(2);
});
it('retries only the same local picker entry with a fresh URL, never an arbitrary dependency or remote origin',()=>{
 const base='http://localhost:4180/src/meeting-time-loader.ts';
 expect(retryModuleUrl(new TypeError('Failed to fetch dynamically imported module: http://localhost:4180/src/meeting-time-picker.tsx'),base,1)).toBe('http://localhost:4180/src/meeting-time-picker.tsx?tessera-retry=1');
 expect(retryModuleUrl(new TypeError('Failed to fetch dynamically imported module: file:///C:/Tessera/assets/meeting-time-picker-AbC-1.js'), 'file:///C:/Tessera/assets/index-X.js',2)).toBe('file:///C:/Tessera/assets/meeting-time-picker-AbC-1.js?tessera-retry=2');
 expect(retryModuleUrl(new TypeError('Failed to fetch dynamically imported module: tessera://app/assets/meeting-time-picker-AbC-1.js'),'tessera://app/assets/index-X.js',3)).toBe('tessera://app/assets/meeting-time-picker-AbC-1.js?tessera-retry=3');
 for(const url of ['https://foreign.example/meeting-time-picker.js','http://localhost:4180/other/meeting-time-picker.tsx','http://localhost:4180/src/not-the-picker.js'])expect(retryModuleUrl(new TypeError(`Failed to fetch dynamically imported module: ${url}`),base,1)).toBeUndefined();
 expect(retryModuleUrl(new Error('Evaluation failed'),base,1)).toBeUndefined();
});
