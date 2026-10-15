import type { ReactNode } from 'react';
import type { JournalFilters } from './project-journal-view-state.js';
import type { ProjectFrame, JournalRow } from './project-provider.js';

export function JournalControls({ filters, project, change, capture }: {
  filters: JournalFilters; project?: string | undefined; change(patch: Partial<JournalFilters>): void; capture(kind: 'note'|'meeting'|'task'): void;
}) {
  return <div className="journal-controls">
    <label>Виды событий<select aria-label="Виды событий" value={filters.kind} onChange={e=>change({kind:e.target.value as JournalFilters['kind']})}>
      <option value="all">Все</option><option value="meeting">Встречи</option><option value="task">Задачи</option><option value="note">Заметки</option></select></label>
    <label>С даты<input type="date" aria-label="С даты" value={filters.from} onChange={e=>change({from:e.target.value})}/></label>
    <label>По дату<input type="date" aria-label="По дату" value={filters.to} onChange={e=>change({to:e.target.value})}/></label>
    {project ? <label><input type="checkbox" checked={filters.includeDescendants} onChange={e=>change({includeDescendants:e.target.checked})}/>Включая вложенные проекты</label> : <label><input type="checkbox" checked={filters.withoutProject} onChange={e=>change({withoutProject:e.target.checked})}/>Без проекта</label>}
    <div className="capture-actions"><label>Дата новой записи<input type="date" aria-label="Дата новой записи" value={filters.selectedDate} onChange={e=>change({selectedDate:e.target.value})}/></label>
      <button onClick={()=>capture('note')}>Новая заметка</button><button onClick={()=>capture('meeting')}>Новая встреча</button><button onClick={()=>capture('task')}>Новая задача</button>
    </div>
  </div>;
}
const roles = { Recorded:'Запись', Start:'Начало', Due:'Срок' };
const kinds = { note:'Заметка', meeting:'Встреча', task:'Задача' };
export function EventRow({ row, project }: { row: JournalRow; project?: string | undefined }) {
  return <div className="event-row" data-event-row={row.eventUuid}>
    <span className="event-kind">{kinds[row.kind]}</span><span>{row.localTime}</span>
    <a href={project ? `/projects/${project}/journal/${row.eventUuid}` : `/events/${row.eventUuid}`}>{row.displayTitle}</a>
    <span className="event-roles">{row.roles.map(role=>roles[role]).join(' · ')}</span>{row.task && <span>{row.task.status}</span>}
  </div>;
}
export function EventDateGroups({ frame, project, format, omit }: { frame: ProjectFrame; project?: string | undefined; format(date: string): string; omit?: string | undefined }) {
  const rows = (frame.journal?.rows ?? []).filter(row=>row.eventUuid!==omit);
  return <>{[...new Set(rows.map(row=>row.date))].sort().reverse().map(date=><section className="event-day-group" key={date}>
    <h2 data-event-date={date}>{format(date)}</h2>{rows.filter(row=>row.date===date).map(row=><EventRow key={`${row.eventUuid}/${date}`} row={row} project={project}/>)}
  </section>)}</>;
}
export function ProjectJournal({ frame, project, children, rows }: { frame: ProjectFrame; project: string; children: ReactNode; rows: ReactNode }) {
  const node=frame.tree.nodes.find(n=>n.uuid===project);
  return <section className="project-journal" data-project-journal={project} data-graph-id={frame.graphId} data-revision={frame.revision} data-generation={frame.generation}>
    <div className="breadcrumb"><a href="/projects">Проекты</a> / <a href={`/projects/${project}`}>{node?.name}</a> / Журнал</div>
    <h1 className="screen-title">Журнал · {node?.name}</h1>{children}{rows}
  </section>;
}
