import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { EventMetadata, ProjectNode } from './project-provider.js';
import type { SemanticAction } from './project-tree.js';
import { UniversalField } from './universal-field.js';
import { isOptionalTime24, TIME_24_HINT } from './time-input-24.js';
import { LazyMeetingTime } from './lazy-meeting-time.js';

function TextValue({ label, value, type='text', save }: { label:string; value:string; type?:string; save(value:string):void }) {
  const [draft,setDraft]=useState(value);const [dirty,setDirty]=useState(false);
  const [timeActive,setTimeActive]=useState(false);
  useEffect(()=>{if(value===draft)setDirty(false);else if(!dirty)setDraft(value);},[value,dirty,draft]);
  const time=type==='time';
  const props={ 'aria-label':label, value:draft,
    onChange:(e:React.ChangeEvent<HTMLInputElement>)=>{setDirty(true);setDraft(e.target.value);if(!time||isOptionalTime24(e.target.value))save(e.target.value);},
    onBlur:()=>{if(draft===value)setDirty(false);},onKeyDown:(e:React.KeyboardEvent<HTMLInputElement>)=>{if(e.key==='Enter')e.currentTarget.blur();} };
  if(time)return <div className="event-time-field"><span>{label}</span><LazyMeetingTime single label={label} active={timeActive} onActivate={()=>setTimeActive(true)} value={[draft,'']} onBlur={props.onBlur} onChange={(_index,text)=>{setDirty(true);setDraft(text);if(isOptionalTime24(text))save(text);}}/>{!isOptionalTime24(draft)&&<span role="alert">{TIME_24_HINT}</span>}</div>;
  return <label>{label}<input {...props} type={type} maxLength={type==='text'?250:undefined}/></label>;
}
export function EventCard({ event, nodes, pages, semantic, renderField, expanded, disclose, provisional, dismiss }: {
  event: EventMetadata; nodes: readonly ProjectNode[]; pages: readonly {uuid:string;content:string}[];
  semantic: SemanticAction; renderField(root:string): ReactNode; expanded(root:string,role:string):boolean;
  disclose(root:string,open:boolean):void; provisional?: boolean; dismiss?:()=>void;
}) {
  const [newTopic,setNewTopic]=useState('');const [topicKind,setTopicKind]=useState('initiative');
  const labels=new Map(pages.map(page=>[page.uuid,page.content]));
  const metadata=(values:Record<string,unknown>,input=false)=>semantic({kind:'event.metadata',uuid:event.uuid,...values},undefined,input);
  return <article className="event-card document" data-event={event.uuid}>
    <div className="breadcrumb"><a href="/journal">Журнал</a> / <a href={`/events/${event.uuid}`}>{event.displayTitle}</a> · <a href={`/pages/${event.uuid}`}>Страница события</a></div>
    <div className="event-heading"><span className="event-kind">{event.eventKind==='meeting'?'Встреча':event.eventKind==='task'?'Задача':'Заметка'}</span>{provisional&&<span>Новая запись</span>}{dismiss&&<button onClick={dismiss}>Закрыть запись</button>}</div>
    <TextValue label="Название события" value={event.displayTitle} save={displayTitle=>semantic({kind:'event.rename',uuid:event.uuid,displayTitle},undefined,true)}/>
    <div className="event-metadata"><TextValue label="Дата записи" type="date" value={event.recordingDate} save={recordingDate=>metadata({recordingDate},true)}/>
      <TextValue label="Время встречи" type="time" value={event.localTime??''} save={localTime=>metadata({localTime:localTime||null},true)}/>
      <section aria-label="Связанные проекты"><h3>Проекты и инициативы</h3>
        {event.projects.map(uuid=><span className="reference-chip" key={uuid}><a href={`/projects/${uuid}`}>{nodes.find(n=>n.uuid===uuid)?.name??labels.get(uuid)??uuid}</a><a href={`/projects/${uuid}/journal`}>Журнал проекта</a><button aria-label={`Убрать из проекта ${nodes.find(n=>n.uuid===uuid)?.name??uuid}`} onClick={()=>semantic({kind:'event.project.remove',uuid:event.uuid,projectUuid:uuid})}>×</button></span>)}
        <select aria-label="Добавить проект" value="" onChange={e=>{if(e.target.value)semantic({kind:'event.project.add',uuid:event.uuid,projectUuid:e.target.value});}}><option value="">Связать с проектом…</option>{nodes.filter(n=>n.nodeKind!=='group'&&!event.projects.includes(n.uuid)).map(n=><option value={n.uuid} key={n.uuid}>{n.name}</option>)}</select>
        <form className="inline-topic" onSubmit={e=>{e.preventDefault();if(newTopic.trim())semantic({kind:'event.create-topic',uuid:event.uuid,projectUuid:crypto.randomUUID(),name:newTopic,nodeKind:topicKind},()=>setNewTopic(''));}}>
          <input aria-label="Название новой темы" placeholder="Новая тема…" value={newTopic} onChange={e=>setNewTopic(e.target.value)}/><select aria-label="Тип новой темы" value={topicKind} onChange={e=>setTopicKind(e.target.value)}><option value="initiative">Инициатива</option><option value="project">Проект</option></select><button disabled={!newTopic.trim()}>Создать и связать</button>
        </form>
      </section>
      {event.eventKind==='meeting'&&<section aria-label="Участники"><h3>Участники</h3>{event.participants.map(uuid=><span className="reference-chip" key={uuid}><a href={`/pages/${uuid}`}>{labels.get(uuid)??uuid}</a><button aria-label={`Убрать участника ${labels.get(uuid)??uuid}`} onClick={()=>metadata({participants:event.participants.filter(id=>id!==uuid)})}>×</button></span>)}
        <select aria-label="Добавить участника" value="" onChange={e=>{if(e.target.value)metadata({participants:[...event.participants,e.target.value]});}}><option value="">Выбрать участника…</option>{pages.filter(p=>!event.participants.some(uuid=>uuid===p.uuid)).map(p=><option value={p.uuid} key={p.uuid}>{p.content}</option>)}</select>
      </section>}
      {event.task&&<section className="task-fields"><label>Состояние задачи<select aria-label="Состояние задачи" value={event.task.status} onChange={e=>semantic({kind:'event.task-set',uuid:event.uuid,status:e.target.value})}>{['Todo','Doing','Done'].map(status=><option key={status}>{status}</option>)}</select></label>
        <TextValue label="Начало задачи" type="date" value={event.task.scheduled??''} save={scheduled=>semantic({kind:'event.task-set',uuid:event.uuid,scheduled:scheduled||null},undefined,true)}/><TextValue label="Срок задачи" type="date" value={event.task.deadline??''} save={deadline=>semantic({kind:'event.task-set',uuid:event.uuid,deadline:deadline||null},undefined,true)}/>
        <TextValue label="Приоритет задачи" value={event.task.priority??''} save={priority=>semantic({kind:'event.task-set',uuid:event.uuid,priority:priority||null},undefined,true)}/><label><input type="checkbox" checked={event.task.repeat==='daily'} onChange={e=>semantic({kind:'event.task-set',uuid:event.uuid,repeat:e.target.checked?'daily':null})}/>Повторять ежедневно</label><button onClick={()=>semantic({kind:'event.task-complete',uuid:event.uuid})}>Завершить задачу</button>
      </section>}
      {event.eventKind==='note'&&<div className="event-promote"><button onClick={()=>semantic({kind:'event.promote',uuid:event.uuid,to:'meeting',minutesRoot:crypto.randomUUID(),minutesBody:crypto.randomUUID()})}>Преобразовать во встречу</button><button onClick={()=>semantic({kind:'event.promote',uuid:event.uuid,to:'task'})}>Преобразовать в задачу</button></div>}
    </div>
    {event.fieldStatus==='raw-fallback'?<section><p role="status">Структура полей изменена. Всё исходное содержимое показано для чтения; исходную страницу можно экспортировать.</p><a href={`/pages/${event.uuid}`}>Открыть исходную страницу</a>{renderField(event.uuid)}</section>:event.fields.map(field=><UniversalField key={field.rootUuid} fieldKey={field.rootUuid} label={field.role==='notes'?'Заметки':'Протокол'} expanded={expanded(field.rootUuid,field.role)} change={open=>disclose(field.rootUuid,open)}>{renderField(field.rootUuid)}</UniversalField>)}
  </article>;
}
