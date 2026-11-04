import {expect,it} from 'vitest';
import fc from 'fast-check';
import {asUUID,planJournalBlockMetadata,readJournalBlockMetadata} from '../../packages/domain/src/index.js';
import type {GraphValue,ProjectJournalEntity} from '../../packages/domain/src/index.js';
it('arbitrary type switches retain all hidden attributes and structural cells',()=>{
 fc.assert(fc.property(fc.array(fc.constantFrom('note','meeting','task'),{minLength:1,maxLength:60}),kinds=>{
  const uuid=asUUID('23000000-0000-4000-8000-999999999999');
  const entities=new Map<string,{uuid:typeof uuid;attributes:Record<string,GraphValue[]>}>([[uuid,{uuid,attributes:{':outliner/kind':['block'],':outliner/content':['Текст'],':outliner/parent':[{type:'entity',uuid}]}}]]);
  const apply=(patch:unknown)=>{const plan=planJournalBlockMetadata(uuid,patch,[...entities.values()] as ProjectJournalEntity[]);for(const a of [...plan.retainedEffects,...plan.effects]){if(a.kind==='entity.create'){entities.set(a.uuid!,{uuid:a.uuid!,attributes:{}});continue;}const e=entities.get(a.entity)!,old=e.attributes[a.attribute]??[];e.attributes[a.attribute]=a.kind==='fact.retract'?old.filter(v=>v!==a.value):[a.value];}};
  apply({meetingStart:'09:30',meetingEnd:'10:00',taskFrom:'2026-10-14',taskTo:'2026-10-16'});
  for(const kind of kinds){apply({kind});expect(readJournalBlockMetadata(entities.get(uuid)!.attributes)).toEqual({kind,meetingStart:'09:30',meetingEnd:'10:00',taskFrom:'2026-10-14',taskTo:'2026-10-16'});}
  expect(entities.get(uuid)!.attributes[':outliner/content']).toEqual(['Текст']);expect(entities.get(uuid)!.attributes[':outliner/parent']).toEqual([{type:'entity',uuid}]);
 }),{numRuns:60});
});
