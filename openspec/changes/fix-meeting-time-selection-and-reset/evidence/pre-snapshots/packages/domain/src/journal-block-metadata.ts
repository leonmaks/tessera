import {z} from 'zod';
import {asUUID} from './transactions.js';
import type {GraphValue,TransactionAssertion} from './transactions.js';
import type {UUID} from './types.js';

const calendarDate=z.string().refine(value=>{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000'))return false;
 const date=new Date(value+'T00:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
},'Неверная календарная дата');
const localTime=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/,'Время должно быть в формате ЧЧ:ММ');
const kind=z.enum(['note','meeting','task']);
const dayOffset=z.number().int().min(-1).max(1);
const clockMinutes=(time:string)=>Number(time.slice(0,2))*60+Number(time.slice(3));
export const journalBlockMetadataSchema=z.strictObject({kind,meetingStart:localTime.optional(),meetingEnd:localTime.optional(),meetingStartDayOffset:dayOffset.optional(),meetingEndDayOffset:dayOffset.optional(),taskFrom:calendarDate.optional(),taskTo:calendarDate.optional()}).superRefine((value,ctx)=>{
 for(const [time,offset]of [['meetingStart','meetingStartDayOffset'],['meetingEnd','meetingEndDayOffset']]as const)if(value[offset]&&!value[time])ctx.addIssue({code:'custom',message:'Смещение дня требует времени',path:[offset]});
 if(value.meetingStart&&value.meetingEnd){const duration=clockMinutes(value.meetingEnd)+(value.meetingEndDayOffset??0)*1440-clockMinutes(value.meetingStart)-(value.meetingStartDayOffset??0)*1440;if(duration<0)ctx.addIssue({code:'custom',message:'Время завершения раньше начала',path:['meetingEnd']});if(duration>=1440)ctx.addIssue({code:'custom',message:'Длительность встречи должна быть меньше суток',path:['meetingEnd']});}
 if(value.taskFrom&&value.taskTo&&value.taskTo<value.taskFrom)ctx.addIssue({code:'custom',message:'Дата «по» раньше даты «с»',path:['taskTo']});
});
export const journalBlockMetadataPatchSchema=z.strictObject({kind:kind.optional(),meetingStart:localTime.nullable().optional(),meetingEnd:localTime.nullable().optional(),meetingStartDayOffset:dayOffset.nullable().optional(),meetingEndDayOffset:dayOffset.nullable().optional(),taskFrom:calendarDate.nullable().optional(),taskTo:calendarDate.nullable().optional()}).refine(value=>Object.values(value).some(v=>v!==undefined),'Пустое изменение атрибутов');
export type JournalBlockMetadata=z.infer<typeof journalBlockMetadataSchema>;
export type JournalBlockMetadataPatch=z.infer<typeof journalBlockMetadataPatchSchema>;
const binding=(n:number)=>asUUID(`23000000-0000-4000-8000-${String(n).padStart(12,'0')}`);
export const journalBlockMetadataRegistry=Object.freeze({kind:binding(1),meetingStart:binding(2),meetingEnd:binding(3),taskFrom:binding(4),taskTo:binding(5),meetingStartDayOffset:binding(6),meetingEndDayOffset:binding(7)});
const definitions=[['kind','Tessera Block Kind','text'],['meetingStart','Tessera Block Meeting Start','text'],['meetingEnd','Tessera Block Meeting End','text'],['taskFrom','Tessera Block Task From','date'],['taskTo','Tessera Block Task To','date'],['meetingStartDayOffset','Tessera Block Meeting Start Day Offset','number'],['meetingEndDayOffset','Tessera Block Meeting End Day Offset','number']] as const;
type Attributes=Readonly<Record<string,readonly GraphValue[]>>;
export const journalBlockMetadataAttribute=(key:keyof typeof journalBlockMetadataRegistry)=>`:property/value/${journalBlockMetadataRegistry[key]}`;
export function readJournalBlockMetadata(attributes:Attributes):JournalBlockMetadata|undefined{
 const value:Record<string,unknown>={kind:'note'};let present=false;
 for(const [key] of definitions){const values=attributes[journalBlockMetadataAttribute(key)]??[];if(values.length>1)throw new Error('BLOCK_METADATA_CARDINALITY');if(values.length){value[key]=values[0];present=true;}}
 return present?journalBlockMetadataSchema.parse(value):undefined;
}
export function hasMeaningfulJournalBlockMetadata(value:JournalBlockMetadata|undefined):boolean{return !!value&&(value.kind!=='note'||definitions.slice(1).some(([key])=>value[key]!==undefined));}
/** Pure semantic plan; only the owning worker may commit these assertions. */
export function planJournalBlockMetadata(rawUuid:unknown,rawPatch:unknown,entities:readonly {readonly uuid:UUID;readonly attributes:Attributes}[]):{effects:TransactionAssertion[];retainedEffects:TransactionAssertion[]}{
 const uuid=asUUID(rawUuid),patch=journalBlockMetadataPatchSchema.parse(rawPatch),target=entities.find(e=>e.uuid===uuid);
 if(!target||target.attributes[':outliner/kind']?.[0]!=='block'||target.attributes[':outliner/deleted']?.[0]===true)throw new Error('BLOCK_METADATA_TARGET_NOT_FOUND');
 const merged:Record<string,unknown>={...readJournalBlockMetadata(target.attributes)??{kind:'note'}};
 for(const [key,value]of Object.entries(patch)){if(value===null)delete merged[key];else if(value!==undefined)merged[key]=value;}
 const next=journalBlockMetadataSchema.parse(merged),effects:TransactionAssertion[]=[],retainedEffects:TransactionAssertion[]=[];
 for(const [key]of definitions){const attribute=journalBlockMetadataAttribute(key),old=target.attributes[attribute]?.[0];const desired=key==='kind'&&next.kind==='note'?undefined:next[key];if(old===desired)continue;if(old!==undefined)effects.push({kind:'fact.retract',entity:uuid,attribute,value:old});if(desired!==undefined)effects.push({kind:'fact.set',entity:uuid,attribute,value:desired});}
 if(!effects.length)return{effects,retainedEffects};
 for(const [key,name,type]of definitions){const id=journalBlockMetadataRegistry[key],existing=entities.find(e=>e.uuid===id);const expected={':property/name':name,':property/type':type,':property/cardinality':'one'};
  if(existing){if(existing.attributes[':outliner/kind']?.length||existing.attributes[':outliner/deleted']?.[0]===true||Object.keys(existing.attributes).some(k=>k.startsWith(':class/'))||Object.entries(expected).some(([k,v])=>existing.attributes[k]?.length!==1||existing.attributes[k]?.[0]!==v))throw new Error('BLOCK_METADATA_SCHEMA_CONFLICT');}
  else{retainedEffects.push({kind:'entity.create',uuid:id});for(const [attribute,value]of Object.entries(expected))retainedEffects.push({kind:'fact.set',entity:id,attribute,value});}
 }
 return{effects,retainedEffects};
}
