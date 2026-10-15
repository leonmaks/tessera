import { createElement, type ReactNode } from 'react';
import { parseRoute } from '@tessera-ts/domain';
import type { EditorSnapshot } from '@tessera-ts/graph-client';
import { z } from 'zod';

export type SectionId = 'journal' | 'projects' | 'knowledge';
export interface SectionContext {
  readonly section: SectionId;
  readonly path: string;
  readonly revision: number;
  readonly generation: number;
  readonly pageId?: string;
  readonly blockId?: string;
}
export interface WorkspaceSectionDescriptor {
  readonly id: SectionId;
  readonly label: string;
  readonly icon: 'calendar' | 'folder' | 'book';
  readonly root: string;
  readonly navigator: (props: RegionProps) => ReactNode;
  readonly main: (props: RegionProps) => ReactNode;
  readonly search: boolean;
  readonly rightProvider?: SectionProvider;
}
interface RegionProps { context: SectionContext; children: ReactNode; projection?: SectionProjection }
function Navigator({ context, children }: RegionProps) {
  return createElement('div', { 'data-section': context.section, 'data-generation': context.generation, 'data-revision': context.revision }, children);
}
export function MainView({ context, children }: RegionProps) {
  return createElement('div', { className: 'workspace-main', 'data-section': context.section, 'data-generation': context.generation, 'data-revision': context.revision }, children);
}
export function ProjectContent({ projection }: { projection: SectionProjection }) {
  switch (projection.status) {
    case 'unavailable': return createElement('p', { className: 'muted' }, 'Раздел проектов пока недоступен');
    case 'loading': return createElement('p', { role: 'status' }, 'Загрузка проектов…');
    case 'error': return createElement('p', { role: 'alert' }, projection.reason);
    case 'ready': return createElement('ul', null, projection.nodes.map(node => createElement('li', { key: node.uuid, 'data-uuid': node.uuid }, node.title)));
  }
}
function ProjectNavigator(props: RegionProps) {
  return createElement(Navigator, { ...props, children: props.children ?? createElement(ProjectContent, { projection: props.projection ?? { status: 'unavailable' } }) });
}
function ProjectMain(props: RegionProps) {
  return createElement(MainView, { ...props, children: props.projection?.status === 'ready' && props.children != null ? props.children : createElement('section', { className: 'projects-index' }, createElement('h1', { className: 'screen-title' }, 'Проекты'), createElement(ProjectContent, { projection: props.projection ?? { status: 'unavailable' } })) });
}
export const WORKSPACE_SECTIONS = [
  { id: 'journal', label: 'Журнал', icon: 'calendar', root: '/journal', navigator: Navigator, main: MainView, search: true },
  { id: 'projects', label: 'Проекты', icon: 'folder', root: '/projects', navigator: ProjectNavigator, main: ProjectMain, search: false },
  { id: 'knowledge', label: 'База знаний', icon: 'book', root: '/knowledge', navigator: Navigator, main: MainView, search: true },
] as const satisfies readonly WorkspaceSectionDescriptor[];
export function sectionForPath(path: string, previous: SectionId = 'journal'): SectionId {
  const route = parseRoute(path);
  switch (route?.kind) {
    case 'journal-feed': case 'journal-day': case 'event': return 'journal';
    case 'knowledge-index': case 'pages-index': case 'page': return 'knowledge';
    case 'projects-index': case 'project': case 'project-journal': case 'project-event': return 'projects';
    default: return previous;
  }
}
export const sectionRoot = (section: SectionId): string => WORKSPACE_SECTIONS.find(entry => entry.id === section)!.root;
export function projectSection(section: SectionId, snapshot: EditorSnapshot) {
  return Object.freeze({ pages: Object.freeze(snapshot.pages.filter(page => section === 'journal' ? page.journalDate !== undefined : section === 'knowledge' && page.journalDate === undefined)) });
}

const projectionSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('unavailable') }),
  z.object({ status: z.literal('loading') }),
  z.object({ status: z.literal('ready'), nodes: z.array(z.object({ uuid: z.uuid(), title: z.string() })) }),
  z.object({ status: z.literal('error'), reason: z.string() }),
]);
export type SectionProjection = Exclude<z.infer<typeof projectionSchema>, { status: 'ready' }> | { readonly status: 'ready'; readonly nodes: readonly { readonly uuid: string; readonly title: string }[] };
export type SectionProvider = (context: SectionContext, signal: AbortSignal) => Promise<unknown>;
export function createSectionProviderController() {
  let request = 0;
  let abort: AbortController | undefined;
  let value: { readonly context: SectionContext; readonly projection: SectionProjection } | undefined;
  function publish(context: SectionContext, projection: SectionProjection) {
    if (projection.status === 'ready') {
      projection.nodes.forEach(Object.freeze); Object.freeze(projection.nodes);
    }
    value = Object.freeze({ context: Object.freeze({ ...context }), projection: Object.freeze(projection) });
  }
  return {
    snapshot: () => value,
    async load(context: SectionContext, provider?: SectionProvider) {
      const token = ++request; abort?.abort(); abort = new AbortController();
      publish(context, { status: provider ? 'loading' : 'unavailable' });
      if (!provider) return;
      try {
        const result = projectionSchema.parse(await provider(context, abort.signal));
        if (token === request) publish(context, result);
      } catch (error) {
        if (token === request) publish(context, { status: 'error', reason: error instanceof Error ? error.message : 'Provider failed' });
      }
    },
    cancel() { request++; abort?.abort(); },
  };
}
