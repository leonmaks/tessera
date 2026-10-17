import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { DirectionalArrowIcon } from './icons.js';
import type { ProjectFrame, ProjectNode } from './project-provider.js';

export type SemanticAction = (command: Record<string, unknown>, after?: () => void, input?: boolean) => void;
const typeLabel = { group: 'Группа', initiative: 'Инициатива', project: 'Проект' };
export function ProjectTree({ frame, expanded, toggle, search }: {
  frame: ProjectFrame; expanded: ReadonlySet<string>; toggle(uuid: string): void; search: string;
}) {
  const nodes = frame.tree.nodes;
  const matches = new Set(nodes.filter(n => n.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())).map(n => n.uuid));
  if (search) for (const node of nodes) { let parent = node.parent;
    for (let i = 0; parent && i < nodes.length; i++) { if (matches.has(node.uuid)) matches.add(parent); parent = nodes.find(n => n.uuid === parent)?.parent; }
  }
  const render = (parent?: string): ReactNode => <ul>{nodes.filter(n => n.parent === parent && (!search || matches.has(n.uuid))).sort((a,b) => a.order.localeCompare(b.order)).map(node => <li key={node.uuid} data-project={node.uuid}>
    <div className="project-node">
      <button aria-label={`${expanded.has(node.uuid) ? 'Свернуть' : 'Развернуть'} ${node.name}`} aria-expanded={expanded.has(node.uuid)} onClick={() => toggle(node.uuid)}><DirectionalArrowIcon direction={expanded.has(node.uuid) ? 'down' : 'right'} /></button>
      <a href={`/projects/${node.uuid}`}>{node.name}</a><span className="project-kind">{typeLabel[node.nodeKind]}</span>
    </div>
    {node.nodeKind !== 'group' && <a className="project-journal-link" href={`/projects/${node.uuid}/journal`}>Журнал</a>}
    {(expanded.has(node.uuid) || !!search) && render(node.uuid)}
  </li>)}</ul>;
  const scope = frame.journal?.scope; const project = scope?.kind === 'journal' && scope.scope.kind === 'project' ? scope.scope.uuid : undefined;
  const references = (frame.journal?.rows ?? []).filter(row => !search || row.displayTitle.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  return <nav className="project-tree" aria-label="Дерево проектов"><a href="/projects">Проекты</a>{render()}
    {project && <section data-project-scope={project} data-graph-id={frame.graphId} data-revision={frame.revision} data-generation={frame.generation}>
      <h3>События журнала</h3>{[...new Set(references.map(row=>row.date))].sort().reverse().map(date=><details open key={date} data-journal-date={date}><summary>{date}</summary>{references.filter(row=>row.date===date).map(row=><a className="page-link" key={row.eventUuid} data-event-reference={row.eventUuid} href={`/projects/${project}/journal/${row.eventUuid}`}>{row.displayTitle}</a>)}</details>)}
    </section>}
  </nav>;
}
export function ProjectCatalog({ nodes, semantic }: { nodes: readonly ProjectNode[]; semantic: SemanticAction }) {
  const [name, setName] = useState(''); const [kind, setKind] = useState('project'); const [parent,setParent] = useState('');
  return <section className="projects-index"><h1 className="screen-title">Проекты</h1>
    <form className="project-create" onSubmit={event => { event.preventDefault(); if (name.trim()) semantic({ kind: 'project.create', uuid: crypto.randomUUID(), name, nodeKind: kind, ...(parent ? { parent } : {}) }, () => setName('')); }}>
      <label>Название<input aria-label="Название нового проекта" value={name} onChange={event => setName(event.target.value)} maxLength={300} /></label>
      <label>Тип<select aria-label="Тип нового проекта" value={kind} onChange={event => setKind(event.target.value)}><option value="project">Проект</option><option value="initiative">Инициатива</option><option value="group">Группа</option></select></label>
      <label>Родитель<select aria-label="Родитель нового проекта" value={parent} onChange={event => setParent(event.target.value)}><option value="">Проекты</option>{nodes.map(n => <option key={n.uuid} value={n.uuid}>{n.name}</option>)}</select></label>
      <button type="submit" disabled={!name.trim()}>Создать проект</button>
    </form>
    {nodes.length === 0 ? <p className="muted">Проектов пока нет. Начните с проекта, инициативы или группы.</p> : <ul>{nodes.filter(n => !n.parent).map(n => <li key={n.uuid}><a href={`/projects/${n.uuid}`}>{n.name}</a> <span>{typeLabel[n.nodeKind]}</span></li>)}</ul>}
  </section>;
}
export function ProjectOverview({ node, frame, semantic, content }: { node: ProjectNode; frame: ProjectFrame; semantic: SemanticAction; content: ReactNode }) {
  const [name,setName] = useState(node.name);
  const [dirty,setDirty]=useState(false);
  useEffect(()=>{if(name===node.name)setDirty(false);else if(!dirty)setName(node.name);},[node.name,name,dirty]);
  return <article className="project-overview document" data-project-overview={node.uuid}>
    <div className="breadcrumb"><a href="/projects">Проекты</a> / {node.name}</div><p className="project-kind">{typeLabel[node.nodeKind]}</p>
    <input className="page-title" aria-label="Название проекта" maxLength={300} value={name} onChange={e=>{setDirty(true);setName(e.target.value);semantic({kind:'project.rename',uuid:node.uuid,name:e.target.value},undefined,true);}} />
    <div className="project-actions">{node.nodeKind !== 'group' && <a href={`/projects/${node.uuid}/journal`}>Журнал проекта</a>}
      {node.nodeKind === 'initiative' && <button onClick={()=>semantic({kind:'project.promote',uuid:node.uuid})}>Преобразовать в проект</button>}
      <label>Родитель<select aria-label="Родитель проекта" value={node.parent??''} onChange={e=>semantic({kind:'project.move',uuid:node.uuid,...(e.target.value?{parent:e.target.value}:{})})}><option value="">Проекты</option>{frame.tree.nodes.filter(n=>n.uuid!==node.uuid).map(n=><option key={n.uuid} value={n.uuid}>{n.name}</option>)}</select></label>
      <a href={`/pages/${node.uuid}`}>Открыть страницу</a>
    </div>{node.description && <p>{node.description}</p>}{content}
  </article>;
}
