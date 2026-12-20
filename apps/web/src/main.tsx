import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, FocusEvent as ReactFocusEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { createEditorClient } from '@tessera-ts/graph-client';
import type { EditorCommand, EditorReply, EditorSnapshot } from '@tessera-ts/graph-client';
import { EditorMenuGroup, EditorMenuIcon, isCanonicalRichTableDocument, richTableAtSelection, editorDocumentToCanonical as canonicalTableDraft, RichTableControls, RichBlockEditor, type RichEditorInstance,type RichEmptyRowCaret,type RichTableCaret,insertRichSection,unwrapRichSection,sectionAtSelection,sectionInsertionReason,sectionDocumentFromEditor,editorSectionDisclosure,rowStyleContext,captureRowStyleIntent,rowTypographyContext,captureRowTypographyIntent,fontFamilies } from '@tessera-ts/editor-ui';
import { asUUID, documentToPlainText, hasRichTableContent, hrefFor, parseRoute, parseWorkspaceRequest, plainTextToDocument, richDocumentSchema, stableJson } from '@tessera-ts/domain';
import type { AppRoute, RichBlockNode, RichInlineNode } from '@tessera-ts/domain';
import { createAutosaveScheduler } from './autosave.js';
import { canonicalizeEditorDocument } from './draft-boundary.js';
import { currentPath, goTo, replaceRoute, routedLinkClick, subscribeRoutes, configureNavigation, firstPartyLink, hasPendingNavigation, retryNavigation, isDefaultEntry, routeGeneration } from './router.js';
import { WorkspaceActivityBar } from './workspace-activity-bar.js';
import { WORKSPACE_SECTIONS, MainView, ProjectContent, createSectionProviderController, sectionForPath, type SectionId, type SectionContext, type SectionProvider, type SectionProjection } from './workspace-sections.js';
import { WORKSPACE_KEY, decodeWorkspaceViewState, persistWorkspaceViewState, resolveWorkspaceTarget, type WorkspaceViewState } from './workspace-view-state.js';
import { workspaceGeometry, navigatorWidth } from './workspace-layout.js';
import { journalDateOf, journalFeed, ordinaryPages, sortedChildren, treeUnder } from './journal-views.js';
import { SESSION_KEY, decodeSession, encodeSession, filterSession } from './session.js';
import type { SessionPayload } from './session.js';
import { SETTINGS_KEY, decodeSettings, encodeSettings, nextZoom } from './settings.js';
import type { AppSettings } from './settings.js';
import { LAYOUT_KEY, decodeLayout, encodeLayout } from './layout.js';
import { DirectionalArrowIcon, CalendarIcon, DotsIcon, MagnifierIcon, PanelLeftIcon, PanelRightIcon } from './icons.js';
import { BlockContentView } from './block-content-view.js';
import { BasicBlockView, type BasicDescendants } from './basic-block-view.js';
import {blockActionState,planBlockAction,resolveBlockShortcut,isPageRedoShortcut,PAGE_REDO_SHORTCUT,isBlockNavigation,planBlockNavigation,blockNavigationPath,type BlockAction} from './block-actions.js';
import {KeyboardShortcutsDialog} from './keyboard-shortcuts-dialog.js';
import type {ShortcutContext,ShortcutScope} from './keyboard-shortcuts.js';
import {BlockActionScope,type BlockActionOptions} from './block-actions-menu.js';
import { DEFAULT_BASIC_BLOCK_STATE, readBasicBlockViews, persistBasicBlockViews, type BasicBlockState } from './basic-block-presentation.js';
import type { ContentWriteClaim } from './block-content-folding.js';
import { projectBlockContent, toggleContentFold, recoverRejectedContent, contentMutationKey } from './block-content-folding.js';
import { readSectionDisclosure, RichReadonlyView } from './rich-readonly-view.js';
import {useRichTableViews} from './rich-table-view-controls.js';
import { readerCaretAtPoint, type ReaderCaretHit } from './rich-readonly-caret.js';
import { readSectionDisclosurePreference, saveSectionDisclosurePreference, sectionDisclosureDocumentKey, sectionDocumentFingerprint, type SectionDisclosureSnapshot } from './section-disclosure-preferences.js';
import { DEFAULT_JOURNAL_DATE_FORMAT, JOURNAL_DATE_FORMATS, formatJournalDate, isJournalDateFormat } from './journal-date-format.js';
import type { JournalDateFormat } from './journal-date-format.js';
import './style.css';
import './journal-outline.css';
import { appendTab, journalPath, persistJournalTabState, readJournalTabState, resolveJournalTabs } from './journal-outline.js';
import {JournalPath} from './journal-gutter.js';
import {BlockTimestamps,JournalTabs,type JournalTab} from './journal-tabs.js';
import { createProjectProvider } from './project-provider.js';
import type { EventMetadata, ProjectFrame } from './project-provider.js';
import { ProjectTree, ProjectCatalog, ProjectOverview } from './project-tree.js';
import { JournalControls, ProjectJournal, EventRow } from './project-journal.js';
import { EventCard } from './event-card.js';
import { createProjectCapture } from './project-capture.js';
import { defaultJournalFilters, readProjectJournalView, persistProjectJournalView } from './project-journal-view-state.js';
import type { JournalFilters, ProjectJournalViewState } from './project-journal-view-state.js';

const client = createEditorClient();
type Block = EditorSnapshot['blocks'][number];
// TESSERA-CARET-JUMPS-TO-START: `offset` is the caret position the renderer is asked to place, in
// the block's logical plain-text space. It stays optional because not every focus request knows one
// (a keyboard activation onto the read-only surface has no point to claim) and inventing 0 here is
// exactly what put the caret at the start of the block under the user's fingers.
type Focus = { uuid: string; offset?: number | undefined; token: number };

// D5: zoom is renderer-owned view state, applied before first paint so a relaunched shell never
// flashes the default scale. Storage failures degrade silently to the neutral level.
// D6 (add-journal-date-display-format): the journal date display format ships along in the same
// v2 store and is read at the same moment — a relaunch paints titles in the stored format.
function readStoredSettings(): AppSettings | null {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw === null ? null : decodeSettings(JSON.parse(raw));
  } catch { return null; }
}
const initialSettings = readStoredSettings();
const initialZoom = initialSettings?.zoom ?? 1;
document.documentElement.style.zoom = String(initialZoom);

// D2 (fix-rich-save-boundary-and-layout): a graph-level document rejection must read as a
// distinct "save refused", not as the generic/graph-unavailable failure. The wire reason is
// preserved verbatim inside the user-language report so nothing actionable is dropped; any
// other failure text is passed through untouched (existing callers pin their own formatting).
function describeSaveError(raw: string): string {
  return raw.includes('Invalid rich block document')
    ? `Содержимое блока отклонено графом. Причина: ${raw.replace(/^Error:\s*/, '')} Черновик не потерян — исправьте содержимое и повторите сохранение.`
    : raw;
}

// D1 coalescing predicate: structurally-identical documents are "already saved" for the graph,
// so a redundant manual Ctrl+Enter stays a no-op transaction-wise.
const sameDocument = (a: unknown, b: unknown): boolean => {
  if (a === undefined || b === undefined) return false;
  if (a === b) return true;
  // TipTap omits default schema/content fields; explicit commit includes schema: 1. Compare
  // the validated domain values so an acknowledged empty leaf cannot leave a phantom draft.
  const left = richDocumentSchema.safeParse(a);
  const right = richDocumentSchema.safeParse(b);
  return left.success && right.success && JSON.stringify(left.data) === JSON.stringify(right.data);
};

function readWorkspace(): WorkspaceViewState | null {
  try { return decodeWorkspaceViewState(JSON.parse(localStorage.getItem(WORKSPACE_KEY) ?? 'null')); } catch { return null; }
}

function App({ providers = {} }: { providers?: Readonly<Partial<Record<SectionId, SectionProvider>>> }) {
  const state = useSyncExternalStore(client.subscribe, client.snapshot);
  // D4 (add-journal-and-pages-navigation): the address is the source of "what is open". The snapshot
  // of the store is the pathname string, so React never compares route objects.
  const path = useSyncExternalStore(subscribeRoutes, currentPath);
  const route = parseRoute(path);
  const workspace = useRef<WorkspaceViewState | null>(readWorkspace());
  const sectionRef = useRef<SectionId>(workspace.current?.activeSection ?? 'journal');
  const section = sectionForPath(path, sectionRef.current);
  sectionRef.current = section;
  const descriptor = WORKSPACE_SECTIONS.find(entry => entry.id === section)!;
  const SectionNavigator = descriptor.navigator;
  const SectionMain = route?.kind === 'settings' ? MainView : descriptor.main;
  const sidebarRef = useRef<HTMLElement | null>(null);
  const sectionWidths = useRef<Partial<Record<SectionId, number>>>({});
  const [viewport, setViewport] = useState({ width: window.innerWidth, zoom: initialZoom });
  const [overlayOpen, setOverlayOpen] = useState(window.innerWidth <= 760);
  const dragCleanup = useRef<() => void>(() => {});
  const composing = useRef(false);
  const compositionDone = useRef<(() => void)[]>([]);
  const captureEditor = useRef<ActiveEditorCapture | undefined>(undefined);
  const navigationHooks = useRef({ leave: async (_mode?: 'close') => {}, commit: (_target: string) => {}, error: (_error: unknown) => {} });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [queryBlocks, setQueryBlocks] = useState<string[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [calOffset, setCalOffset] = useState(0);
  // add-sidebar-resize S11: ёмкостная полоса месяцев. Единица месяца и горизонтальный хром панели
  // измеряются один раз после монтирования той же величиной, что задаёт и левый минимум (S5);
  // видимое число месяцев пересчитывается от живой ширины сайдбара при каждом рендере.
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [stripMetrics, setStripMetrics] = useState<{ unit: number; chrome: number } | null>(null);
  const [focus, setFocus] = useState<Focus>();
  const [selectedIds, setSelected] = useState<string[]>([]);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => {
    try { const value: unknown = JSON.parse(localStorage.getItem('tessera.collapsed') || '[]'); return new Set(Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []); } catch { return new Set(); }
  });
  const [foldedBlocks, setFoldedBlocks] = useState<Set<string>>(new Set());
  const [basicBlockViews, setBasicBlockViews] = useState<ReadonlyMap<string, BasicBlockState>>(new Map());
  useEffect(() => { if (ready && identity.current) persistBasicBlockViews(localStorage, identity.current.graphId, basicBlockViews); }, [ready, basicBlockViews]);
  const [maxBlock, setMaxBlock] = useState<string | undefined>();
  // refine-zoom-and-journal-pages J2: which feed entries the renderer has unfolded — pure view
  // state, default collapsed for every entry, never persisted and never a graph transaction.
  const [feedOpen, setFeedOpen] = useState<Set<string>>(new Set());
  // D4 (add-app-shell-nav-bar): the sidebar's visibility is a persisted layout preference, decoded
  // tolerantly so a corrupted store degrades to the default (open) instead of breaking the shell.
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    try { const raw = localStorage.getItem(LAYOUT_KEY); return raw === null ? true : decodeLayout(JSON.parse(raw)).sidebarOpen; } catch { return true; }
  });
  const searchFieldRef = useRef<HTMLInputElement | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [shortcutContext,setShortcutContext]=useState<ShortcutContext>();
  const shortcutOrigin=useRef<{context:ShortcutContext;element:HTMLElement|null;range:Range|null;backward:boolean}|undefined>(undefined);
  // D5: set when a creation on the pages branch resolved onto a journal day (the title was already
  // held by that date) — the branch keeps its address and explains the reuse instead of crossing over.
  const [namespaceNotice, setNamespaceNotice] = useState<{ date: string } | undefined>();
  // Unsaved rich documents (view state) per block until Ctrl+Enter/blur commits them.
  const pending = useRef(new Map<string, unknown>());
  const sectionPredecessors = useRef(new Map<string, unknown[]>());
  const [dirtyCount, setDirtyCount] = useState(0);
  const dirty = dirtyCount;
  const actions = useRef<Promise<unknown>>(Promise.resolve());
  const tablePreferenceControllers=useRef(new Map<string,TablePreferenceAcknowledger>());
  const registerTablePreferences=useCallback((uuid:string,acknowledge:TablePreferenceAcknowledger)=>{tablePreferenceControllers.current.set(uuid,acknowledge);return()=>{if(tablePreferenceControllers.current.get(uuid)===acknowledge)tablePreferenceControllers.current.delete(uuid);};},[]);
  // D1: last acknowledged document per block — an explicit save of content the autosave already
  // committed coalesces into zero extra transactions (the e2e pins revision delta == 1).
  const committed = useRef(new Map<string, unknown>());
  // D1: the unload guard stays armed only while a save was rejected; continuous autosave makes a
  // merely-pending draft safe to lose (the session store carries it back, design D3).
  const failedSave = useRef(false);
  const scrollRef = useRef(0);
  // add-app-shell-nav-bar D1: the scrollable document pane; session scroll tracking and restore point here.
  const mainPaneRef = useRef<HTMLElement | null>(null);
  const sessionActive = useRef(false);
  const sessionTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const autosaveTask = useRef<() => Promise<void>>(async () => {});
  // Mount-time listeners must reach the CURRENT render's session writers, never a stale closure.
  const sessionKick = useRef<() => void>(() => {});
  const sessionFlushNow = useRef<() => void>(() => {});
  const [, updateFeature] = useState(0);
  const identity = useRef<{ graphId: string } | undefined>(undefined);
  const recoveryOnly = useRef(new Set<string>());
  const storageFailure = useRef('');
  const [storageError, setStorageError] = useState('');
  const projectPreferences = useRef<ProjectJournalViewState | undefined>(undefined);
  const provider = useRef(createProjectProvider(client));
  const projectState = useSyncExternalStore(provider.current.subscribe, provider.current.snapshot);
  const semanticBases = useRef(new Map<string, Record<string, unknown>>());
  const acknowledgedMetadata = useRef(new Map<string, { observed: string[]; value: unknown }>());
  const semanticCompletions = useRef(new Map<string,()=>void>());
  const captures = useRef(createProjectCapture({
    identity: () => identity.current ? { ...identity.current, revision: client.snapshot().revision } : undefined,
    execute: request => client.executeWorkspace(request), refresh: async () => { await client.reload(); },
    persist: () => sessionFlushNow.current(), changed: () => { updateFeature(value => value + 1); setDirtyCount(pending.current.size); },
    error: value => { setError(describeSaveError(String(value))); failedSave.current = true; sessionFlushNow.current(); },
    recoverBody: uuid => { recoveryOnly.current.add(uuid); updateFeature(value => value + 1); },
    prepare: async request => {
      const base = semanticBases.current.get(request.operationId);
      if (['event.create','project.create','event.promote-block'].includes(request.command.kind)) return request;
      const value = request.command.kind.startsWith('project.')
        ? await client.workspaceQuery('workspace.projects.tree', { graphId: request.graphId })
        : await client.workspaceQuery('workspace.event', { graphId: request.graphId, uuid: request.command.uuid });
      const entity = 'nodes' in value ? value.nodes.find(node=>node.uuid===request.command.uuid) : 'event' in value ? value.event : undefined;
      if (!entity) throw new Error('RECOVERY_ONLY_OWNER_MISSING: Объект удалён. Изменение доступно для копирования.');
      // This command creates one new UUID and adds its relation; it replaces no observed value.
      // Resolve its revision after the body drain, preserving the frozen operation and payload.
      if(request.command.kind==='event.create-topic')return request.expectedRevision===value.revision?request:parseWorkspaceRequest({...request,expectedRevision:value.revision});
      if (!base) return request;
      for (const [key, expected] of Object.entries(base)) {
        const current = request.command.kind === 'event.task-set' && 'task' in entity ? Reflect.get(entity.task ?? {}, key) : Reflect.get(entity, key);
        if (stableJson(expected ?? null) !== stableJson(current ?? null)) {
          const own = acknowledgedMetadata.current.get(`${request.command.kind}/${request.command.uuid}/${key}`);
          if (Array.isArray(expected) || !own || !own.observed.includes(stableJson(expected ?? null)) || stableJson(own.value ?? null) !== stableJson(current ?? null)) throw new Error('Значение изменилось в графе. Проверьте текущие данные перед применением сохранённого изменения.');
        }
      }
      return request.expectedRevision === value.revision ? request : parseWorkspaceRequest({ ...request, expectedRevision: value.revision });
    },
    acknowledged: request => {
      const base = semanticBases.current.get(request.operationId);
      for (const [key, before] of Object.entries(base ?? {})) {
        const id = `${request.command.kind}/${request.command.uuid}/${key}`;
        const previous = acknowledgedMetadata.current.get(id);
        const observed = [...new Set([...(previous?.observed ?? []), stableJson(before ?? null)])].slice(-32);
        acknowledgedMetadata.current.set(id, { observed, value: Reflect.get(request.command, key) });
      }
      const complete=semanticCompletions.current.get(request.operationId);semanticCompletions.current.delete(request.operationId);complete?.();
    },
  }));
  const scopeProject = route?.kind === 'project-journal' ? route.uuid : route?.kind === 'project-event' ? route.projectUuid : undefined;
  const journalScopeKey = scopeProject ?? 'general';
  const journalFilters = projectPreferences.current?.scopes[journalScopeKey] ?? defaultJournalFilters();
  const frame = projectState.frame?.path === path ? projectState.frame : undefined;
  const initialSectionView = workspace.current?.sections[section];
  const restoreScroll = useRef<{ path: string; main: number; navigator: number } | undefined>(initialSectionView?.href === path ? { path, main: initialSectionView.mainScrollY, navigator: initialSectionView.navigatorScrollY } : undefined);
  useLayoutEffect(() => {
    const target = restoreScroll.current;
    if (!ready || !target || target.path !== path || (section === 'projects' && projectState.status !== 'unavailable' && (!frame || projectState.status !== 'ready'))) return;
    if (mainPaneRef.current) mainPaneRef.current.scrollTop = target.main;
    if (sidebarRef.current) sidebarRef.current.scrollTop = target.navigator;
    restoreScroll.current = undefined;
  }, [ready, path, section, frame, projectState.status]);
  const capture = captures.current.current();
  const projectAvailable = projectState.status === 'ready' || !!frame;
  const contextReadsReady = projectState.status === 'unavailable' || (projectState.status === 'ready' && frame?.revision === state.revision);
  useEffect(() => {
    if (!ready) return;
    const preferences = projectPreferences.current;
    if (scopeProject && preferences && !preferences.scopes[scopeProject]) {
      preferences.scopes[scopeProject] = journalFilters;
      if (!preferences.expanded.includes(scopeProject)) preferences.expanded.push(scopeProject);
      persistProjectJournalView(localStorage, preferences);
    }
    void provider.current.load(path, journalFilters, captures.current.current()?.touched ? captures.current.current()?.uuid : undefined);
    return () => provider.current.cancel();
  }, [ready, path, state.revision, stableJson(journalFilters), capture?.touched]);
  const autosave = useRef(createAutosaveScheduler({ delayMs: 700, run: () => autosaveTask.current() }));
  const zoomRef = useRef(initialZoom);
  const [dateFormat, setDateFormat] = useState<JournalDateFormat>(initialSettings?.journalDateFormat ?? DEFAULT_JOURNAL_DATE_FORMAT);
  const formatRef = useRef<JournalDateFormat>(dateFormat);
  function persistSettings() {
    // One v2 writer for the whole store (zoom + journalDateFormat), so no save path can rewrite
    // a live user back to the legacy shape.
    try { localStorage.setItem(SETTINGS_KEY, encodeSettings({ version: 2, zoom: zoomRef.current, journalDateFormat: formatRef.current })); } catch { /* settings persistence is optional */ }
  }
  function changeFormat(value: string) {
    if (!isJournalDateFormat(value)) return;
    setDateFormat(value); formatRef.current = value; persistSettings();
  }
  const dayAware = (entry: { content: string; journalDate?: string | undefined }): string =>
    entry.journalDate !== undefined ? formatJournalDate(entry.journalDate, dateFormat) : entry.content;
  function applyZoom(direction: -1 | 0 | 1) {
    zoomRef.current = nextZoom(zoomRef.current, direction);
    document.documentElement.style.zoom = String(zoomRef.current);
    dragCleanup.current(); setViewport({ width: window.innerWidth, zoom: zoomRef.current });
    persistSettings();
  }
  // D4/D6 (add-journal-and-pages-navigation): the address picks the open page and the two namespaces
  // never cross — a day route resolves by its canonical date, a page route by UUID, and a day UUID
  // under /pages/<uuid> is not that day. There is no "first page of the snapshot" fallback any more:
  // an address that resolves to nothing explains itself instead (see the not-found branch).
  const journalDays = state.pages.filter(entry => entry.journalDate !== undefined);
  const realPages = ordinaryPages(state.pages);
  const addressedDay = route?.kind === 'journal-day' ? journalDays.find(entry => entry.journalDate === route.date) : undefined;
  const addressedPage = route?.kind === 'page' ? realPages.find(entry => entry.uuid === route.uuid) : undefined;
  // A journal day addressed in the ordinary-page form stays a day: it is named in the explanation.
  const dayUnderPageAddress = route?.kind === 'page' && addressedPage === undefined
    ? journalDays.find(entry => entry.uuid === route.uuid)
    : undefined;
  const dayUnderPageDate = dayUnderPageAddress?.journalDate;
  const page = addressedDay ?? addressedPage;
  const [tabIds,setTabIds]=useState<readonly string[]>([]);
  const [soloId,setSoloId]=useState<string>();
  const journalIntent=useRef<{target:string;id?:string;remove?:string}|undefined>(undefined);
  const tabRequest=useRef(0);
  const cursorByDay=useRef(new Map<string,string>());
  const day=addressedDay?.journalDate;
  const solo=day&&soloId?state.blocks.find(b=>b.page===addressedDay?.uuid&&b.uuid===soloId):undefined;
  const activeTab=solo?.uuid??day;
  const tabs = useMemo(() => resolveJournalTabs(tabIds, state.pages, state.blocks), [state.pages, state.blocks, tabIds]);
  useLayoutEffect(()=>{
    if(!ready)return;
    const valid=tabs.map(t=>t.id);
    if(activeTab&&!valid.includes(activeTab))valid.push(activeTab);
    if(valid.length!==tabIds.length||valid.some((id,i)=>tabIds[i]!==id))setTabIds(valid);
    if(soloId&&!solo)setSoloId(undefined);
  },[ready,activeTab,soloId,solo,tabs,tabIds]);
  useLayoutEffect(() => {
    const graphId = identity.current?.graphId;
    if (ready && graphId) persistJournalTabState(localStorage, graphId, { ids: tabIds, active: activeTab });
  }, [ready, tabIds, activeTab]);

  function restoreJournalTabs(): string | undefined {
    const graphId = identity.current?.graphId;
    if (!graphId) return undefined;
    const saved = readJournalTabState(localStorage, graphId);
    if (!saved) return undefined;
    const snapshot = client.snapshot();
    const restored = resolveJournalTabs(saved.ids, snapshot.pages, snapshot.blocks);
    setTabIds(restored.map(tab => tab.id));

    const startupRoute = parseRoute(currentPath());
    if (!isDefaultEntry() || (startupRoute?.kind !== 'journal-day' && startupRoute?.kind !== 'journal-feed')) return undefined;
    const active = restored.find(tab => tab.id === saved.active);
    if (!active) {
      // The old URL may belong to a day the user closed while working in a solo tab.
      if (startupRoute.kind === 'journal-day' && !restored.some(tab => tab.id === startupRoute.date)) {
        replaceRoute({ kind: 'journal-feed' });
      }
      return undefined;
    }

    if (startupRoute.kind !== 'journal-day' || startupRoute.date !== active.date) {
      replaceRoute({ kind: 'journal-day', date: active.date });
    }
    if (active.id === active.date) return undefined;
    setSoloId(active.id);
    return active.id;
  }
  function activateTab(id:string|undefined,remove?:string){
    setTabIds(current=>{
      const retained=remove?current.filter(x=>x!==remove):current;
      return id?appendTab(retained,id):retained;
    });
    const block=id&&client.snapshot().blocks.find(b=>b.uuid===id);
    setSoloId(block?block.uuid:undefined);
    if(block)focusBlock(block.uuid);
    else endFocus();
    if(mainPaneRef.current)mainPaneRef.current.scrollTop=0;
  }
  async function chooseTab(tab:JournalTab,remove?:string){
    if(hasPendingNavigation())return;
    if(tab.id===activeTab&&!remove){if(solo)focusBlock(solo.uuid);return;}
    const request=++tabRequest.current;
    if(tab.date!==day){
      const target:AppRoute={kind:'journal-day',date:tab.date};
      journalIntent.current={target:hrefFor(target),id:tab.id,...(remove?{remove}:{})};
      navigateTo(target);
      return;
    }
    const intent=caretIntent.current;
    try{
      await navigationHooks.current.leave('close');
      if(request!==tabRequest.current||intent!==caretIntent.current||hasPendingNavigation()||currentPath()!==path)return;
      activateTab(tab.id,remove);
    }catch(error){navigationHooks.current.error(error);}
  }
  function closeTab(tab:JournalTab){
    if(tab.id!==activeTab){setTabIds(ids=>ids.filter(id=>id!==tab.id));return;}
    const next=tabs.find(t=>t.id===tab.date&&t.id!==tab.id)??tabs[tabs.indexOf(tab)-1]??tabs[tabs.indexOf(tab)+1];
    if(next){void chooseTab(next,tab.id);return;}
    journalIntent.current={target:hrefFor({kind:'journal-feed'}),remove:tab.id};
    navigateTo({kind:'journal-feed'});
  }
  const selectionBlocks = frame?.snapshot.blocks ?? state.blocks;
  const selected = useMemo(() => page?.journalDate
    ? selectedIds.filter(uuid => capture && (uuid === capture.body || uuid === capture.minutesBody || selectionBlocks.some(block => block.uuid === uuid && block.page === capture.uuid)))
    : selectedIds, [selectedIds, page?.journalDate, selectionBlocks, capture?.uuid, capture?.body, capture?.minutesBody]);
  const context: SectionContext = Object.freeze({ section, path, revision: state.revision, generation: routeGeneration(), ...(page ? { pageId: page.uuid } : {}), ...(focus && state.blocks.some(block => block.uuid === focus.uuid && block.page === page?.uuid) ? { blockId: focus.uuid } : {}) });
  const providerController = useRef(createSectionProviderController());
  const providerKey = JSON.stringify(context);
  const [providerResult, setProviderResult] = useState<{ key: string; projection: SectionProjection }>();
  const providerState: SectionProjection = section === 'projects' && !providers.projects
    ? frame ? { status: 'ready', nodes: frame.tree.nodes.map(node => ({ uuid: node.uuid, title: node.name })) }
      : projectState.status === 'error' ? { status: 'error', reason: projectState.error ?? 'Ошибка загрузки проектов' }
      : { status: projectState.status === 'unavailable' ? 'unavailable' : 'loading' }
    : providerResult?.key === providerKey ? providerResult.projection : { status: providers[section] ? 'loading' : 'unavailable' };
  useEffect(() => {
    let live = true;
    const controller = providerController.current;
    const request = controller.load(context, providers[section]);
    setProviderResult({ key: providerKey, projection: controller.snapshot()!.projection });
    void request.then(() => { if (live) setProviderResult({ key: providerKey, projection: controller.snapshot()!.projection }); });
    return () => { live = false; controller.cancel(); };
  }, [section, path, state.revision, context.generation, context.pageId, context.blockId, providers[section]]);

  // The identity the address actually resolved to. Only that may register an empty-day candidate or
  // move the calendar cursor, so a listing screen and a failed resolve stay inert (as before, when
  // neither the pages[0] fallback nor a listing counted as an explicit resolve).
  const addressedUuid = page?.uuid;
  const canonicalPage = page?.uuid ?? frame?.event?.uuid ?? (route?.kind === 'project' ? route.uuid : undefined);
  const pageBlocks = state.blocks.filter(b => b.page === canonicalPage);
  const children = (parent: string) => sortedChildren(parent, pageBlocks);
  const visible: { block: Block; depth: number }[] = [];
  if(solo)visible.push({block:solo,depth:0});
  else if (page) {
    const byUuid = new Map(pageBlocks.map(b => [b.uuid, b] as const));
    for (const node of treeUnder(page.uuid, pageBlocks, collapsed)) {
      const block = byUuid.get(node.uuid);
      if (block) visible.push({ block, depth: node.depth });
    }
  }
  const feed = journalFeed(state.pages, state.blocks);
  const routeIds=day&&!solo?journalPath(pageBlocks,focus?.uuid??cursorByDay.current.get(day)):[];
  const shownIds=new Set(visible.map(item=>item.block.uuid));
  const shownPath=routeIds.filter(id=>shownIds.has(id));
  useLayoutEffect(()=>{
    if(day&&focus&&pageBlocks.some(b=>b.uuid===focus.uuid)){
      cursorByDay.current.set(day,focus.uuid);
      if(solo&&focus.uuid!==solo.uuid)setSoloId(undefined);
    }
  },[day,focus,solo]);
  // refine-zoom-and-journal-pages J3: the «Раскрыть всё» control expands every entry at once and
  // reads «Свернуть всё» while everything stands open (Logseq's toggle affordance).
  const feedAllOpen = feed.length > 0 && feed.every(day => feedOpen.has(day.uuid));
  function toggleFeedAll() { setFeedOpen(feedAllOpen ? new Set() : new Set(feed.map(day => day.uuid))); }
  function toggleFeedEntry(uuid: string) { setFeedOpen(current => { const next = new Set(current); if (next.has(uuid)) next.delete(uuid); else next.add(uuid); return next; }); }

  function navigateTo(target: AppRoute) { goTo(target); }
  // D4 (add-app-shell-nav-bar): the visibility flip is persisted at the moment it happens, degrading
  // silently like every other storage write in this shell.
  function toggleSidebar() {
    if (geometry.overlay) { setOverlayOpen(open => !open); return; }
    setSidebarOpen(open => {
      const next = !open;
      try { localStorage.setItem(LAYOUT_KEY, encodeLayout({ version: 1, sidebarOpen: next })); } catch { /* quota/private-mode paths keep the session-local default */ }
      return next;
    });
  }
  // D6: the Search control reveals a hidden sidebar first — focusing a field that is sliding out of a
  // zero-width pane does nothing, so the focus lands after the slide has begun to open.
  function revealSearch() {
    if (!(descriptor.search || (section === 'projects' && projectAvailable))) return;
    if (geometry.overlay) setOverlayOpen(true);
    else if (!sidebarOpen) toggleSidebar();
    window.setTimeout(() => searchFieldRef.current?.focus(), 240);
  }
  // add-sidebar-resize S3/S4/S5: the boundary width is transient view state (the operator asked for
  // resizing, not remembering). Left clamp is measured from the calendar at drag start — its
  // min-content border box plus the panel's inner horizontal padding; right clamp is 70% of the
  // window. The synchronous `width:min-content` probe below happens inside one frame on pointerdown
  // and is restored before anything can paint.
  const SIDEBAR_DEFAULT_WIDTH = 268;
  const [sidebarWidth, setSidebarWidth] = useState<number | null>(null);
  const [sidebarResizing, setSidebarResizing] = useState(false);
  // S9: the root carries CSS `zoom`, so pointer clientX arrives in VISUAL pixels while the sidebar
  // width is a LAYOUT value that renders scaled by the zoom factor — applying it verbatim jumps the
  // boundary ×zoom away from the pointer. Every drag conversion divides by the live root zoom.
  function rootZoom(): number {
    const cs = getComputedStyle(document.documentElement) as CSSStyleDeclaration & { zoom?: string | number };
    const raw = typeof cs.zoom === 'number' ? cs.zoom : parseFloat(String(cs.zoom ?? ''));
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  }
  // S5/S11: собственная ширина одного месяца — однорамочный probe на сетке (repeat(7,1fr)
  // схлопывается свободно, поэтому собственную ширину даёт только такой probe; сам бокс-календарь
  // под flex-basis:0 на width не отвечает) плюс коробочные паддинги и рамки календаря. Одна и та
  // же величина задаёт и левый минимум перетаскивания («месяц виден полностью»), и порог полосы.
  function measureMonthUnit(): number | null {
    const cal = document.querySelector<HTMLElement>('.calendar');
    const grid = cal?.querySelector<HTMLElement>('.cal-grid');
    if (!cal || !grid) return null;
    const prevWidth = grid.style.width;
    grid.style.width = 'max-content';
    // rects scale with zoom, layout values do not — same division as the drag target.
    const natural = grid.getBoundingClientRect().width / rootZoom();
    grid.style.width = prevWidth;
    const cs = getComputedStyle(cal);
    return (
      natural +
      parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) +
      parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth)
    );
  }
  function measureSidebarMin(): number {
    const inner = document.querySelector<HTMLElement>('.sidebar-inner');
    const aside = document.querySelector<HTMLElement>('.sidebar');
    const unit = measureMonthUnit();
    if (!inner || !aside || unit === null) return 180;
    const cs = getComputedStyle(inner);
    const acs = getComputedStyle(aside);
    const pads = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const borders = parseFloat(acs.borderLeftWidth) + parseFloat(acs.borderRightWidth);
    return Math.ceil(pads + borders + unit);
  }
  function onResizerPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    if (!sidebarOpen) return;
    const zoom = rootZoom();
    const min = measureSidebarMin();
    // The cap is visual («70% окна»): divide so the RENDERED sidebar, not its layout value, fills it.
    const max = workspaceGeometry({ viewport: window.innerWidth, zoom, minimum: min }).maximum;
    const origin = sidebarRef.current?.getBoundingClientRect().left ?? 48 * zoom;
    dragCleanup.current();
    const handle = event.currentTarget;
    void handle.setPointerCapture(event.pointerId);
    document.body.classList.add('sidebar-resizing');
    setSidebarResizing(true);
    const apply = (clientX: number) => {
      const width = navigatorWidth({ clientX, origin, zoom, minimum: min, maximum: max });
      sectionWidths.current[section] = width; setSidebarWidth(width);
    };
    const onMove = (move: PointerEvent) => apply(move.clientX);
    const finish = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      document.body.classList.remove('sidebar-resizing');
      setSidebarResizing(false);
      if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    dragCleanup.current = finish;
  }
  // D6: a route is derived from the sort of page a command actually produced, never from the control
  // that was pressed — a create that resolved onto a journal day belongs under /journal/<date>.
  function routeOfPage(uuid: string | undefined): AppRoute | undefined {
    if (uuid === undefined) return undefined;
    const date = journalDateOf(client.snapshot().pages, uuid);
    return date !== undefined ? { kind: 'journal-day', date } : { kind: 'page', uuid };
  }
  function openResolved(uuid: string | undefined) {
    const target = routeOfPage(uuid);
    if (target === undefined) return;
    // D5: the creation form on the pages branch never crosses into the journal namespace. When the
    // title was already held by a journal day, `page.create` reused that day — the address stays put
    // and the reuse is explained with a link to the day's own address form.
    if (target.kind === 'journal-day' && route?.kind === 'pages-index') { setNamespaceNotice({ date: target.date }); return; }
    setNamespaceNotice(undefined);
    navigateTo(target);
  }
  // D2: the block whose editing pass is currently open. Written imperatively wherever the caret is
  // placed or dropped — an effect would already have moved it on before a queued settle could read
  // it, which would settle the block the user just clicked into.
  const editing = useRef<string | undefined>(undefined);
  // The counter of explicit caret placements by the person. A command reply's focus hint is only a
  // suggestion computed when the command was issued; while it was in flight the person may have placed
  // the caret somewhere else entirely, and a settle/cleanup started BY that very placement would then
  // yank the pass back (measured: activating a block while an empty neighbour settled moved the open
  // editor onto the neighbour with its stale offset). A hint that lost the race is dropped.
  const caretIntent = useRef(0);
  // Every change to which block holds the editing pass — opening one and closing one alike —
  // advances this counter. A deferred save-task tail closes the pass only when the counter still
  // matches what it saw when its gesture was queued; otherwise a commit confirmed several gestures
  // ago would kill the pass the person opened since (measured: Ctrl+Enter on one block, immediate
  // activation of the next, the late endFocus unmounted the new editor under the caret).
  const passGeneration = useRef(0);
  function focusBlock(uuid: string, offset?: number) {
    const previous = captureEditor.current;
    if (previous && previous.uuid !== uuid) previous.retainDisclosure();
    caretIntent.current += 1; passGeneration.current += 1; editing.current = uuid; setFocus({ uuid, offset, token: Date.now() + Math.random() });
  }
  function endFocus() {
    captureEditor.current?.retainDisclosure();
    editing.current = undefined; passGeneration.current += 1; setFocus(undefined);
  }
  // TESSERA-CARET-JUMPS-TO-START: the mount epoch of a block's live editor. Unmounting a mounted
  // editor throws away the caret the user is typing with, so the epoch moves only on a plain-text
  // content change this renderer did not cause itself (undo/redo, another client) — never on the
  // echo of its own autosave. `block.content` is the graph's stable projection of the block; the
  // rich document is not, and fingerprinting that made the epoch flap on every idle re-read, which
  // swallowed keystrokes (interior-edit measured caret 5 where 6 arrows were pressed).
  const editorEpochs = useRef(new Map<string, { content: string; epoch: number }>());
  const ownWrites = useRef(new Map<string, ContentWriteClaim>());
  const endingPasses = useRef(new Map<string, { document: unknown; generation: number }>());
  function visibleDraft(uuid: string): unknown {
    const document = pending.current.get(uuid);
    const ending = endingPasses.current.get(uuid);
    // A new editing pass starts from the canonical snapshot while an older pass ends.
    // Keep that older document in the single recovery carrier until acknowledgement.
    return ending && ending.document === document && ending.generation < passGeneration.current ? undefined : document;
  }
  function editorEpoch(block: Block): number {
    const previous = editorEpochs.current.get(block.uuid);
    // The claim is spent the moment its echo shows up, so an outside change that later reproduces
    // the same text (undo of our write, then redo) is still recognised as outside and remounts.
    const ours = ownWrites.current.get(block.uuid)?.content === block.content;
    if (ours) ownWrites.current.delete(block.uuid);
    const epoch = previous !== undefined && (previous.content === block.content || ours) ? previous.epoch : (previous?.epoch ?? 0) + 1;
    editorEpochs.current.set(block.uuid, { content: block.content, epoch });
    return epoch;
  }
  // D9: a protocol rejection or a stale-revision conflict belongs to the user; a cleanup the graph
  // itself refused (the block or day is already gone) stays in the quiet channel and must not arm
  // the failed-save guard.
  const graphStateRejections = [/not found/i, /Not a page/, /только страницу журнала/];
  function isQuietCleanupRejection(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) return false;
    if (Array.isArray((error as { issues?: unknown }).issues)) return false;
    const message = String((error as Error).message ?? error);
    return graphStateRejections.some(pattern => pattern.test(message));
  }
  async function settleEditing(): Promise<void> {
    const uuid = editing.current;
    if (uuid === undefined) return;
    await settleBlock(uuid);
    if (editing.current === uuid) editing.current = undefined;
  }
  async function settleBlock(uuid: string | undefined, explicitDocument?: unknown): Promise<void> {
    if (uuid === undefined) return;
    if (recoveryOnly.current.has(uuid)) return;
    if (!await captures.current.ensureBody(uuid)) { pending.current.delete(uuid); sectionPredecessors.current.delete(uuid); setDirtyCount(pending.current.size); return; }
    await saveSectionPredecessors(uuid);
    // The draft may already be gone from `pending` because the autosave took it — the final document
    // still travels, so an erased block settles even after the background save finished (tasks 1.6).
    // An explicit document outranks both refs: the Escape path must settle a freshly inserted
    // empty block whose content never entered `pending` or `committed` at all (add-block-structure-keys D2).
    const acknowledged = savedBlockDocument(client.snapshot().blocks.find(block => block.uuid === uuid));
    const cached = committed.current.get(uuid);
    const document = explicitDocument ?? pending.current.get(uuid) ?? (sameDocument(cached, acknowledged) ? cached : undefined);
    if (document === undefined) return;
    // D8: an empty ending always travels as a settle — even when the autosave already acknowledged the
    // same empty document, because removing the leaf is the point. A non-empty ending keeps the old
    // coalescing rule, so walking past a block that is already saved costs no transaction.
    const emptied = projectPlain(document).trim().length === 0 && !hasRichTableContent(document);
    if (!emptied && sameDocument(acknowledged, document)) {
      if (sameDocument(pending.current.get(uuid), document)) pending.current.delete(uuid);
      setDirtyCount(pending.current.size);await acknowledgeTablePreferences(uuid);return;
    }
    const writeClaim: ContentWriteClaim = { content: projectPlain(document) };
    ownWrites.current.set(uuid, writeClaim);
    const ending = { document, generation: passGeneration.current };
    endingPasses.current.set(uuid, ending);
    try {
      const reply = await client.execute(emptied ? { kind: 'block.content.settle', uuid, document } : { kind: 'block.content.set', uuid, document });
      // Explicit endings canonicalize a fresh object. Clear only acknowledged content, while
      // retaining any different draft entered before this response arrived.
      if (sameDocument(pending.current.get(uuid), document)) pending.current.delete(uuid);
      setDirtyCount(pending.current.size);
      if (reply.snapshot.blocks.some(block => block.uuid === uuid)) committed.current.set(uuid, document);
      else committed.current.delete(uuid);
      await acknowledgeTablePreferences(uuid);
    } catch (error) {
      // A rejected pass ending must remain recoverable in a read-only preview. An in-flight
      // earlier save cannot replace newer user input already queued for the same block.
      recoverRejectedContent(pending.current, ownWrites.current, uuid, document, writeClaim);
      setDirtyCount(pending.current.size);
      if (!isQuietCleanupRejection(error)) throw error;
    } finally {
      if (endingPasses.current.get(uuid) === ending) endingPasses.current.delete(uuid);
    }
  }
  // The uuid is captured at call time: by the time the serial action queue runs, the caret may have
  // moved to another block and the ref would name the wrong one.
  function endEditing() {
    const uuid = editing.current;
    if (uuid === undefined) return;
    if(captureEditor.current?.uuid===uuid)captureEditor.current();
    editing.current = undefined;
    void task(() => settleBlock(uuid));
  }
  // `keep` is the periodic autosave: it writes documents and removes nothing. `leave` terminates the
  // open editing pass through settle BEFORE the command that changes the open page (D2).
  async function commitAll(mode: 'keep' | 'leave' = 'keep') {
    if (mode === 'leave') await settleEditing();
    for (const uuid of [...pending.current.keys()]) {
      if (recoveryOnly.current.has(uuid)) continue;
      if (!await captures.current.ensureBody(uuid)) { pending.current.delete(uuid); sectionPredecessors.current.delete(uuid); continue; }
      await saveSectionPredecessors(uuid);
      const document = pending.current.get(uuid);
      if (document !== undefined) await saveDraftDocument(uuid, document);
    }
  }
  async function saveDraftDocument(uuid: string, document: unknown) {
    ownWrites.current.set(uuid, { content: projectPlain(document) });
    await client.execute({ kind: 'block.content.set', uuid, document });
    if (pending.current.get(uuid) === document) pending.current.delete(uuid);
    committed.current.set(uuid, document);
    setDirtyCount(pending.current.size);
    await acknowledgeTablePreferences(uuid);
  }
  async function acknowledgeTablePreferences(uuid:string,acknowledge=tablePreferenceControllers.current.get(uuid)){
    const block=client.snapshot().blocks.find(block=>block.uuid===uuid);if(!acknowledge||!block)return;
    try{await acknowledge(savedBlockDocument(block),pending.current.has(uuid));}catch{/* Personal presentation cannot reject or roll back an accepted graph commit. */}
  }
  async function prepareTableAction(uuid: string,stage2Sort=false): Promise<boolean> {
    const generation = passGeneration.current;
    if(stage2Sort){
      // A clean sort needs the existing action barrier, not another capture/save
      // of an already acknowledged editor. Dirty predecessors still use flush.
      await actions.current;
      if(editing.current!==uuid||passGeneration.current!==generation)return false;
      if(!failedSave.current&&pending.current.size===0&&sectionPredecessors.current.size===0&&captures.current.active().length===0)return true;
    }
    await task(async () => { await flush('keep'); }, true);
    return editing.current === uuid && passGeneration.current === generation;
  }
  function rememberSectionPredecessor(uuid: string) {
    const document = pending.current.get(uuid);
    if (document === undefined) return;
    const queue = sectionPredecessors.current.get(uuid) ?? [];
    if (!sameDocument(queue.at(-1), document)) queue.push(document);
    sectionPredecessors.current.set(uuid, queue);
  }
  async function saveSectionPredecessors(uuid: string, through?: unknown) {
    // Take each history checkpoint before the following section draft, even from an autosave
    // task queued before the insertion. A rejected checkpoint stays available for the same retry.
    for (;;) {
      const queue = sectionPredecessors.current.get(uuid);
      if (!queue?.length || (through !== undefined && !queue.includes(through))) return;
      const document = queue[0];
      const acknowledged = savedBlockDocument(client.snapshot().blocks.find(block => block.uuid === uuid));
      if (!sameDocument(acknowledged, document)) await saveDraftDocument(uuid, document);
      if (sectionPredecessors.current.get(uuid) === queue && queue[0] === document) {
        queue.shift();
        if (!queue.length) sectionPredecessors.current.delete(uuid);
      }
      if (document === through) return;
    }
  }
  async function flush(mode: 'keep' | 'leave' = 'keep') {const preferences=[...tablePreferenceControllers.current];await captures.current.drainCreations();await commitAll(mode);await captures.current.drain();for(const[uuid,acknowledge]of preferences)await acknowledgeTablePreferences(uuid,acknowledge);}
  function draft(blockId: string, document: unknown) {
    const canonical = isCanonicalRichTableDocument(document)?document:canonicalizeEditorDocument(document);
    const queue = sectionPredecessors.current.get(blockId);
    if (queue?.length) {
      const acknowledged = savedBlockDocument(client.snapshot().blocks.find(block => block.uuid === blockId));
      const restored = sameDocument(acknowledged, canonical) ? 0 : queue.findLastIndex(value => sameDocument(value, canonical));
      // A restored predecessor is now the pending draft. Saving it as a checkpoint too would
      // reintroduce an already undone section into graph history.
      if (restored >= 0) queue.splice(restored);
      if (!queue.length) sectionPredecessors.current.delete(blockId);
    }
    pending.current.set(blockId, canonical);
    setDirtyCount(pending.current.size);
    captures.current.touchBody(blockId);
    autosave.current.kick();
    syncSessionMirror();
    captures.current.current() ? persistSessionImmediate() : scheduleSessionPersist();
  }
  function hasActiveDraft(uuid: string | undefined) {
    return uuid !== undefined && editing.current === uuid && pending.current.has(uuid);
  }
  function undoActiveDraft(uuid: string | undefined) {
    const editor = captureEditor.current;
    return hasActiveDraft(uuid) && editor !== undefined && editor.uuid === uuid && editor.undoDraft();
  }
  function task(action: () => Promise<void>, propagate = false, automatic = false) {
    const job = actions.current.then(async () => { if (automatic && failedSave.current) return; setBusy(true); try { await action(); setError(''); failedSave.current = false; } catch (e) { setError(describeSaveError(e instanceof Error ? e.message : 'Не удалось сохранить')); failedSave.current = true; if (propagate) throw e; } finally { setBusy(false); } });
    actions.current = job.catch(() => {}); return job;
  }
  function command(command: EditorCommand, after?: (reply: EditorReply) => void, mode: 'keep' | 'leave' = 'keep') {
    // The intent watermark is taken when the gesture asks for the command, NOT when the queued action
    // eventually runs: the save queue can hold the task across a whole later placement, and reading it
    // late made the stale reply.focus win over the person's click (measured pass steal).
    const intentAtIssue = caretIntent.current;
    void task(async () => {
      await flush(mode);
      const reply = await client.execute(command);
      if (reply.focus && reply.snapshot.blocks.some(b => b.uuid === reply.focus)) {
        // A hint issued before the person's latest explicit caret placement is stale — see caretIntent.
        if (intentAtIssue === caretIntent.current) {
          const target = reply.snapshot.blocks.find(b => b.uuid === reply.focus)!;
          const expand = new Set(collapsed); let parent = target.parent;
          for (let i = 0; i < reply.snapshot.blocks.length; i++) { expand.delete(parent); const ancestor = reply.snapshot.blocks.find(b => b.uuid === parent); if (!ancestor) break; parent = ancestor.parent; }
          setCollapsed(expand);
          focusBlock(reply.focus, reply.offset);
        }
      }
      after?.(reply);
    });
  }
  function commitRich(blockId: string, document: unknown) {
    const canonical = canonicalizeEditorDocument(document);
    const sectionBoundary = sectionPredecessors.current.get(blockId)?.at(-1);
    // Captured when the key went down; by the time the queued tail runs the person may have opened
    // a pass elsewhere — that newer pass must survive this commit's bookkeeping.
    const generationAtCommit = passGeneration.current;
    if (projectPlain(canonical).trim().length === 0 && !hasRichTableContent(canonical)) {
      // D8: an empty result bypasses the coalescing below — the settle must go out even when the
      // autosave already acknowledged the same empty document, because removing the leaf is the point.
      if (editing.current === blockId) editing.current = undefined;
      void task(async () => { await settleBlock(blockId, canonical); if (generationAtCommit === passGeneration.current) endFocus(); });
      return;
    }
    const acknowledged = savedBlockDocument(client.snapshot().blocks.find(block => block.uuid === blockId));
    if (sectionBoundary === undefined && sameDocument(acknowledged, canonical)) {
      // Autosave (or an earlier explicit save) already acknowledged this exact content; the
      // manual path closes the editing pass without advancing the graph a second time.
      if (sameDocument(pending.current.get(blockId), canonical)) pending.current.delete(blockId);
      setDirtyCount(pending.current.size); endFocus(); return;
    }
    void task(async () => {
      if (!await captures.current.ensureBody(blockId)) return;
      if (sectionBoundary !== undefined) await saveSectionPredecessors(blockId, sectionBoundary);
      ownWrites.current.set(blockId, { content: projectPlain(canonical) });
      await client.execute({ kind: 'block.content.set', uuid: blockId, document: canonical });
      if (sameDocument(pending.current.get(blockId), canonical)) pending.current.delete(blockId);
      setDirtyCount(pending.current.size);
      committed.current.set(blockId, canonical);
      if (generationAtCommit === passGeneration.current) endFocus();
    });
  }
  // Block actions share the serialized flush and semantic history boundary.
  function blockActions(block:Block,root:string,source:EditorSnapshot=state):BlockActionOptions{
    // The root is already explicit; the queued action validates it against the latest worker
    // snapshot. A background project projection or autosave must not swallow a user's gesture.
    return {...blockActionState(source.blocks,block.uuid,root),canUndo:source.canUndo||hasActiveDraft(block.uuid),disabled:!ready||!!(capture&&!capture.confirmed),onAction:(action:BlockAction)=>{
      if(action==='undo'&&undoActiveDraft(block.uuid))return Promise.resolve();
      const intentAtIssue=caretIntent.current;
      const passAtIssue=passGeneration.current;
      const work=task(async()=>{
        if(isBlockNavigation(action)){
          if(composing.current||hasPendingNavigation()||intentAtIssue!==caretIntent.current||currentPath()!==path)return;
          const planned=planBlockNavigation(action,client.snapshot().blocks,block.uuid,root);if(!planned)return;
          await flush('leave');
          const ancestors=blockNavigationPath(client.snapshot().blocks,planned.uuid,root);
          if(!ancestors||intentAtIssue!==caretIntent.current||currentPath()!==path||hasPendingNavigation())return;
          setCollapsed(current=>{const next=new Set(current);for(const uuid of ancestors)next.delete(uuid);return next;});
          setMaxBlock(current=>current?planned.uuid:undefined);focusBlock(planned.uuid,0);
          const placed=caretIntent.current;requestAnimationFrame(()=>{if(placed===caretIntent.current)document.querySelector<HTMLElement>(`[data-testid="block-row"][data-uuid="${planned.uuid}"]`)?.scrollIntoView({block:'nearest'});});
          return;
        }
        await flush('keep');
        const before=client.snapshot(),planned=planBlockAction(action,before.blocks,block.uuid,root);if(!planned)return;
        const reply=await client.execute(planned);
        if(action==='delete'){
          const live=new Set(reply.snapshot.blocks.map(b=>b.uuid)),removed=new Set(before.blocks.filter(b=>!live.has(b.uuid)).map(b=>b.uuid));
          for(const uuid of removed){pending.current.delete(uuid);sectionPredecessors.current.delete(uuid);committed.current.delete(uuid);ownWrites.current.delete(uuid);endingPasses.current.delete(uuid);}
          setDirtyCount(pending.current.size);
          if(editing.current&&removed.has(editing.current)){editing.current=undefined;captureEditor.current=undefined;}
          if(intentAtIssue===caretIntent.current){const old=treeUnder(root,before.blocks,collapsed),next=treeUnder(root,reply.snapshot.blocks,collapsed),index=old.findIndex(b=>b.uuid===block.uuid),neighbor=next[Math.min(Math.max(index,0),next.length-1)];if(neighbor)focusBlock(neighbor.uuid);else{endFocus();requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.document>.add-block,.block-list>.add-block')?.focus());}}
        }else if(reply.focus&&intentAtIssue===caretIntent.current&&reply.snapshot.blocks.some(b=>b.uuid===reply.focus)){
          const target=reply.snapshot.blocks.find(b=>b.uuid===reply.focus)!;setCollapsed(current=>{const next=new Set(current);let parent=target.parent;for(let i=0;i<reply.snapshot.blocks.length;i++){next.delete(parent);const ancestor=reply.snapshot.blocks.find(b=>b.uuid===parent);if(!ancestor)break;parent=ancestor.parent;}return next;});focusBlock(reply.focus,reply.offset);
        }
        if(action==='undo'){
          setSelected([]);
          if(editing.current===block.uuid && passAtIssue===passGeneration.current &&
              intentAtIssue===caretIntent.current && !pending.current.has(block.uuid)){
            const previous=savedBlockDocument(before.blocks.find(candidate=>candidate.uuid===block.uuid));
            const restored=savedBlockDocument(reply.snapshot.blocks.find(candidate=>candidate.uuid===block.uuid));
            if(previous!==undefined && restored!==undefined && !sameDocument(previous,restored))endFocus();
          }
        }
      },true);
      return work.catch((error:unknown)=>{if(isBlockNavigation(action)&&(intentAtIssue!==caretIntent.current||currentPath()!==path||hasPendingNavigation()))return;throw error;});
    }};
  }
  function escapeEmptyPass(block: Block, liveDocument: unknown) {
    const generationAtEscape = passGeneration.current;
    const canonical = canonicalizeEditorDocument(liveDocument);
    if (editing.current === block.uuid) editing.current = undefined;
    void task(async () => { await settleBlock(block.uuid, canonical); if (generationAtEscape === passGeneration.current) endFocus(); });
  }
  function toIso(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
  /** Signed month distance from the current month, i.e. the calendar offset that shows `iso`. */
  function monthOffsetFromToday(iso: string): number {
    const base = new Date();
    const target = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, 1);
    return (target.getFullYear() - base.getFullYear()) * 12 + target.getMonth() - base.getMonth();
  }
  function openJournal(date: Date) {
    const iso = toIso(date);
    // D1/D2 (add-journal-date-display-format): only the canonical date travels to the graph —
    // titles are auto-generated ISO and every on-screen form derives from journalDate + setting.
    // D7: the click itself moves the cursor onto the month of the day it opened — «Сегодня» can be pressed
    // while the calendar browses elsewhere, and re-opening the already open day has no resolve transition
    // for the effect below to react to.
    setCalOffset(monthOffsetFromToday(iso));
    if(iso===day&&solo){void chooseTab({id:iso,date:iso,label:iso});return;}
    // D2: leaving the current page settles the open editing pass before this command runs.
    command({ kind: 'journal.open', date: iso }, reply => { if (reply.focus) navigateTo({ kind: 'journal-day', date: iso }); }, 'leave');
  }
  const now = new Date();
  const calCursor = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
  const todayIso = toIso(now);
  // S11: каждый бокс полосы строит матрицу дней того же вида, что и прежний единственный
  // календарь; видимые сдвиги задаёт ёмкость — 1 → [base], 2 → [base, base+1],
  // 3 → [base−1, base, base+1] — а порог считает ту же единицу месяца, что и минимум S5.
  const calDaysFor = (year: number, month: number): (Date | undefined)[] => {
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: firstWeekday + daysInMonth }, (_, i) => i < firstWeekday ? undefined : new Date(year, month, i - firstWeekday + 1));
  };
  const CAL_GAP = 8;
  const minimumWidth = section === 'journal' && stripMetrics ? Math.ceil(stripMetrics.unit + stripMetrics.chrome) : 180;
  const geometry = workspaceGeometry({ viewport: viewport.width, zoom: viewport.zoom, minimum: minimumWidth });
  const sidebarVisible = geometry.overlay ? overlayOpen : sidebarOpen;
  const sidebarLayoutWidth = geometry.overlay ? Math.min(sidebarWidth ?? SIDEBAR_DEFAULT_WIDTH, geometry.overlayWidth) : Math.max(minimumWidth, Math.min(sidebarWidth ?? SIDEBAR_DEFAULT_WIDTH, geometry.maximum));
  const calCapacity = (() => {
    if (!stripMetrics) return 1;
    const avail = sidebarLayoutWidth - stripMetrics.chrome;
    return Math.max(1, Math.min(3, Math.floor((avail + CAL_GAP) / (stripMetrics.unit + CAL_GAP))));
  })();
  const calShifts = calCapacity >= 3 ? [-1, 0, 1] : calCapacity === 2 ? [0, 1] : [0];
  useEffect(() => {
    void (async () => {
      await client.reload();
      try { const value = await client.workspaceIdentity(); identity.current = { graphId: value.graphId }; projectPreferences.current = readProjectJournalView(localStorage, value.graphId); setBasicBlockViews(readBasicBlockViews(localStorage, value.graphId)); }
      catch (value) { if (!/UNKNOWN_QUERY|unsupported graph capability/i.test(String(value))) setError(String(value)); }
      await applySession(); setReady(true);
    })().catch(e => setError(String(e)));
    // D2/D4 (add-journal-and-pages-navigation): every address change settles the editing pass that is
    // still open, including a change that came from history and therefore has no command of its own
    // to flush through. The queued job captures the currently edited block before React re-renders.
    const detachNavigation = configureNavigation({ leave: () => navigationHooks.current.leave(), commit: target => navigationHooks.current.commit(target), error: error => navigationHooks.current.error(error) });
    // D1: only an acknowledged-save failure justifies holding the host back; continuous autosave
    // plus the D3 session store make a merely-pending draft recoverable without a native prompt.
    const unload = (event: BeforeUnloadEvent) => { if (failedSave.current && pending.current.size) { event.preventDefault(); event.returnValue = ''; } };
    // D3: keep the stored session round-trip verified on the synchronous pagehide write — a
    // quota overflow must degrade visibly (flag for diagnostics), never silently claim one-to-one.
    const flushSessionOnHide = () => { sessionFlushNow.current(); };
    // D3 + add-app-shell-nav-bar D1: the main pane owns scrolling since the shell locked itself to the
    // viewport, so the session's scroll offset tracks the pane, not the window (which never scrolls).
    const trackScroll = () => { scrollRef.current = mainPaneRef.current?.scrollTop ?? 0; sessionKick.current(); };
    window.addEventListener('beforeunload', unload);
    window.addEventListener('pagehide', flushSessionOnHide); mainPaneRef.current?.addEventListener('scroll', trackScroll, { passive: true });
    const poll = setInterval(() => { if (!pending.current.size) void client.reload().catch(e => setError(String(e))); }, 2000);
    return () => { clearInterval(poll); detachNavigation(); window.removeEventListener('beforeunload', unload); window.removeEventListener('pagehide', flushSessionOnHide); mainPaneRef.current?.removeEventListener('scroll', trackScroll); };
  }, []);
  // add-block-structure-keys §7/D5: a primary click on any non-focusable place inside the app
  // withdraws focus from the TipTap surface as a targetless focusout — the same event class as
  // the window deactivation M13 exempts, so the pass survived it in a caretless limbo while the
  // held-focus mirror kept painting focus styles on an unfocused surface. The exit attaches to
  // the pointer instead: capture-phase pointerdown outside the edited block's wrap ends the pass
  // through the ordinary commit-loss path BEFORE the browser moves focus. Menu row and buttons
  // live inside the wrap and keep the pass (standing pins); an application switch involves no
  // pointerdown at all, so the held-focus contract stays untouched.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || editing.current === undefined) return;
      if(event.target instanceof Element&&event.target.closest('[data-rich-table-view-controls][data-table-owner-block]')?.getAttribute('data-table-owner-block')===editing.current)return;
      // A presentation-only resize must not settle an unrelated active draft or move its caret.
      if (event.target instanceof Element && event.target.closest('[data-basic-resize]')) return;
      if (event.target instanceof Element && event.target.closest('[data-shortcut-help]')) return;
      // A menu in another block must open before any automatic editor collapses. Otherwise
      // pointerdown moves that menu's trigger away before pointerup and the click is lost.
      if (event.target instanceof Element && event.target.closest('.block-actions-trigger,.block-actions-menu,.journal-gutter,.journal-tabs')) return;
      if (event.target instanceof Element && event.target.closest('[data-page-undo]')) return;
      if (firstPartyLink(event) || (event.target instanceof Element && event.target.closest('[data-workspace-history]'))) { event.preventDefault(); return; }
      if (composing.current || hasPendingNavigation()) return;
      const surface = document.querySelector('.rich-block[contenteditable="true"]');
      if (!(surface instanceof Element)) return;
      const wrap = surface.closest('.rich-block-wrap');
      if (wrap && event.target instanceof Node && wrap.contains(event.target)) return;
      endEditing();
      endFocus();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, []);
  // S11: единица месяца и хром панели читаются один раз после монтирования (probe внутри одного
  // кадра, никогда не отрисовывается); дальше ёмкость живёт от ширины сайдбара в рендере.
  useLayoutEffect(() => {
    const inner = document.querySelector<HTMLElement>('.sidebar-inner');
    const aside = document.querySelector<HTMLElement>('.sidebar');
    const unit = measureMonthUnit();
    if (!inner || !aside || unit === null) return;
    const ics = getComputedStyle(inner);
    const acs = getComputedStyle(aside);
    setStripMetrics({
      unit,
      chrome: parseFloat(ics.paddingLeft) + parseFloat(ics.paddingRight) +
        parseFloat(acs.borderLeftWidth) + parseFloat(acs.borderRightWidth),
    });
  }, [section, viewport]);
  // D5: the renderer is the single zoom owner in both shells — Ctrl+wheel (Chromium does not
  // self-apply it as CSS zoom under this shell, measured in the red phase), the documented
  // keyboard accelerators, and the desktop menu intents all funnel through applyZoom.
  // refine-zoom-and-journal-pages Z3: wheel deltas accumulate instead of firing a full 0.1 step
  // per event — a classic notch (120 units) stays exactly one step, while the micro-deltas of a
  // trackpad glide compose into smooth motion instead of slamming into the clamp.
  const WHEEL_TICK = 120;
  useEffect(() => {
    let wheelAccum = 0;
    const onWheel = (event: WheelEvent) => { if (!event.ctrlKey || event.deltaY === 0) return; event.preventDefault(); const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY; wheelAccum = Math.max(-360, Math.min(360, wheelAccum + delta)); const ticks = Math.trunc(wheelAccum / WHEEL_TICK); if (ticks !== 0) { wheelAccum -= ticks * WHEEL_TICK; applyZoom(ticks > 0 ? -1 : 1); } };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.key === '=' || event.key === '+') { event.preventDefault(); applyZoom(1); }
      else if (event.key === '-' || event.key === '_') { event.preventDefault(); applyZoom(-1); }
      else if (event.key === '0') { event.preventDefault(); applyZoom(0); }
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('wheel', onWheel); window.removeEventListener('keydown', onKeyDown); };
  }, []);
  // D3 session store plumbing: the mirror is refreshed explicitly before every write (and on
  // each render for view-state edits). Reading the refs only at render time is not enough —
  // React bails out between keystrokes whose dirtyCount matches, which would persist a stale
  // draft snapshot.
  const sessionMirror = useRef<SessionPayload>({ version: 1, pageId: null, collapsed: [], selected: [], maxBlock: null, scrollY: 0, focus: null, drafts: [] });
  function syncSessionMirror() {
    sessionMirror.current = {
      version: 1,
      pageId: page?.uuid ?? null,
      collapsed: [...collapsed],
      foldedBlocks: [...foldedBlocks],
      selected,
      maxBlock: maxBlock ?? null,
      scrollY: scrollRef.current,
      // The session codec pins a numeric offset, so a focus request that never claimed a position
      // stores the neutral one; restoring it places the caret where the mount puts it, as before.
      focus: focus ? { uuid: focus.uuid, offset: focus.offset ?? 0 } : null,
      // The store is a persistence boundary: only schema-valid documents may enter it. A live
      // TipTap draft is unvalidated view data (§2 defect: one transient shape written by a
      // pagehide flush came back as a synchronously thrown prop at the editor mount and killed
      // the React tree on restore). Invalid drafts are skipped for storage only — pending keeps
      // them, and the next keystroke mirrors a valid snapshot again.
      drafts: [...pending.current].filter(([, document]) => isCanonicalRichTableDocument(document)||richDocumentSchema.safeParse(document).success).map(([uuid, document]) => ({ uuid, document })),
      ...(captures.current.operations().length ? { pendingWorkspaceOperations: captures.current.operations() } : {}),
      ...(recoveryOnly.current.size ? { recoveryDraftUuids: [...recoveryOnly.current] } : {}),
    };
  }
  syncSessionMirror();
  function writeSession(payload: SessionPayload) { try { localStorage.setItem(SESSION_KEY, encodeSession(payload)); } catch { if (captures.current.operations().length || capture) sessionStorageFailed(); } }
  function sessionStorageFailed() { storageFailure.current = 'Хранилище черновика недоступно. Последний текст остаётся здесь — сохраните или скопируйте его.'; setStorageError(storageFailure.current); }
  function persistSession() { syncSessionMirror(); writeSession(sessionMirror.current); }
  // D3: the synchronous pagehide write keeps its round-trip verified — quota overflow must
  // degrade visibly (diagnostic flag), never silently claim a one-to-one restore.
  function persistSessionImmediate() {
    syncSessionMirror();
    const encoded = encodeSession(sessionMirror.current);
    try {
      localStorage.setItem(SESSION_KEY, encoded);
      if (localStorage.getItem(SESSION_KEY) !== encoded) { Reflect.set(window, '__tesseraSessionDegraded', 'round-trip-mismatch'); if (captures.current.operations().length || capture) sessionStorageFailed(); }
    } catch { Reflect.set(window, '__tesseraSessionDegraded', 'storage-unavailable'); if (captures.current.operations().length || capture) sessionStorageFailed(); }
  }
  function scheduleSessionPersist() {
    if (!sessionActive.current) return;
    if (sessionTimer.current) clearTimeout(sessionTimer.current);
    sessionTimer.current = setTimeout(persistSession, 300);
  }
  async function applySession() {
    let parsed: unknown;
    try { const raw = localStorage.getItem(SESSION_KEY); parsed = raw === null ? undefined : JSON.parse(raw); } catch { parsed = undefined; }
    const decoded = parsed === undefined ? null : decodeSession(parsed);
    let snap = client.snapshot();
    let live = { pages: new Set(snap.pages.map(p => p.uuid)), blocks: new Set(snap.blocks.map(b => b.uuid)) };
    sessionActive.current = true;
    if (isDefaultEntry() && workspace.current) {
      const remembered = workspace.current;
      const target = parseRoute(resolveWorkspaceTarget(remembered.activeSection, remembered.sections[remembered.activeSection]?.href, snap.pages));
      if (target) replaceRoute(target);
    }
    if (!decoded) {
      const restoredSolo = restoreJournalTabs();
      if (restoredSolo) focusBlock(restoredSolo);
      return;
    }
    const context = identity.current;
    const preliminary = filterSession(decoded, live, context);
    for (const entry of preliminary.drafts) { const canonical = canonicalizeEditorDocument(entry.document); if (richDocumentSchema.safeParse(canonical).success) pending.current.set(entry.uuid, canonical); }
    for (const uuid of preliminary.recoveryDraftUuids ?? []) recoveryOnly.current.add(uuid);
    const outcomes = context ? await captures.current.restore(decoded.pendingWorkspaceOperations ?? [], context.graphId) : undefined;
    // A failed startup replay remains copyable; it must not trap every later transition.
    const restoredOperationIds = new Set<string>();
    for (const raw of decoded.pendingWorkspaceOperations ?? []) {
      try { restoredOperationIds.add(parseWorkspaceRequest(raw).operationId); } catch { /* restore already rejects malformed requests */ }
    }
    for (const request of captures.current.operations()) {
      if (!context || request.graphId !== context.graphId || request.command.kind !== 'event.create' || !restoredOperationIds.has(request.operationId) || captures.current.recovery().some(value => value.operationId === request.operationId)) continue;
      captures.current.defer(request.operationId);
      for (const uuid of [request.command.body, ...(request.command.minutesBody ? [request.command.minutesBody] : [])]) if (pending.current.has(uuid)) recoveryOnly.current.add(uuid);
    }
    snap = client.snapshot(); live = { pages: new Set(snap.pages.map(p => p.uuid)), blocks: new Set(snap.blocks.map(b => b.uuid)) };
    const restored = filterSession(decoded, live, context ? { ...context, ...(outcomes ? { outcomes } : {}) } : undefined);
    for (const uuid of restored.recoveryDraftUuids ?? []) recoveryOnly.current.add(uuid);
    restored.pendingWorkspaceOperations = captures.current.operations();
    // D4: the address wins over the stored session — a deep link must never be stolen by an old
    // visit. Only an address that lists pages (/, /index.html, /journal, /pages) hands the choice
    // back to the stored page, which is the desktop shell's cold start at index.html.
    const listed = isDefaultEntry() && !workspace.current;
    if (restored.pageId && listed) { const target = routeOfPage(restored.pageId); if (target) replaceRoute(target); }
    const restoredSolo = restoreJournalTabs();
    const restoredRoute = parseRoute(currentPath());
    const samePage = restoredRoute?.kind === 'page' ? restoredRoute.uuid === restored.pageId
      : restoredRoute?.kind === 'journal-day' && snap.pages.some(entry => entry.uuid === restored.pageId && entry.journalDate === restoredRoute.date);
    setCollapsed(new Set(restored.collapsed));
    setFoldedBlocks(new Set(restored.foldedBlocks ?? []));
    if (samePage) setSelected(restored.selected);
    if (restored.maxBlock && samePage) setMaxBlock(restored.maxBlock);
    scrollRef.current = samePage ? restored.scrollY : 0;
    // Read side of the same boundary: a store written by older code (or by hand) must not be
    // able to hand an unparseable document to the editor mount. Editor-native heading shapes
    // are canonicalized so a store written before the draft-boundary fix still restores fully.
    for (const entry of restored.drafts) {
      const canonical = canonicalizeEditorDocument(entry.document);
      if (richDocumentSchema.safeParse(canonical).success) pending.current.set(entry.uuid, canonical);
    }
    if (restored.drafts.length > 0) {
      // Restored drafts re-enter the editing pipeline (D1 commits them, no direct graph writes);
      // the caret lands where the user left off only while real work is pending.
      setDirtyCount(pending.current.size);
      const first = restored.drafts[0]!;
      if (!restoredSolo && samePage && !recoveryOnly.current.has(first.uuid)) focusBlock(first.uuid, restored.focus?.uuid === first.uuid ? restored.focus.offset : 0);
      autosave.current.kick();
    }
    if (restoredSolo) {
      focusBlock(restoredSolo, restored.focus?.uuid === restoredSolo ? restored.focus.offset : undefined);
    }
    // add-app-shell-nav-bar D1: the offset is re-applied to the pane that actually scrolls now.
    if (samePage && restored.scrollY > 0) requestAnimationFrame(() => { const pane = mainPaneRef.current; if (pane) pane.scrollTop = restored.scrollY; });
    writeSession(restored);
  }
  useEffect(() => { scheduleSessionPersist(); }, [page?.uuid, collapsed, foldedBlocks, selected, maxBlock, focus, dirtyCount, state.revision, error]);
  useEffect(() => { try { localStorage.setItem('tessera.collapsed', JSON.stringify([...collapsed])); } catch { /* view state persistence is optional */ } }, [collapsed]);
  useEffect(() => { document.title = page ? `${dayAware(page)} · Tessera` : 'Tessera'; }, [page?.content, page?.journalDate, dateFormat]);
  // D3: leaving a journal day that ended up without blocks removes it. A candidate is only ever
  // registered by an explicit address→page resolve (D4 above), so a listing screen, an unresolved
  // address and a day the user never opened are never candidates, and the first pass has no previous
  // page to remove.
  const openedPageUuid = useRef<string | undefined>(undefined);
  useEffect(() => {
    openedPageUuid.current = addressedUuid;
  }, [addressedUuid, state.pages]);
  function rememberWorkspace() {
    const previous = workspace.current ?? { version: 1 as const, activeSection: section, sections: {} };
    const sections = { ...previous.sections };
    if (route && route.kind !== 'settings') sections[section] = {
      href: path, mainScrollY: mainPaneRef.current?.scrollTop ?? 0, navigatorScrollY: sidebarRef.current?.scrollTop ?? 0,
      expandedNodeIds: section === 'journal' ? [...feedOpen] : state.blocks.filter(block => block.page === page?.uuid && !collapsed.has(block.uuid)).map(block => block.uuid),
      selectedEntityId: page?.uuid ?? null,
    };
    workspace.current = { version: 1, activeSection: section, sections };
    persistWorkspaceViewState(localStorage, workspace.current);
  }
  navigationHooks.current = {
    async leave(mode?: 'close') {
      autosave.current.cancel();
      if (composing.current) await new Promise<void>(resolve => compositionDone.current.push(resolve));
      const captured = captureEditor.current?.();
      const source = captured?.uuid ?? editing.current;
      if (captured) { pending.current.set(captured.uuid, canonicalizeEditorDocument(captured.document)); syncSessionMirror(); persistSessionImmediate(); }
      await task(async () => {
        await captures.current.drainCreations();
        if (source) { if (mode === 'close') await commitAll('keep'); else await settleBlock(source); }
        // Typing may continue while an acknowledgement is in flight. In particular a new IME
        // composition must finish before the final capture and before publishing another view.
        do {
          if (composing.current) await new Promise<void>(resolve => compositionDone.current.push(resolve));
          const final = captureEditor.current?.();
          if (final && source === final.uuid && !sameDocument(committed.current.get(source), canonicalizeEditorDocument(final.document))) {
            const live = client.snapshot().blocks.find(block => block.uuid === source);
            if (live && !sameDocument(snapshotDocument(live) ?? plainTextToDocument(live.content), canonicalizeEditorDocument(final.document))) pending.current.set(source, canonicalizeEditorDocument(final.document));
          }
          if ([...pending.current.keys()].some(uuid => !recoveryOnly.current.has(uuid)) || captures.current.active().length) await flush();
        } while (composing.current || [...pending.current.keys()].some(uuid => !recoveryOnly.current.has(uuid)) || captures.current.active().length);
        const previous = openedPageUuid.current;
        const live = client.snapshot();
        if (mode !== 'close' && previous && live.pages.some(entry => entry.uuid === previous && entry.journalDate !== undefined) && !live.blocks.some(block => block.page === previous)) {
          try { await client.execute({ kind: 'page.delete', uuid: previous }); } catch (error) { if (!isQuietCleanupRejection(error)) throw error; }
        }
      }, true);
      rememberWorkspace();
    },
    commit(target) {
      const tab=journalIntent.current;
      journalIntent.current=undefined;
      tabRequest.current++;
      setSoloId(undefined);
      const nextSection = sectionForPath(target, section);
      captures.current.dismiss();
      dragCleanup.current(); endFocus(); setMaxBlock(undefined); setSelected([]); setSearch(''); setMoreOpen(false); setNamespaceNotice(undefined); setOverlayOpen(false);
      setSidebarWidth(sectionWidths.current[nextSection] ?? null);
      const previous = workspace.current ?? { version: 1 as const, activeSection: nextSection, sections: {} };
      workspace.current = { ...previous, activeSection: nextSection };
      persistWorkspaceViewState(localStorage, workspace.current);
      const remembered = previous.sections[nextSection];
      if (nextSection === 'journal') setFeedOpen(new Set(remembered?.expandedNodeIds ?? []));
      if (remembered?.href === target && nextSection === 'knowledge') {
        const expanded = new Set(remembered.expandedNodeIds);
        setCollapsed(new Set(client.snapshot().blocks.filter(block => block.page === remembered.selectedEntityId && !expanded.has(block.uuid)).map(block => block.uuid)));
      }
      restoreScroll.current = { path: target, main: remembered?.href === target ? remembered.mainScrollY : 0, navigator: remembered?.navigatorScrollY ?? 0 };
      if(tab?.target===target)activateTab(tab.id,tab.remove);
    },
    error(value) { setError(describeSaveError(value instanceof Error ? value.message : String(value))); failedSave.current = true; persistSessionImmediate(); },
  };
  useEffect(() => {
    const resize = () => { dragCleanup.current(); setViewport({ width: window.innerWidth, zoom: rootZoom() }); setOverlayOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented && !(event.target instanceof Element && event.target.closest('.rich-block-wrap'))) setOverlayOpen(false); };
    const start = () => { composing.current = true; autosave.current.cancel(); };
    const end = () => { setTimeout(() => { composing.current = false; for (const resolve of compositionDone.current.splice(0)) resolve(); if (!hasPendingNavigation()) autosave.current.kick(); }, 0); };
    window.addEventListener('resize', resize); window.addEventListener('keydown', escape); document.addEventListener('compositionstart', start, true); document.addEventListener('compositionend', end, true);
    return () => { dragCleanup.current(); window.removeEventListener('resize', resize); window.removeEventListener('keydown', escape); document.removeEventListener('compositionstart', start, true); document.removeEventListener('compositionend', end, true); };
  }, []);
  // D7: the month cursor follows the day the address ACTUALLY resolved to (same identity rule as D3),
  // so neither a listing screen nor the 2 s background reload can drag a cursor the user has stepped
  // somewhere else back onto the open day's month.
  const followedPage = useRef<string | undefined>(undefined);
  useEffect(() => {
    const open = state.pages.find(entry => entry.uuid === addressedUuid);
    if (open === undefined) return;
    if (followedPage.current === open.uuid) return;
    followedPage.current = open.uuid;
    if (open.journalDate === undefined) return;
    setCalOffset(monthOffsetFromToday(open.journalDate));
  }, [addressedUuid, state.pages]);
  autosaveTask.current = async () => { if ((pending.current.size > 0 || captures.current.active().length > 0) && !composing.current && !hasPendingNavigation()) await task(flush, false, true); };
  sessionKick.current = scheduleSessionPersist;
  sessionFlushNow.current = () => { persistSessionImmediate(); rememberWorkspace(); };
  useEffect(() => {
    window.tesseraDesktop?.onZoom?.(direction => applyZoom(direction));
    window.tesseraDesktop?.onClose(async action => {
      await actions.current;
      // A journal day has no editable title: never read a rename intent from a day page.
      const heading = page?.journalDate === undefined ? document.querySelector<HTMLInputElement>('.page-title') : null;
      const title = heading?.value ?? page?.content;
      const renamed = !!page && page.journalDate === undefined && title !== client.snapshot().pages.find(p => p.uuid === page.uuid)?.content;
      const dirtyNow = [...pending.current.keys()].some(uuid => !recoveryOnly.current.has(uuid)) || captures.current.active().length > 0 || renamed || !!newTitle.trim();
      if (action === 'inspect') return { dirty: dirtyNow, saved: !dirtyNow };
      try {
        await navigationHooks.current.leave('close');
        // A desktop exit never reaches the `pagehide` writer (measured: closing the window without an
        // idle pause left no stored session at all), so the acknowledged close path is the last place
        // where "the shell restores the last opened page" can still be honoured one-to-one.
        persistSessionImmediate();
        rememberWorkspace();
        if (renamed && page && title) await client.execute({ kind: 'page.rename', uuid: page.uuid, title });
        if (newTitle.trim()) { const reply = await client.execute({ kind: 'page.create', title: newTitle }); setNewTitle(''); const target = routeOfPage(reply.focus); if (target) goTo(target); }
        setError('');
        return { dirty: pending.current.size > 0, saved: pending.current.size === 0 };
      } catch (e) { setError(describeSaveError(String(e))); return { dirty: true, saved: false }; }
    });
  });
  function toggle(uuid: string) { setCollapsed(current => { const next = new Set(current); if (next.has(uuid)) next.delete(uuid); else next.add(uuid); return next; }); }
  function undo(redo = false) {
    if (!redo && editing.current !== undefined) {
      if (undoActiveDraft(editing.current)) return;
      if (pending.current.has(editing.current)) endEditing();
      endFocus();
    }
    command({ kind: redo ? 'history.redo' : 'history.undo' }, () => setSelected([]));
  }
  const canUndoPage = (!busy && state.canUndo) || hasActiveDraft(focus?.uuid);
  const canRedoPage = !busy && state.canRedo;
  const pageHistoryOnKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (!page) return;
    const target = event.target;
    if (target === document.body && canUndoPage && resolveBlockShortcut(event) === 'undo') {
      event.preventDefault();
      undo();
      return;
    }
    if (!canRedoPage || !isPageRedoShortcut(event)) return;
    if (!(target instanceof Element) || target.closest('input,textarea,select,[contenteditable="true"],[contenteditable=""],[contenteditable="plaintext-only"],dialog,[role="dialog"],[role="alertdialog"],[role="menu"],.editor-menu-popover')) return;
    event.preventDefault();
    undo(true);
  });
  useEffect(() => {
    // Saving a deleted block can return focus to the body, outside the React root.
    const onKeyDown = (event: KeyboardEvent) => pageHistoryOnKeyDown(event);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
  function exportPage() {
    if (!page) return;
    void task(async () => {
      await flush();
      const snapshot = client.snapshot();
      const lines: string[] = [`# ${page.content}`, ''];
      const visit = (parent: string, depth: number) => {
        for (const b of snapshot.blocks.filter(b => b.parent === parent).sort((a, b) => a.order.localeCompare(b.order))) {
          const text = b.content.split('\n'); lines.push(`${'  '.repeat(depth)}- ${text[0]}`);
          lines.push(...text.slice(1).filter(line => line.length > 0).map(line => `${'  '.repeat(depth + 1)}${line}`)); visit(b.uuid, depth + 1);
        }
      };
      visit(page.uuid, 0);
      const link = document.createElement('a'); const url = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/markdown;charset=utf-8' }));
      link.href = url; link.download = `${page.content.replace(/[<>:"/\\|?*]/g, '_')}.md`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
  useEffect(() => {
    let cancelled = false;
    const term = search.trim();
    if (!term) { setQueryBlocks([]); return; }
    void client.query<unknown>('search.keyword', { term }).then(hits => {
      const ids = Array.isArray(hits) ? hits.flatMap((hit: unknown) => typeof hit === 'object' && hit !== null && 'uuid' in hit && typeof hit.uuid === 'string' ? [hit.uuid] : []) : [];
      if (!cancelled) setQueryBlocks(ids);
    }).catch(() => { if (!cancelled) setQueryBlocks([]); });
    return () => { cancelled = true; };
  }, [search, state.revision, section]);
  const matchedBlockUuids = new Set<string>(queryBlocks);
  // D5: the navigator and its search cover the ordinary-page namespace only — journal days are reached
  // by the calendar and the feed, so one list no longer mixes two kinds of page.
  const matches = (section === 'journal' ? journalDays : realPages).filter(p => !search || p.content.toLocaleLowerCase().includes(search.toLocaleLowerCase())
    || state.blocks.some(b => b.page === p.uuid && (b.content.toLocaleLowerCase().includes(search.toLocaleLowerCase()) || matchedBlockUuids.has(b.uuid))));
  const onPagesBranch = section === 'knowledge';
  const sectionTargets = Object.fromEntries(WORKSPACE_SECTIONS.map(entry => [entry.id, entry.id === section && route?.kind !== 'settings' ? path : resolveWorkspaceTarget(entry.id, workspace.current?.sections[entry.id]?.href, state.pages)])) as Record<SectionId, string>;
  const searchAvailable = descriptor.search || (section === 'projects' && projectAvailable);
  function saveFeaturePreferences() { if (projectPreferences.current) persistProjectJournalView(localStorage, projectPreferences.current); }
  function featureTransition(action: () => void) {
    void (async () => { await navigationHooks.current.leave(); endFocus(); action(); updateFeature(value => value + 1); saveFeaturePreferences(); })().catch(value => navigationHooks.current.error(value));
  }
  function changeJournalFilters(patch: Partial<JournalFilters>) {
    featureTransition(() => { const preferences = projectPreferences.current;
      if (preferences) preferences.scopes[journalScopeKey] = { ...(preferences.scopes[journalScopeKey] ?? defaultJournalFilters()), ...patch };
    });
  }
  function semantic(command: Record<string, unknown>, after?: () => void, input = false) {
    const before = frame?.event ?? captureEvent;
    try {
      if (capture && !capture.touched) captures.current.touch();
      const request = captures.current.stage(command,input);
      if (before && ['event.metadata', 'event.rename', 'event.task-set'].includes(String(command.kind))) {
        semanticBases.current.set(request.operationId, Object.fromEntries(Object.keys(command).filter(key => key !== 'kind' && key !== 'uuid').map(key => [key, command.kind === 'event.task-set' ? Reflect.get(before.task ?? {}, key) : Reflect.get(before, key)])));
      }
      if (command.kind === 'project.rename') {
        const project = frame?.tree.nodes.find(node=>node.uuid===command.uuid);
        if (project) semanticBases.current.set(request.operationId,{name:project.name});
      }
      if(command.kind==='project.move'||command.kind==='project.promote'){
        const project=frame?.tree.nodes.find(node=>node.uuid===command.uuid);
        if(project)semanticBases.current.set(request.operationId,command.kind==='project.move'?{parent:project.parent??null}:{nodeKind:project.nodeKind});
      }
      if(before&&command.kind==='event.promote')semanticBases.current.set(request.operationId,{eventKind:before.eventKind});
      if(before&&['event.task-complete','event.task-cycle'].includes(String(command.kind)))semanticBases.current.set(request.operationId,{task:before.task??null});
      if (after || (command.kind==='event.project.remove'&&command.projectUuid===scopeProject&&route?.kind==='project-event')) semanticCompletions.current.set(request.operationId,()=>{
        after?.();
        if(command.kind==='event.project.remove'&&command.projectUuid===scopeProject&&route?.kind==='project-event'&&currentPath()===path&&!hasPendingNavigation())goTo({kind:'project-journal',uuid:scopeProject!});
      });
      const live = new Set<string>(captures.current.operations().map(operation => operation.operationId));
      for (const operationId of semanticBases.current.keys()) if (!live.has(operationId)) semanticBases.current.delete(operationId);
      if (input) { autosave.current.kick(); return; }
    } catch (value) { navigationHooks.current.error(value); return; }
    void (async () => {
      await navigationHooks.current.leave();
    })().catch(value => navigationHooks.current.error(value));
  }
  function startCapture(kind: 'note' | 'meeting' | 'task') {
    if (frame?.scopeUnavailable) return;
    featureTransition(() => {
      if (captures.current.current()) captures.current.dismiss();
      const value = captures.current.reserve(kind, journalFilters.selectedDate, scopeProject ? [scopeProject] : []);
      focusBlock(value.body, 0);
    });
  }
  function dismissCapture() { featureTransition(() => captures.current.dismiss()); }
  function fieldOpen(root: string, role: string) { return projectPreferences.current?.fields[`${path}/${root}`] ?? role === 'notes'; }
  function discloseField(root: string, open: boolean) { featureTransition(() => { if (projectPreferences.current) projectPreferences.current.fields[`${path}/${root}`] = open; }); }
  const captureEvent: EventMetadata | undefined = capture ? frame?.event?.uuid === capture.uuid ? frame.event : {
    uuid: asUUID(capture.uuid), eventKind: capture.eventKind, displayTitle: capture.eventKind === 'meeting' ? 'Встреча' : capture.eventKind === 'task' ? 'Задача' : 'Заметка',
    recordingDate: capture.recordingDate, projects: capture.projects.map(uuid => asUUID(uuid)), participants: [], fieldStatus: 'valid',
    fields: [{ role: 'notes', rootUuid: asUUID(capture.notesRoot), children: [asUUID(capture.body)] }, ...(capture.minutesRoot && capture.minutesBody ? [{ role: 'minutes' as const, rootUuid: asUUID(capture.minutesRoot), children: [asUUID(capture.minutesBody)] }] : [])],
    ...(capture.eventKind === 'task' ? { task: { status: 'Todo' } } : {}),
  } : undefined;
  function renderCanonicalBlocks(parent: string, source: EditorSnapshot = frame?.snapshot ?? state) {
    const blocks = source.blocks.filter(block => block.page === (captureEvent?.uuid ?? frame?.event?.uuid ?? parent) || block.uuid === parent || source.blocks.some(root => root.uuid === parent && root.page === block.page));
    if (capture && (parent === capture.notesRoot || parent === capture.minutesRoot)) {
      const body = parent === capture.notesRoot ? capture.body : capture.minutesBody!;
      if (!blocks.some(block => block.uuid === body) && (!capture.confirmed || client.snapshot().blocks.some(block => block.uuid === body))) blocks.push({ kind: 'block', uuid: body, parent, page: capture.uuid, order: '', content: '' });
    }
    return <div className="block-list" aria-label="Блоки поля">{treeUnder(parent, blocks, collapsed).map(node => {
      const block = blocks.find(entry => entry.uuid === node.uuid)!; const count = blocks.filter(child => child.parent === block.uuid).length;
      return <div key={block.uuid} className={`block-row ${selected.includes(block.uuid) ? 'selected' : ''} ${maxBlock === block.uuid ? 'max' : ''}`} data-testid="block-row" data-uuid={block.uuid} data-depth={node.depth} style={{ paddingLeft: `${node.depth * 26}px` }}
        onDragOver={event=>{event.preventDefault();event.dataTransfer.dropEffect='move';}} onDrop={event=>{event.preventDefault();const uuid=event.dataTransfer.getData('text/tessera-block');if(uuid&&uuid!==block.uuid)command({kind:'block.move',uuids:selected.includes(uuid)?selected:[uuid],target:block.uuid,placement:event.altKey?'inside':'after'});}}>
        <button className="fold" style={{left:`${node.depth*26-26}px`}} aria-label={collapsed.has(block.uuid) ? 'Развернуть блок' : 'Свернуть блок'} disabled={!count} onClick={() => toggle(block.uuid)}>{count ? <DirectionalArrowIcon direction={collapsed.has(block.uuid) ? 'right' : 'down'} size={22} /> : null}</button>
        <button className="bullet" draggable aria-label="Выбрать блок" onDragStart={event=>event.dataTransfer.setData('text/tessera-block',block.uuid)} onClick={event=>setSelected(current=>event.ctrlKey||event.metaKey||event.shiftKey?current.includes(block.uuid)?current.filter(uuid=>uuid!==block.uuid):[...current,block.uuid]:current.length===1&&current[0]===block.uuid?[]:[block.uuid])}>•</button>
        <RichBlock actions={blockActions(block,parent,source)} captureEditor={captureEditor} graphId={identity.current?.graphId} folded={foldedBlocks.has(block.uuid)} onToggleContent={() => setFoldedBlocks(current => toggleContentFold(current, block.uuid))} block={block} draft={visibleDraft(block.uuid)} focus={focus} epoch={editorEpoch(block)} onDraft={draft} onCommit={commitRich} onSectionInsert={rememberSectionPredecessor} onPrepareTableAction={prepareTableAction} registerTablePreferences={registerTablePreferences} max={maxBlock === block.uuid} onActivate={caret => { endEditing(); focusBlock(block.uuid, caret); }} onToggleMax={() => setMaxBlock(current => current === block.uuid ? undefined : block.uuid)} onEndPass={() => { if (!composing.current && !hasPendingNavigation()) { endEditing(); endFocus(); } }} childCount={count} onEscapePass={escapeEmptyPass}/>
      </div>;
    })}<button className="add-block" disabled={busy || !contextReadsReady || (!!capture && !capture.confirmed)} onClick={() => command({ kind: 'block.insert', parent, content: '' })}>+ Добавить блок</button></div>;
  }
  function renderEvent(event: EventMetadata, provisional = false) {
    const rawContent=(parent:string)=><div className="block-list" aria-label="Исходные блоки события">{treeUnder(parent,frame?.snapshot.blocks??state.blocks,new Set()).map(node=>{
      const block=(frame?.snapshot.blocks??state.blocks).find(block=>block.uuid===node.uuid)!;
      const document=visibleDraft(block.uuid)??snapshotDocument(block)??plainTextToDocument(block.content);
      return <div className="block-row" key={block.uuid} data-uuid={block.uuid} data-depth={node.depth} style={{paddingLeft:`${node.depth*26}px`}}><div className="rich-block-wrap"><div className="rich-readonly" role="textbox" aria-readonly="true" aria-label="Текст исходного блока" contentEditable={false} data-block={block.uuid}><RichReadonlyView document={safeRichDocument(document,[snapshotDocument(block),plainTextToDocument(block.content)])}/></div></div></div>;
    })}</div>;
    return <EventCard key={event.uuid} event={event} nodes={frame?.tree.nodes ?? []} pages={frame?.snapshot.pages.filter(page => !page.journalDate) ?? []} semantic={semantic} renderField={root => event.fieldStatus==='raw-fallback'?rawContent(root):renderCanonicalBlocks(root)} expanded={fieldOpen} disclose={discloseField} {...(provisional ? { provisional: !capture?.confirmed, dismiss: dismissCapture } : {})}/>;
  }
  const featureNode = frame?.tree.nodes.find(node => node.uuid === (route?.kind === 'project' || route?.kind === 'project-journal' ? route.uuid : scopeProject));
  const featureDetail = route?.kind === 'event' || route?.kind === 'project-event' || (route?.kind === 'page' && !!frame?.event);
  const scopedMismatch = route?.kind === 'project-event' && frame?.event && !frame.journal?.rows.some(row => row.eventUuid === frame.event?.uuid);
  const controls = projectAvailable && !frame?.scopeUnavailable && <JournalControls filters={journalFilters} project={scopeProject} change={changeJournalFilters} capture={startCapture}/>;
  // D4: one delegated handler routes exactly the unmodified left clicks on first-party hrefs; modifier
  // clicks and foreign addresses stay with the browser, which is what makes "open in new tab" work.
  const captureShortcutOrigin=()=>{
    const active=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const editor=document.querySelector<HTMLElement>('.rich-block[contenteditable="true"]');
    const selection=document.getSelection(),range=selection?.rangeCount?selection.getRangeAt(0).cloneRange():null;
    const anchor=selection?.anchorNode instanceof Element?selection.anchorNode:selection?.anchorNode?.parentElement;
    let detail:ShortcutScope|undefined;
    if(active?.closest('[data-basic-resize]'))detail='resize';
    else if(active?.closest('.block-actions-menu'))detail='menu';
    else if(active?.closest('.tessera-time-options'))detail='time';
    else if(active?.closest('[data-rich-table-view-controls]'))detail='table';
    else if(editor&&anchor&&editor.contains(anchor)){if(anchor.closest('table'))detail='table';else if(anchor.closest('pre'))detail='code';else if(anchor.closest('li'))detail='list';}
    const screen=route?.kind==='settings'?'Настройки':route?.kind.startsWith('project')?'Проекты':page?.journalDate||route?.kind.startsWith('journal')?'Журнал':section==='knowledge'?'База знаний':'Страница';
    const backward=!!range&&!range.collapsed&&selection?.anchorNode===range.endContainer&&selection.anchorOffset===range.endOffset;
    shortcutOrigin.current={context:{screen,blocks:!!document.querySelector('main [data-block]'),editing:!!editor,...(detail?{detail}:{})},element:active??editor,range:active===editor&&editor&&range&&editor.contains(range.commonAncestorContainer)?range:null,backward};
  };
  const closeShortcutHelp=()=>{
    setShortcutContext(undefined);
    const origin=shortcutOrigin.current;
    requestAnimationFrame(()=>{const element=origin?.element?.isConnected?origin.element:document.querySelector<HTMLElement>('[data-shortcut-help-trigger]');element?.focus({preventScroll:true});if(origin?.range?.startContainer.isConnected&&origin.range.endContainer.isConnected){const selection=document.getSelection();selection?.removeAllRanges();selection?.addRange(origin.range);if(origin.backward)selection?.setBaseAndExtent(origin.range.endContainer,origin.range.endOffset,origin.range.startContainer,origin.range.startOffset);}});
  };
  return <div className="app" onClick={event => { routedLinkClick(event.nativeEvent); }} onKeyDown={event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); void task(flush); }
    if (resolveBlockShortcut(event.nativeEvent)==='undo' && !(event.target instanceof Element && event.target.closest('input,textarea,select,[role=dialog]'))) { event.preventDefault(); undo(); }
    if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.code === 'Space' && !focus && selected.length === 1) {
      const uuid = selected[0]!;
      const control = document.querySelector<HTMLButtonElement>(`[data-content-target="${uuid}"]`);
      if (control && !(event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input,textarea,select')))) {
        event.preventDefault(); control.click();
      }
    }
    if (event.key === 'Escape' && moreOpen) setMoreOpen(false);
    else if (event.key === 'Escape' && geometry.overlay && overlayOpen) setOverlayOpen(false);
  }}>
    {/* D2/D11–D14 (add-app-shell-nav-bar): the navigation bar spans the full application width above the left
        sidebar. It carries only the pinned icon groups and transient save activity — the breadcrumbs
        live in the document header, and the idle bar says nothing about saving. */}
    <header className="topbar">
      <div className="nav-group">
        <button className="nav-btn" aria-label="Показать/скрыть левый сайдбар" aria-expanded={sidebarVisible} title="Левый сайдбар" onClick={toggleSidebar}><PanelLeftIcon /></button>
        <button className="nav-btn" data-workspace-history aria-label="Назад" title="Назад" onClick={() => window.history.back()}><DirectionalArrowIcon direction="left" /></button>
        <button className="nav-btn" data-workspace-history aria-label="Вперёд" title="Вперёд" onClick={() => window.history.forward()}><DirectionalArrowIcon /></button>
        <button className="nav-btn" aria-label="Поиск на панели" title="Поиск" disabled={!searchAvailable} onClick={revealSearch}><MagnifierIcon /></button>
      </div>
      <div className="save" role="status">{busy || dirty || captures.current.active().length ? 'Сохранение…' : ready ? '' : 'Загрузка…'}</div>
      <div className="nav-group nav-right">
        {/* The More menu opens first in the row; the right sidebar is a separate cycle (operator point 6)
            and stays the inert tail of the group. */}
        <div className="more-wrap">
          <button className="nav-btn" data-shortcut-help data-shortcut-help-trigger aria-label="Ещё" title="Ещё" aria-haspopup="menu" aria-expanded={moreOpen} onMouseDown={event=>{if(!moreOpen)captureShortcutOrigin();event.preventDefault();}} onClick={() => {if(!moreOpen)captureShortcutOrigin();setMoreOpen(o => !o);}}><DotsIcon /></button>
          {moreOpen && <>
            <div className="menu-backdrop" onClick={() => setMoreOpen(false)} />
            <div className="menu" role="menu" aria-label="Ещё">
              <div role="group"><button role="menuitem" onClick={() => { setMoreOpen(false); exportPage(); }}>Экспорт страницы</button></div>
              <hr role="separator" />
              {/* S14: «Настройки» — живой первосторонний переход на /settings вместо инертной заглушки. */}
              <div role="group"><a role="menuitem" href={hrefFor({ kind: 'settings' })}>Настройки</a>
              <button role="menuitem" data-shortcut-help onMouseDown={event=>event.preventDefault()} onClick={()=>{if(!shortcutOrigin.current)captureShortcutOrigin();setMoreOpen(false);setShortcutContext(shortcutOrigin.current!.context);}}>Сочетания клавиш</button></div>
            </div>
          </>}
        </div>
        <button className="nav-btn" aria-label="Показать/скрыть правый сайдбар" title="Правый сайдбар появится в отдельном цикле" disabled><PanelRightIcon /></button>
      </div>
    </header>
    {shortcutContext&&<KeyboardShortcutsDialog context={shortcutContext} onClose={closeShortcutHelp}/>}
    <div className={`shell ${geometry.overlay ? 'workspace-overlay' : ''}`}>
    <WorkspaceActivityBar active={section} targets={sectionTargets} />
    {/* add-sidebar-resize S1/S3: width lives in the --sidebar-w variable so the closed-slide rule
        keeps winning by specificity; the handle is a shell sibling (the aside's overflow would clip
        an outside-hanging child) and renders only while the sidebar is open. */}
    <aside ref={sidebarRef} data-section={section} data-generation={context.generation} className={`sidebar ${sidebarVisible ? '' : 'closed'} ${sidebarResizing ? 'dragging' : ''}`} style={{ '--sidebar-w': `${sidebarLayoutWidth}px` } as CSSProperties}>
      <SectionNavigator context={context} projection={providerState}>
      <div className="sidebar-inner">
      {geometry.overlay && <button className="overlay-close" aria-label="Закрыть навигатор" onClick={() => setOverlayOpen(false)}>×</button>}
      <a className="brand" href={hrefFor({ kind: 'journal-feed' })}><span className="logo">▧</span> Tessera</a>
      {searchAvailable && <label className="search">⌕ <input ref={searchFieldRef} aria-label="Поиск" placeholder="Найти страницу или текст…" value={search} onChange={e => setSearch(e.target.value)} /></label>}
      {section === 'journal' && <div className="journal">
        <div className="section-label"><a className="section-link" href={hrefFor({ kind: 'journal-feed' })}>ЖУРНАЛ</a> <button className="today" aria-label="Открыть сегодняшний день" title="Сегодня" onClick={() => openJournal(now)}>Сегодня</button></div>
        <div className="cal-head">
          <button aria-label="Предыдущий месяц" onClick={() => setCalOffset(o => o - 1)}><DirectionalArrowIcon direction="left" /></button>
          <span aria-live="polite">{calCursor.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}</span>
          <button aria-label="Следующий месяц" onClick={() => setCalOffset(o => o + 1)}><DirectionalArrowIcon /></button>
        </div>
        {/* S11 (слово оператора: «если влезает 1 календарь — один; 2 — текущий и следующий;
            3 — предыдущий, текущий, следующий»): заголовок один на всю полосу, коробки месяцев
            равные и никогда не уже собственной ширины месяца. */}
        <div className="journal-calendars" ref={stripRef}>
          {calShifts.map(shift => {
            const boxDate = new Date(calCursor.getFullYear(), calCursor.getMonth() + shift, 1);
            const boxKey = `${boxDate.getFullYear()}-${String(boxDate.getMonth() + 1).padStart(2, '0')}`;
            const boxDays = calDaysFor(boxDate.getFullYear(), boxDate.getMonth());
            return (
              <div className="calendar" role="group" aria-label="Календарь журнала" data-journal-month={boxKey} key={boxKey}>
                {/* S13: у каждого бокса свой видимый заголовок месяца — «надписан только текущий» больше не так. */}
                <div className="cal-month-name">{boxDate.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}</div>
                <div className="cal-grid">
                  {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => <span key={day} className="cal-dow">{day}</span>)}
                  {boxDays.map((day, index) => day
                    ? <button key={index} className={`cal-day ${toIso(day) === todayIso ? 'is-today' : ''} ${page?.journalDate !== undefined && toIso(day) === page.journalDate ? 'is-active' : ''}`} aria-current={page?.journalDate !== undefined && toIso(day) === page.journalDate ? 'date' : undefined} aria-label={`Открыть журнал за ${day.toLocaleDateString('ru-RU')}`} onClick={() => openJournal(day)}>{day.getDate()}</button>
                    : <span key={index} />)}
                </div>
              </div>
            );
          })}
        </div>
      </div>}
      {section === 'journal' && search && <nav aria-label="Результаты поиска журнала">{matches.map(p => <a className="page-link" key={p.uuid} href={hrefFor({ kind: 'journal-day', date: p.journalDate! })}>{dayAware(p)}</a>)}</nav>}
      {section === 'projects' && (frame ? <ProjectTree frame={frame} expanded={new Set(projectPreferences.current?.expanded ?? [])} search={search} toggle={uuid => featureTransition(() => { const preferences = projectPreferences.current; if (preferences) preferences.expanded = preferences.expanded.includes(uuid) ? preferences.expanded.filter(id => id !== uuid) : [...preferences.expanded, uuid]; })}/> : <ProjectContent projection={providerState} />)}
      {section === 'knowledge' && <><div className="section-label"><a className="section-link" href={hrefFor({ kind: 'pages-index' })}>СТРАНИЦЫ</a> <span>{realPages.length}</span></div>
      <nav aria-label="Страницы">{matches.map(p => <a className={`page-link ${page?.uuid === p.uuid ? 'active' : ''}`} key={p.uuid} href={hrefFor({ kind: 'page', uuid: p.uuid })}><span>▤</span>{dayAware(p)}</a>)}{search && matches.length === 0 && <p className="muted">Ничего не найдено</p>}</nav>
      <form className="new-page" onSubmit={e => { e.preventDefault(); if (newTitle.trim()) command({ kind: 'page.create', title: newTitle }, reply => { openResolved(reply.focus); setNewTitle(''); }); }}>
        <input aria-label="Название новой страницы" placeholder="Новая страница…" value={newTitle} maxLength={300} onChange={e => setNewTitle(e.target.value)} />
        <button aria-label="Создать страницу" title="Создать страницу" disabled={busy || !newTitle.trim()}>+</button>
      </form></>}
      {/* S14: строки «Локальный граф»/«Данные хранятся…» переехали на экран настроек вместе с
          выбором формата дат — сайдбар их больше не показывает. */}
      </div>
      </SectionNavigator>
    </aside>
    {!geometry.overlay && (
      <div className={`sidebar-resizer ${sidebarResizing ? 'dragging' : ''}`} role="separator" aria-orientation="vertical" aria-label="Изменить ширину боковой панели"
        data-collapsed={!sidebarVisible}
        tabIndex={0} aria-valuemin={0} aria-valuemax={Math.round(geometry.maximum)} aria-valuenow={sidebarVisible ? Math.round(sidebarLayoutWidth) : 0}
        aria-description="Двойной клик, Enter или Пробел — свернуть или восстановить боковую панель"
        style={{ left: `${sidebarVisible ? 48 + sidebarLayoutWidth - 7 : 48}px` }}
        onDoubleClick={() => { dragCleanup.current(); toggleSidebar(); }}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); dragCleanup.current(); toggleSidebar(); } }}
        onPointerDown={onResizerPointerDown} />
    )}
    <main ref={mainPaneRef} data-section={section} data-generation={context.generation}>
      {storageError && <div className="error" role="alert">{storageError}</div>}
      {(captures.current.recovery().length > 0 || (error && captures.current.operations().some(request => request.command.kind !== 'event.create'))) && <section className="draft-recovery" role="region" aria-label="Восстановление метаданных"><h2>Сохранённые изменения</h2>{captures.current.operations().filter(request => request.command.kind !== 'event.create' || captures.current.recovery().some(value=>value.operationId===request.operationId)).map(request => <div key={request.operationId}><textarea readOnly aria-label="Сохранённое изменение" value={JSON.stringify(request.command)}/>{request.command.kind!=='event.create'&&request.graphId===identity.current?.graphId && <button onClick={() => { void task(async () => { await client.reload(); semanticBases.current.delete(request.operationId); await captures.current.review(request.operationId); }); }}>Проверил: применить изменение</button>}{!captures.current.recovery().some(value=>value.operationId===request.operationId)&&<button onClick={()=>{try{captures.current.defer(request.operationId);setError('');failedSave.current=false;}catch(value){navigationHooks.current.error(value);}}}>Оставить для восстановления</button>}</div>)}</section>}
      {projectState.error && <div className="error" role="alert"><span>{projectState.error}</span><button onClick={() => { void provider.current.load(path, journalFilters); }}>Повторить загрузку</button></div>}
      {recoveryOnly.current.size > 0 && <section className="draft-recovery" role="region" aria-label="Восстановление черновиков"><h2>Восстановление черновиков</h2><p>Эти записи требуют вашего решения перед привязкой к графу.</p>{[...recoveryOnly.current].map(uuid => <textarea readOnly aria-label="Текст восстановленного черновика" key={uuid} value={projectPlain(pending.current.get(uuid)) || JSON.stringify(pending.current.get(uuid) ?? '')}/>)}</section>}
      {error && <div className="error" role="alert"><span>{error}</span><button onClick={() => { void client.reload().then(() => hasPendingNavigation() ? retryNavigation() : task(flush)).catch(e => setError(String(e))); }}>Повторить сохранение</button></div>}
      {section==='journal'&&<JournalTabs tabs={tabs} active={activeTab} choose={tab=>void chooseTab(tab)} close={closeTab}/>}
      <SectionMain context={context} projection={providerState}>
      {!ready ? <p>Загрузка…</p> : <>
      {!frame?.scopeUnavailable && (featureDetail || route?.kind === 'project') && selected.length > 0 && <div className="selection-bar"><span>Выбрано: {selected.length}</span><button onClick={()=>command({kind:'block.indent',uuids:selected})}>Вложить</button><button onClick={()=>command({kind:'block.outdent',uuids:selected})}>Поднять</button><select aria-label="Переместить на страницу" value="" onChange={event=>{if(event.target.value)command({kind:'block.move',uuids:selected,target:event.target.value,placement:'inside'},()=>setSelected([]));}}><option value="">На страницу…</option>{state.pages.filter(page=>page.uuid!==canonicalPage).map(page=><option key={page.uuid} value={page.uuid}>{page.content}</option>)}</select><button onClick={()=>command({kind:'block.delete',uuids:selected},()=>setSelected([]))}>Удалить</button><button onClick={()=>setSelected([])}>×</button></div>}
      {namespaceNotice && <div className="namespace-notice"><span>Имя «{namespaceNotice.date}» уже занято днём журнала, поэтому обычная страница с таким заголовком не создана.</span> <a href={hrefFor({ kind: 'journal-day', date: namespaceNotice.date })}>{`/journal/${namespaceNotice.date}`}</a></div>}
      {frame?.scopeUnavailable ? <section className="not-found"><h1>Адрес не найден</h1><p>Проект или инициатива для этого журнала не найдены.</p><a href="/projects">Открыть проекты</a>{route?.kind==='project-event'&&<p><a href={`/events/${route.uuid}`}>Открыть событие</a></p>}
        {[...pending.current].filter(([uuid])=>!recoveryOnly.current.has(uuid)).map(([uuid,document])=><label className="draft-recovery" key={uuid}>Черновик<textarea readOnly aria-label="Текст черновика недоступного журнала" value={projectPlain(document)||JSON.stringify(document)}/></label>)}
        {captures.current.operations().filter(request=>request.command.kind==='event.create'&&!captures.current.recovery().some(value=>value.operationId===request.operationId)).map(request=><div key={request.operationId}><textarea readOnly aria-label="Создание недоступного журнала" value={JSON.stringify(request.command)}/><button onClick={()=>{try{captures.current.defer(request.operationId);if(request.command.kind==='event.create')for(const uuid of [request.command.body,...(request.command.minutesBody?[request.command.minutesBody]:[])])if(pending.current.has(uuid))recoveryOnly.current.add(uuid);setError('');failedSave.current=false;updateFeature(value=>value+1);persistSessionImmediate();}catch(value){navigationHooks.current.error(value);}}}>Оставить для восстановления</button></div>)}
      </section> : featureDetail ? frame?.event && !scopedMismatch ? <>{route?.kind === 'page' && <h1 className="page-title page-title--static" data-canonical-title>{frame.snapshot.pages.find(value => value.uuid === frame.event?.uuid)?.content}</h1>}{renderEvent(frame.event)}</> : frame && <section className="not-found"><h1>Адрес не найден</h1>{scopedMismatch ? <><p>Событие не связано с этим проектом.</p><a href={`/events/${route?.kind === 'project-event' ? route.uuid : ''}`}>Открыть событие</a></> : <p>Событие не найдено — возможно, оно было удалено.</p>}</section>
      : route?.kind === 'project' ? frame && (featureNode ? <ProjectOverview key={featureNode.uuid} node={featureNode} frame={frame} semantic={semantic} content={renderCanonicalBlocks(featureNode.uuid)}/> : <section className="not-found"><h1>Адрес не найден</h1><p>Проект не найден.</p></section>)
      : route?.kind === 'project-journal' ? frame && (featureNode && featureNode.nodeKind !== 'group' ? <ProjectJournal frame={frame} project={route.uuid} rows={<>{[...new Set((frame.journal?.rows ?? []).map(row => row.date))].sort().reverse().map(date => <section className="event-day-group" key={date}><h2 data-event-date={date}>{formatJournalDate(date, dateFormat)}</h2>{frame.journal?.rows.filter(row => row.date === date && row.eventUuid !== capture?.uuid).map(row => <EventRow key={`${row.eventUuid}/${date}`} row={row} project={route.uuid}/>)}</section>)}</>}>{controls}{captureEvent && renderEvent(captureEvent, true)}</ProjectJournal> : <section className="not-found"><h1>Адрес не найден</h1><p>Журнал доступен для проекта или инициативы.</p></section>)
      : route?.kind === 'projects-index' && frame ? <ProjectCatalog nodes={frame.tree.nodes} semantic={semantic}/>
      : page ? <article className="document">
        {/* D12 (add-app-shell-nav-bar, second iteration): the breadcrumbs took the eyebrow's place above
            the title; the block-count span went away with the eyebrow. */}
        <div className="breadcrumb"><a href={hrefFor(onPagesBranch ? { kind: 'pages-index' } : { kind: 'journal-feed' })}>{onPagesBranch ? 'Страницы' : 'Журнал'}</a> <span>/</span> {dayAware(page)}</div>
        {solo ? <BlockTimestamps createdAt={solo.createdAt} updatedAt={solo.updatedAt}/> : page.journalDate !== undefined
          ? <h1 className="page-title page-title--static" data-journal-date={page.journalDate}><CalendarIcon size={26} />{formatJournalDate(page.journalDate, dateFormat)}</h1>
          : <PageTitle key={page.uuid + page.content} title={page.content} onRename={title => { if (title.trim() && title !== page.content) command({ kind: 'page.rename', uuid: page.uuid, title }); }} />}
        <div className="toolbar">
          {/* Page export moved into the More menu (add-app-shell-nav-bar D8); undo/redo stay here. */}
          <button data-page-undo onMouseDown={event => event.preventDefault()} onClick={() => undo()} disabled={!canUndoPage} title="Ctrl+Z">↶ Отменить</button>
          <button onClick={() => undo(true)} disabled={!canRedoPage} title={PAGE_REDO_SHORTCUT}>↷ Повторить</button>
          <span className="spacer" />
        </div>
        {selected.length > 0 && <div className="selection-bar"><span>Выбрано: {selected.length}</span><button onClick={() => command({ kind: 'block.indent', uuids: selected })}>Вложить</button><button onClick={() => command({ kind: 'block.outdent', uuids: selected })}>Поднять</button><select aria-label="Переместить на страницу" value="" onChange={e => { if (e.target.value) command({ kind: 'block.move', uuids: selected, target: e.target.value, placement: 'inside' }, () => setSelected([])); }}><option value="">На страницу…</option>{state.pages.filter(p => p.uuid !== page.uuid).map(p => <option key={p.uuid} value={p.uuid}>{p.content}</option>)}</select><button className="danger" onClick={() => command({ kind: 'block.delete', uuids: selected }, () => setSelected([]))}>Удалить</button><button onClick={() => setSelected([])}>×</button></div>}
        <div className={`block-list${page.journalDate ? ' basic-block-list' : ''}`} aria-label="Блоки страницы">{day && <JournalPath ids={shownPath}/>}{visible.map(({ block, depth }) => <div key={block.uuid} className={`block-row ${page.journalDate ? 'basic-block-row' : ''} ${!page.journalDate && selected.includes(block.uuid) ? 'selected' : ''} ${!page.journalDate && maxBlock === block.uuid ? 'max' : ''}`} style={{ paddingLeft: `${page.journalDate ? depth*31+38 : depth*26}px` }} data-testid="block-row" data-uuid={block.uuid} data-depth={depth} data-path-ancestor={shownPath.includes(block.uuid)&&shownPath.at(-1)!==block.uuid||undefined}
          onDragOver={page.journalDate ? undefined : e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }} onDrop={page.journalDate ? undefined : e => { e.preventDefault(); const id = e.dataTransfer.getData('text/tessera-block'); if (id && id !== block.uuid) command({ kind: 'block.move', uuids: selected.includes(id) ? selected : [id], target: block.uuid, placement: e.altKey ? 'inside' : 'after' }); }}>
          {page.journalDate ? Array.from({ length: depth }, (_, level) => <span key={level} className="basic-level-guide" aria-hidden="true" style={{ left: `${level * 31 + 29}px` }} />) : <button className="fold" style={{ left: `${depth * 26 - 26}px` }} aria-label={collapsed.has(block.uuid) ? 'Развернуть блок' : 'Свернуть блок'} disabled={children(block.uuid).length === 0} onClick={() => toggle(block.uuid)}>{children(block.uuid).length > 0 ? <DirectionalArrowIcon direction={collapsed.has(block.uuid) ? 'right' : 'down'} size={22} /> : null}</button>}
          {!page.journalDate && <button className="bullet" draggable aria-label="Выбрать блок" title="Выбрать блок. Перетащите для перемещения; Alt — вложить." onDragStart={e => e.dataTransfer.setData('text/tessera-block', block.uuid)} onClick={e => setSelected(current => e.ctrlKey || e.metaKey || e.shiftKey ? current.includes(block.uuid) ? current.filter(id => id !== block.uuid) : [...current, block.uuid] : current.length === 1 && current[0] === block.uuid ? [] : [block.uuid])}>•</button>}
          <RichBlock actions={blockActions(block,page.uuid)} {...(page.journalDate ? {
            onOpenBlock:()=>void chooseTab({id:block.uuid,date:page.journalDate!,label:block.content}),
            onPath:shownPath.includes(block.uuid),
            onMetadata: (patch: import('@tessera-ts/domain').JournalBlockMetadataPatch) => task(async () => { await flush('keep'); await client.execute({ kind: 'block.metadata.set', uuid: block.uuid, patch }); }, true), basicDescendants: { hasChildren: !solo&&children(block.uuid).length > 0, expanded: !collapsed.has(block.uuid), onToggle: () => {
              if(!collapsed.has(block.uuid)&&routeIds.includes(block.uuid)&&focus&&focus.uuid!==block.uuid){
                endEditing();endFocus();
              }
              toggle(block.uuid);
            } }, basicView: basicBlockViews.get(block.uuid) ?? DEFAULT_BASIC_BLOCK_STATE, onBasicView: (view: BasicBlockState) => setBasicBlockViews(current => new Map(current).set(block.uuid, view)) } : {})} captureEditor={captureEditor} graphId={identity.current?.graphId} folded={foldedBlocks.has(block.uuid)} onToggleContent={() => setFoldedBlocks(current => toggleContentFold(current, block.uuid))} block={block} draft={visibleDraft(block.uuid)} focus={focus} epoch={editorEpoch(block)} onDraft={draft} onCommit={commitRich} onSectionInsert={rememberSectionPredecessor} onPrepareTableAction={prepareTableAction} registerTablePreferences={registerTablePreferences} max={maxBlock === block.uuid} onActivate={caret => { endEditing(); focusBlock(block.uuid, caret); }} onToggleMax={() => setMaxBlock(current => current === block.uuid ? undefined : block.uuid)} onEndPass={() => { if (!composing.current && !hasPendingNavigation()) { endEditing(); endFocus(); } }} childCount={children(block.uuid).length} onEscapePass={escapeEmptyPass} />
          {!page.journalDate && collapsed.has(block.uuid) && children(block.uuid).length > 0 && <button className="child-count" style={{ marginLeft: 28 }} aria-label={`${children(block.uuid).length} ↳`} onClick={() => toggle(block.uuid)}>{children(block.uuid).length} <DirectionalArrowIcon /></button>}
        </div>)}</div>
        {!solo&&<><button className="add-block" disabled={busy || !contextReadsReady} onClick={() => command({ kind: 'block.insert', parent: page.uuid, content: '' })}>+ Добавить блок</button>
        <div className="hints"><kbd>Enter</kbd> новая строка внутри блока <span>·</span> <kbd>Ctrl+↵</kbd> готово <span>·</span> <kbd>Shift ↵</kbd> мягкий перенос<br />Новый блок — Alt+Shift+↓. Вложенность — Alt+→ / ←. Меню — Shift+F10 или ПКМ по {page.journalDate ? 'буллету' : 'нижней панели'}.{!page.journalDate && ' Выделение — точка слева. Перетаскивание — перемещение.'}<br />Переход — Ctrl+PgUp / Ctrl+PgDown. С вложениями — Ctrl+Shift+PgUp / Ctrl+Shift+PgDown.</div>
        {page.journalDate && <>{controls}{captureEvent && renderEvent(captureEvent, true)}<section data-event-date={page.journalDate}>{frame?.journal?.rows.filter(row => row.eventUuid !== capture?.uuid).map(row => <EventRow key={`${row.eventUuid}/${row.date}`} row={row}/>)}</section></>}
        </>}
      </article> : route?.kind === 'journal-feed' ? <nav className="journal-feed" aria-label="Лента журнала">
        <h1 className="screen-title">Журнал</h1>
        {controls}{captureEvent && renderEvent(captureEvent, true)}
        {feed.length > 0 && <button className="feed-toggle-all" aria-expanded={feedAllOpen} onClick={toggleFeedAll}><DirectionalArrowIcon direction={feedAllOpen ? 'up' : 'down'} size={40} />{feedAllOpen ? 'Свернуть всё' : 'Раскрыть всё'}</button>}
        {feed.length === 0 && !captureEvent && !frame?.journal?.rows.length && <section className="empty"><div className="empty-mark">▧</div><h1>Место для ваших мыслей</h1><p>Создайте первую страницу слева.<br />Записывайте идеи, стройте планы и связывайте заметки.</p><p className="muted">Tessera сохраняет изменения автоматически.</p></section>}
        {[...new Set([...feed.map(day => day.date), ...(frame?.journal?.rows ?? []).filter(row => row.eventUuid !== capture?.uuid).map(row => row.date)])].sort().reverse().map(date => { const day = feed.find(entry => entry.date === date); const rows = (frame?.journal?.rows ?? []).filter(row => row.date === date && row.eventUuid !== capture?.uuid); return day ? <article className="feed-entry" key={day.uuid}>
          <div className="feed-head">
            <button className="feed-fold" aria-expanded={feedOpen.has(day.uuid)} aria-label={`${feedOpen.has(day.uuid) ? 'Свернуть' : 'Раскрыть'} страницу за ${day.date}`} onClick={() => toggleFeedEntry(day.uuid)}><DirectionalArrowIcon direction={feedOpen.has(day.uuid) ? 'down' : 'right'} size={22} /></button>
            <a className="feed-day" href={hrefFor({ kind: 'journal-day', date: day.date })}><CalendarIcon size={18} />{formatJournalDate(day.date, dateFormat)}</a>
            <span className="feed-count">блоков: {day.blocks}</span>
          </div>
          {feedOpen.has(day.uuid) && <ul className="feed-blocks">{sortedChildren(day.uuid, state.blocks.filter(block => block.page === day.uuid)).map(block => <li key={block.uuid}>{block.content.split('\n')[0]}</li>)}</ul>}
          {rows.length > 0 && <div data-event-date={date}>{rows.map(row => <EventRow key={`${row.eventUuid}/${date}`} row={row}/>)}</div>}
        </article> : <section className="event-day-group" key={date}><h2 data-event-date={date}>{formatJournalDate(date, dateFormat)}</h2>{rows.map(row => <EventRow key={`${row.eventUuid}/${date}`} row={row}/>)}</section>; })}
      </nav> : route?.kind === 'projects-index' ? <section className="projects-index"><h1 className="screen-title">Проекты</h1><p>Раздел проектов пока недоступен</p></section> : route?.kind === 'pages-index' || route?.kind === 'knowledge-index' ? <section className="pages-index">
        <h1 className="screen-title">Страницы</h1>
        {/* Одна вложенность: в графе нет отношения «страница-родитель», форма дерева держится под неё,
            чтобы вложенность появилась без смены разметки. */}
        <nav aria-label="Дерево страниц" className="pages-tree">{realPages.length === 0 ? <p className="muted">Обычных страниц пока нет — создайте их слева или откройте день журнала.</p> : <ul>{realPages.map(entry => <li key={entry.uuid}><a href={hrefFor({ kind: 'page', uuid: entry.uuid })}>{entry.content}</a></li>)}</ul>}</nav>
      </section> : route?.kind === 'settings' ? <section className="settings">
        <h1 className="screen-title">Настройки</h1>
        {/* S14 (слово оператора: «пока там просто складываем, затем упорядочим») — минимальный склад:
            формат дат журнала (тот же выбор и то же локальное хранение, что были в сайдбаре) и факты
            локального хранения, переехавшие из футера сайдбара. */}
        <label className="journal-format">Формат дат журнала
          <select aria-label="Формат дат журнала" value={dateFormat} onChange={e => changeFormat(e.target.value)}>{JOURNAL_DATE_FORMATS.map(format => <option key={format} value={format}>{format}</option>)}</select>
        </label>
        <footer className="settings-storage"><span className="status-dot" /> Локальный граф<br /><small>Данные хранятся на этом компьютере</small></footer>
      </section> : <section className="not-found">
        <h1>Адрес не найден</h1>
        {route?.kind === 'journal-day' && <p>Дня журнала <code>{route.date}</code> не существует. Переход по адресу ничего не создаёт — откройте дату в календаре слева.</p>}
        {dayUnderPageDate !== undefined && <p>Под этим адресом стоит день журнала <code>{dayUnderPageDate}</code>. Дни журнала живут в собственном пространстве имён и адресуются датой: <a href={hrefFor({ kind: 'journal-day', date: dayUnderPageDate })}>{`/journal/${dayUnderPageDate}`}</a>.</p>}
        {(route === undefined || (route.kind === 'page' && dayUnderPageAddress === undefined)) && <p>Страница по адресу <code>{path}</code> не найдена — возможно, она была удалена.</p>}
        <p className="muted"><a href={hrefFor({ kind: 'journal-feed' })}>Лента журнала</a> · <a href={hrefFor({ kind: 'pages-index' })}>Все страницы</a></p>
      </section>}
            </>}
      </SectionMain>
    </main>
    </div>
  </div>;
}

function PageTitle({ title, onRename }: { title: string; onRename: (title: string) => void }) {
  const [value, setValue] = useState(title);
  const cancelled = useRef(false);
  return <input className="page-title" aria-label="Название страницы" value={value} maxLength={300} onChange={e => { cancelled.current = false; setValue(e.target.value); }} onBlur={() => { if (cancelled.current || !value.trim()) setValue(title); else onRename(value); cancelled.current = false; }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { cancelled.current = true; setValue(title); e.currentTarget.blur(); } }} />;
}
// TEMP-PROBE(caret-jumps)
function probe(entry: Record<string, unknown>): void {
  const host = window as unknown as { __probe?: Record<string, unknown>[] };
  host.__probe = [...(host.__probe ?? []), { ...entry, at: Math.round(performance.now()) }];
}
// D3/RichBlock: documentToPlainText is contracted to graph-canonical documents; a mid-edit live
// TipTap draft can carry transient shapes (empty list items without `content`) that the domain
// projection legitimately rejects. Reading it happens only in the read-only branch, and an
// unprojectable live draft degrades to blank there — never to a crashed tree.
const projectPlain = (doc: unknown): string => { try { return documentToPlainText(doc as RichDocumentType); } catch { return ''; } };

// R1 + parity: когда документ несёт настоящее форматирование (marks, заголовки, контейнеры,
// выравнивание/стили абзаца, вложенные ссылки) — читающий поверхность обязана показать его
// богатым словарём редактора. Документ из голых абзацев и переносов строк рендерится ровно как
// прежний сырой текст: контракты interior-edit/caret-stability закрепляют за [data-block]
// текстовый узел firstChild с точным `\n`-разделением — ProseMirror-структура его разрушает.
const richFormattedDocument = (candidate: unknown): RichDocumentType | null => {
  if (!richDocumentSchema.safeParse(candidate).success) return null;
  const document = candidate as RichDocumentType;
  const carriesFormatting = (node: RichBlockNode | RichInlineNode): boolean => {
    if (node.type === 'paragraph') {
      if (node.attrs?.align || node.attrs?.style) return true;
      return (node.content ?? []).some(child => carriesFormatting(child));
    }
    if (node.type === 'hardBreak') return false;
    if (node.type === 'text') return Array.isArray(node.marks) && node.marks.length > 0;
    return true;
  };
  return document.content.some(node => carriesFormatting(node)) ? document : null;
};
// The rich document the graph carries for a block, when the snapshot provides one at all.
const snapshotDocument = (block: Block): unknown => (block as Block & { document?: unknown }).document;
const savedBlockDocument = (block: Block | undefined): unknown => block && (snapshotDocument(block) ?? plainTextToDocument(block.content));
// D3/RichBlock: RichBlockEditor validates its document prop through the domain parser on every
// render (rich-block-editor evaluates richDocumentToString synchronously), so one unparseable
// mid-edit draft reaching the editor mount throws inside React render and destroys the whole app
// tree (observed as suite-wide locator hangs recovered only by retry). The editor branch therefore
// receives a guaranteed-parseable document: the candidate when valid, otherwise the committed
// graph document, otherwise the plain projection of the block content. Each degradation is counted
// (window.__tesseraEditorDegraded) and logged for trace forensics; commit validation stays strict.
const safeRichDocument = (candidate: unknown, fallbacks: unknown[]): RichDocumentType => {
  if (isCanonicalRichTableDocument(candidate)||richDocumentSchema.safeParse(candidate).success) return candidate as RichDocumentType;
  const counter = window as unknown as Record<string, unknown>;
  Reflect.set(counter, '__tesseraEditorDegraded', (typeof counter.__tesseraEditorDegraded === 'number' ? counter.__tesseraEditorDegraded : 0) + 1);
  try { console.debug('[tessera] non-canonical editor document:', JSON.stringify(candidate)?.slice(0, 500)); } catch { /* diagnostic only */ }
  for (const fallback of fallbacks) {
    if (richDocumentSchema.safeParse(fallback).success) return fallback as RichDocumentType;
  }
  return plainTextToDocument('');
};
function RichBlock(props:Parameters<typeof RichBlockContent>[0]&{actions:BlockActionOptions}){
  const journal=props.onMetadata && props.onOpenBlock ? {
    open:props.onOpenBlock,path:!!props.onPath,
    metadata:{value:props.block.metadata??{kind:'note' as const},onChange:props.onMetadata}
  }:undefined;
  return <BlockActionScope journal={journal} uuid={props.block.uuid} options={props.actions}>{footer=><RichBlockContent {...props} actionFooter={footer}/>}</BlockActionScope>;
}

function RichBlockContent({ actionFooter, basicView, onBasicView, basicDescendants, captureEditor, graphId, folded, onToggleContent, block, draft, focus, epoch, onDraft, onCommit, onSectionInsert, onPrepareTableAction,registerTablePreferences, max, onActivate, onToggleMax, onEndPass, childCount, onEscapePass }: {
  onOpenBlock?:()=>void; onPath?:boolean; actionFooter?: React.ReactNode; basicView?: BasicBlockState; onBasicView?: (state: BasicBlockState) => void; basicDescendants?: BasicDescendants;
  onMetadata?:(patch:import('@tessera-ts/domain').JournalBlockMetadataPatch)=>Promise<void>;
  folded: boolean; onToggleContent: () => void;
  captureEditor: React.MutableRefObject<ActiveEditorCapture | undefined>;
  graphId: string | undefined;
  block: Block; draft: unknown; focus: Focus | undefined; epoch: number; onDraft: (blockId: string, document: unknown) => void; onCommit: (blockId: string, document: unknown) => void; max: boolean; onActivate: (caret?: number) => void; onToggleMax: () => void; onEndPass: () => void;
  childCount: number; onEscapePass: (block: Block, liveDocument: unknown) => void;
  onSectionInsert: (uuid: string) => void;
  onPrepareTableAction: (uuid: string,stage2Sort?:boolean) => Promise<boolean>;
  registerTablePreferences:(uuid:string,acknowledge:TablePreferenceAcknowledger)=>(()=>void);
}) {
  const editorRef = useRef<RichEditorInstance>(null);
  const mutationHost = useRef<HTMLDivElement>(null);
  const mutationIntent = useRef(false);
  const passDocument = useRef<RichDocumentType | undefined>(undefined);
  const normalizedPassEntry=useRef<RichEditorInstance['state']['doc']|undefined>(undefined);
  const canonicalPassDocument=useRef<{source:RichDocumentType;canonical:RichDocumentType}|undefined>(undefined);
  const passTablePresence=useRef<{source:RichDocumentType;value:boolean}|undefined>(undefined);
  const readingDisclosure = useRef<SectionDisclosureSnapshot | undefined>(undefined);
  const readingTableCaret = useRef<{ documentKey: string; target: RichTableCaret } | undefined>(undefined);
  const readingEmptyCaret = useRef<{ documentKey: string; target: RichEmptyRowCaret } | undefined>(undefined);
  const [, refreshSectionDisclosure] = useState(0);
  const disclosurePreference = useMemo(() => ({
    current: undefined as SectionDisclosureSnapshot | undefined,
    stored: graphId === undefined ? undefined : readSectionDisclosurePreference(graphId, block.uuid),
  }), [graphId, block.uuid]);
  const editorEntry = useRef<{ document: RichDocumentType; persistDisclosure: boolean } | undefined>(undefined);
  // add-editor-menu M2/M3: «Меню редактора» скрыто по умолчанию в каждом проходе редактирования
  // и показывается Ctrl+Shift+P. Шорткат сопоставляется по физическому положению клавиши
  // (event.code), поэтому работает одинаково на любой раскладке — русская «З» на той же клавише
  // переключает меню так же, как английская P.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const active = focus?.uuid === block.uuid;
  const bodyFontSize = basicView ? 16 : undefined;
  const [,refreshMenu] = useState(0);
  const styleIntent=useRef<ReturnType<typeof captureRowStyleIntent>|undefined>(undefined);
  const fontIntent=useRef<ReturnType<typeof captureRowTypographyIntent>|undefined>(undefined);
  const sizeEditing=useRef(false),sizeDirty=useRef(false);
  const [sizeDraft,setSizeDraft]=useState(''),[sizeError,setSizeError]=useState('');
  const observedSize=active&&editorRef.current?rowTypographyContext(editorRef.current.state,bodyFontSize).fontSize:null;
  useEffect(()=>{if(!sizeEditing.current){setSizeDraft(observedSize===null?'':String(observedSize));setSizeError('');}},[observedSize,active,menuOpen]);
  useEffect(()=>{const editor=editorRef.current;if(!active||!editor)return;const sync=()=>{if(menuOpen)refreshMenu(v=>v+1);},tableEscape=()=>setMenuOpen(false);editor.view.dom.addEventListener('tessera:table-escape',tableEscape);editor.on('selectionUpdate',sync);editor.on('transaction',sync);sync();return()=>{editor.view.dom.removeEventListener('tessera:table-escape',tableEscape);editor.off('selectionUpdate',sync);editor.off('transaction',sync);styleIntent.current?.release();styleIntent.current=undefined;fontIntent.current?.release();fontIntent.current=undefined;sizeEditing.current=false;sizeDirty.current=false;};},[active,menuOpen,block.uuid]);

  // add-editor-menu M9: menuOpen живет в RichBlock, который НЕ пересоздается на каждый проход
  // (ключ прохода стоит на RichBlockEditor), поэтому выход из прохода с открытым меню оставлял бы
  // его открытым навсегда. Вне прохода меню принудительно закрыто — каждый вход начинается с
  // выключенным меню.
  useEffect(() => { if (!active) setMenuOpen(false); }, [active]);
  const raw = snapshotDocument(block);
  // A pending (possibly session-restored) draft outranks the committed snapshot — the user must
  // keep seeing exactly what they typed until the autosave commit replaces it.
  const initial: RichDocumentType = (draft as RichDocumentType) ?? (raw as RichDocumentType) ?? plainTextToDocument(block.content);
  const tableInput=useMemo(()=>safeRichDocument(initial,[raw,plainTextToDocument(block.content)]),[initial,raw,block.content]),tableAccepted=useMemo(()=>safeRichDocument(raw,[plainTextToDocument(block.content)]),[raw,block.content]);
  const tableViews=useRichTableViews(graphId,block.uuid,tableInput,tableAccepted,draft!==undefined,editorRef,()=>onPrepareTableAction(block.uuid,true),mutationHost);
  useEffect(()=>tableViews.hasTables?registerTablePreferences(block.uuid,tableViews.acknowledge):undefined,[block.uuid,registerTablePreferences,tableViews.acknowledge,tableViews.hasTables]);
  const documentForPass=(candidate:unknown):unknown=>{
    const original=passDocument.current,entry=normalizedPassEntry.current;
    if(original&&entry&&editorRef.current?.state.doc.eq(entry)){
      if(canonicalPassDocument.current?.source===original)return canonicalPassDocument.current.canonical;
      if(passTablePresence.current?.source!==original)passTablePresence.current={source:original,value:hasRichTableContent(original)};
      if(!passTablePresence.current.value)return candidate;
      if(isCanonicalRichTableDocument(candidate)&&sameDocument(candidate,original)){canonicalPassDocument.current={source:original,canonical:candidate};return candidate;}
      return original;
    }
    return candidate;
  };
  const storedDisclosureFor = (key: string) => {
    const { stored } = disclosurePreference;
    return stored && stored.fingerprint === sectionDocumentFingerprint(key) ? stored.flags : undefined;
  };
  const disclosureFor = (document: RichDocumentType, handoff?: SectionDisclosureSnapshot) => {
    const { current, stored } = disclosurePreference;
    if (!current && !stored && !handoff) return undefined;
    const key = sectionDisclosureDocumentKey(document);
    if (key === undefined) return undefined;
    if (handoff?.documentKey === key) return handoff.flags;
    if (current?.documentKey === key) return current.flags;
    return storedDisclosureFor(key);
  };
  const rememberDisclosure = (flags: ReadonlyMap<string, boolean>, document: unknown, persist: boolean) => {
    if (flags.size === 0) return;
    const documentKey = sectionDisclosureDocumentKey(document);
    if (documentKey === undefined) return;
    const snapshot = { documentKey, flags };
    disclosurePreference.current = snapshot;
    if (persist && graphId !== undefined) disclosurePreference.stored = saveSectionDisclosurePreference(graphId, block.uuid, snapshot);
  };
  const rememberEditorDisclosure = (persist: boolean, draftDocument?: unknown) => {
    const editor = editorRef.current;
    if (!editor || editor.isDestroyed) return;
    const flags = editorSectionDisclosure(editor.state);
    if (flags.size === 0) return;
    const document = mutationIntent.current
      ? canonicalizeEditorDocument(draftDocument ?? canonicalTableDraft(sectionDocumentFromEditor(editor.getJSON())))
      : editorEntry.current?.document;
    rememberDisclosure(flags, document, persist);
  };
  const onReadingDisclosureChange = useCallback((section: HTMLDetailsElement) => {
    const surface = section.closest<HTMLElement>('[data-block]');
    if (!surface) return;
    rememberDisclosure(readSectionDisclosure(surface), initial, true);
    refreshSectionDisclosure(version => version + 1);
  }, [initial, graphId, block.uuid, disclosurePreference]);
  useLayoutEffect(() => {
    if (!active) {
      editorEntry.current = undefined;
      return;
    }
    if (editorEntry.current) return;
    const key = disclosurePreference.stored && sectionDisclosureDocumentKey(initial);
    editorEntry.current = { document: initial, persistDisclosure: key !== undefined && storedDisclosureFor(key) !== undefined };
  }, [active, initial, disclosurePreference]);
  useEffect(() => {
    if (active) {
      readingDisclosure.current = undefined;
      readingEmptyCaret.current = undefined;
      readingTableCaret.current = undefined;
    }
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const readDocument = () => {editorRef.current?.view.dom.dispatchEvent(new Event('tessera:table-finish-resize'));return({ uuid: block.uuid, document: mutationIntent.current && editorRef.current ? documentForPass(canonicalizeEditorDocument(canonicalTableDraft(sectionDocumentFromEditor(editorRef.current.getJSON())))) : (passDocument.current ?? initial) });};
    const capture = Object.assign(readDocument, {
      uuid: block.uuid,
      retainDisclosure: () => rememberEditorDisclosure(false),
      undoDraft: () => {
        const editor = editorRef.current;
        if (!editor || editor.isDestroyed || !editor.isEditable || !editor.view.dom.isConnected) return false;
        if (editor.view.dom.dispatchEvent(new Event('tessera:undo-paste', { cancelable: true }))) return false;
        editor.view.focus();
        return true;
      },
    });
    captureEditor.current = capture;
    return () => { if (captureEditor.current === capture) captureEditor.current = undefined; };
  }, [active, block.uuid, initial, captureEditor, graphId, disclosurePreference]);
  // Initialization may normalize list structure; untouched confirmation uses current canonical
  // input (including a delivered foreign snapshot), keeping the live editor and caret unchanged.
  if (!active) { mutationIntent.current = false; passDocument.current = undefined; normalizedPassEntry.current=undefined; canonicalPassDocument.current=undefined; passTablePresence.current=undefined; }
  else if (!mutationIntent.current || passDocument.current === undefined) passDocument.current = initial;
  useEffect(() => {
    const host = mutationHost.current;
    if (!active || !host) return;
    const markMutation = (event:Event) => {if(event.target instanceof Element&&event.target.closest('[data-rich-table-view-controls]'))return;mutationIntent.current = true;};
    const events = ['beforeinput', 'input', 'compositionstart', 'paste', 'cut', 'drop'];
    for (const name of events) host.addEventListener(name, markMutation, true);
    return () => { for (const name of events) host.removeEventListener(name, markMutation, true); };
  }, [active]);
  const toolbar = (action: (editor: RichEditorInstance) => void, mutates = true) => (e: React.MouseEvent) => { e.preventDefault(); const ed = editorRef.current; if (ed) { if (mutates) mutationIntent.current = true; action(ed); ed.view.focus(); } };
  // M4: высота панели равна высоте одной строки текущего блока — измеряется с самой поверхности
  // редактирования, а не фиксируется числом.
  useEffect(() => {
    if (!menuOpen) return;
    const menu = menuRef.current;
    const surface = editorRef.current?.view.dom as HTMLElement | undefined;
    if (!menu || !surface) return;
    const lineHeight = parseFloat(getComputedStyle(surface).lineHeight);
    if (Number.isFinite(lineHeight) && lineHeight > 0) menu.style.height = `${lineHeight}px`;
  }, [menuOpen]);
  // M7: при открытом МР каретка никогда не остаётся под панелью — если выделение ушло вверх под
  // меню, панель прокрутки доскроллирует содержимое вниз ровно на недостающий зазор. Коррекция
  // гонится и сразу после открытия (липкий пин может накрыть каретку в момент появления).
  useEffect(() => {
    if (!menuOpen) return;
    const keepCaretBelowMenu = () => {
      const menu = menuRef.current;
      const surface = editorRef.current?.view.dom as HTMLElement | undefined;
      if (!menu || !surface) return;
      const selection = document.getSelection();
      if (!selection || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      if (!surface.contains(range.startContainer)) return;
      const caret = range.getBoundingClientRect();
      if (caret.top === 0 && caret.bottom === 0) return;
      const menuBottom = menu.getBoundingClientRect().bottom;
      if (caret.top >= menuBottom - 1) return;
      const scroller = (max ? menu.closest('.block-row.max') : null) ?? document.querySelector('main');
      if (scroller) (scroller as HTMLElement).scrollTop -= menuBottom - caret.top;
    };
    keepCaretBelowMenu();
    document.addEventListener('selectionchange', keepCaretBelowMenu);
    return () => document.removeEventListener('selectionchange', keepCaretBelowMenu);
  }, [menuOpen, max]);
  // add-editor-menu M13: возврат в окно возвращает фокус на редактируемую поверхность — последний
  // логичный элемент активного прохода, пока он доступен и фокус не перехвачен другим контролом;
  // preventScroll не даёт возврату прыгнуть скроллом.
  useEffect(() => {
    if (focus?.uuid !== block.uuid) return;
    const restoreOnWindowFocus = () => {
      const surface = editorRef.current?.view.dom as HTMLElement | undefined;
      if (!surface || !surface.isConnected) return;
      const holder = document.activeElement;
      if (holder === surface) return;
      if (holder instanceof HTMLElement && holder !== document.body && holder !== document.documentElement) return;
      surface.focus({ preventScroll: true });
    };
    window.addEventListener('focus', restoreOnWindowFocus);
    return () => window.removeEventListener('focus', restoreOnWindowFocus);
  }, [focus?.uuid, block.uuid]);
  // add-editor-menu M2/M3 + add-block-structure-keys: обёртка прохода владеет и меню-шорткатом,
  // и пятью структурными клавишами. Все совпадения идут по физическому коду клавиши (как KeyP у
  // Ctrl+Shift+P), поэтому работают одинаково на любой раскладке; preventDefault ставится только
  // на схваченные комбинации, чтобы не ломать обычную навигацию каретки (Ctrl+←/→).
  // Приоритет Escape: открытая МР закрывается только меню (стоящий пин); при закрытой — пустое
  // содержание снимает фокус и удаляет лист через тот же settle, непустое ничего структурно
  // не меняет.
  const onPassKeys = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if(e.target instanceof Element&&e.target.closest('[data-rich-table-view-controls]'))return;
    if(e.key==='Escape'&&e.defaultPrevented&&editorRef.current&&richTableAtSelection(editorRef.current.state))return;
    if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.code==='F10'&&editorRef.current&&richTableAtSelection(editorRef.current.state)){e.preventDefault();setMenuOpen(true);requestAnimationFrame(()=>{const trigger=menuRef.current?.querySelector<HTMLButtonElement>('.rich-table-controls > [data-editor-menu-group="Таблица"] > button');trigger?.focus();if(trigger?.getAttribute('aria-expanded')!=='true')trigger?.click();});return;}
    if(e.target instanceof Element&&e.target.closest('button,select')){if(e.key==='Escape'&&menuOpen){e.preventDefault();setMenuOpen(false);editorRef.current?.view.focus();}return;}
    if ((e.key === 'Home' || e.key === 'End') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const editor = editorRef.current; const selection = document.getSelection();
      if (editor && selection?.anchorNode && editor.view.dom.contains(selection.anchorNode) && typeof selection.modify === 'function') {
        e.preventDefault();
        // Preserve the browser's visual line boundaries, then publish that exact position before
        // the recent-focus observer can mistake a deliberate Home for a browser selection reset.
        selection.modify(e.shiftKey ? 'extend' : 'move', e.key === 'Home' ? 'backward' : 'forward', 'lineboundary');
        if (selection.anchorNode && selection.focusNode) {
          const anchor = editor.view.posAtDOM(selection.anchorNode, selection.anchorOffset);
          const head = editor.view.posAtDOM(selection.focusNode, selection.focusOffset);
          editor.commands.setTextSelection({ from: anchor, to: head });
        }
        return;
      }
    }
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyP') { e.preventDefault(); setMenuOpen(current => !current); return; }
    if (e.key === 'Escape') {
      if (menuOpen) { setMenuOpen(false); return; }
      const live = editorRef.current ? canonicalizeEditorDocument(canonicalTableDraft(sectionDocumentFromEditor(editorRef.current.getJSON()))) : initial;
      if (projectPlain(live).trim().length === 0 && !hasRichTableContent(live)) { e.preventDefault(); onEscapePass(block, live); }
      return;
    }


  };
  // Only the focused block mounts a TipTap editor; every other block renders a
  // lightweight read-only surface. Clicking it activates editing on demand — measured on
  // mousedown, because the browser focuses the surface before `click` is delivered and that focus
  // already swaps the surface out, so by click time there is nothing left to locate the caret in.
  if (focus?.uuid !== block.uuid) {
    const disclosure = disclosureFor(initial);
    const onDisclosureChange = onReadingDisclosureChange;
    const activateSurface = (surface: HTMLElement, caret?: ReaderCaretHit) => {
      const flags = readSectionDisclosure(surface);
      const documentKey = flags.size > 0 || caret?.emptyRow || caret?.tableCell ? sectionDisclosureDocumentKey(initial) : undefined;
      readingDisclosure.current = documentKey !== undefined && flags.size > 0 ? { documentKey, flags } : undefined;
      readingTableCaret.current = documentKey !== undefined && caret?.tableCell ? { documentKey, target: caret.tableCell } : undefined;
      readingEmptyCaret.current = documentKey !== undefined && caret?.emptyRow ? { documentKey, target: caret.emptyRow } : undefined;
      onActivate(caret?.offset);
    };
    const activation = {
      onMouseDown: (event: React.MouseEvent<HTMLDivElement>) => {
        if (event.button === 0) activateSurface(event.currentTarget, readerCaretAtPoint(event.currentTarget, event.clientX, event.clientY));
      },
      onActivate: (event: ReactFocusEvent<HTMLDivElement>) => activateSurface(event.currentTarget),
    };
    // refine-zoom-and-journal-pages R1: the read-only surface renders the rich document with the
    // editor's visual vocabulary instead of collapsing it to plain text — but only when the
    // document carries formatting; bare paragraphs stay on the shipped raw-text projection.
    const plainText = projectPlain(initial);
    const formattedDocument = richFormattedDocument(initial);
    if (basicView && onBasicView) {
      const projection = projectBlockContent(initial, plainText || block.content);
      // Canonical paragraph separators are semantic, not browser line breaks. Render paragraphs
      // as elements in this new presentation, including documents without inline formatting.
      const basic=<BasicBlockView actionFooter={actionFooter} uuid={block.uuid} projection={projection} state={basicView} {...(basicDescendants ? { descendants: basicDescendants } : {})} onChange={onBasicView} full={projection.valid ? <RichReadonlyView document={initial} tableViewPreferences={tableViews.store} disclosure={disclosure} onDisclosureChange={onDisclosureChange} /> : (plainText || block.content || ' ')} {...activation} />;
      return tableViews.hasTables?<div className="rich-block-wrap rich-table-block-view">{tableViews.panels}{basic}</div>:basic;
    }
    // add-block-structure-keys D6: ключи слотов разводят read-поверхность и панель МР по разным
    // DOM-узлам — без них React переиспользует узел панели (тот же тип div в слоте 0) под чтение,
    // и императивная высота панели с него не снимается, обрезая многострочный блок до одной строки.
    return <div className="rich-block-wrap rich-block-wrap--content-view">
      {tableViews.panels}
      <BlockContentView key="read" uuid={block.uuid} projection={projectBlockContent(initial, plainText)} folded={folded} max={max} onToggle={onToggleContent} full={formattedDocument ? <RichReadonlyView document={formattedDocument} tableViewPreferences={tableViews.store} disclosure={disclosure} onDisclosureChange={onDisclosureChange} /> : (plainText || ' ')} {...activation} />
      {actionFooter && <div className="block-action-footer">{actionFooter}</div>}<button key="expand" type="button" className="block-expand" aria-label={max ? 'Выйти из полноэкранного блока' : 'Развернуть блок на весь экран'} title={max ? 'Выйти из полноэкранного блока' : 'Развернуть на весь экран'} onClick={e => { e.preventDefault(); e.stopPropagation(); onToggleMax(); }}><DirectionalArrowIcon direction={max ? 'down' : 'up'} /></button>
    </div>;
  }
  // add-editor-menu M8: уход фокуса на элемент вне блока завершает проход так же, как коммит —
  // черновик уходит в очередь сохранения, focus очищается. Фокус внутри обёртки (кнопки самого
  // меню) проход не закрывает, иначе каждое нажатие кнопки убивало бы свой проход.
  // add-editor-menu M13: деактивация окна — переключение на другое приложение или панель
  // разработчика Electron — доходит как focusout без relatedTarget и проход НЕ завершает:
  // состояние блока, МР и фокусные стили остаются без изменений; проход закрывает только уход
  // фокуса на реальный элемент вне обёртки.
  const endPassOnOutsideBlur = (e: ReactFocusEvent<HTMLDivElement>) => {
    if (!(e.relatedTarget instanceof Node)) return;
    if (e.currentTarget.contains(e.relatedTarget)) return;
    if(e.relatedTarget instanceof Element&&e.relatedTarget.closest(`[data-rich-table-view-controls][data-table-owner-block="${block.uuid}"]`))return;
    if (e.relatedTarget instanceof Element && e.relatedTarget.closest('.block-actions-menu')) return;
    if (e.relatedTarget instanceof Element && e.relatedTarget.closest('[data-shortcut-help]')) return;
    onEndPass();
  };
  const passHandlers = { onKeyDownCapture: (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // Close the innermost menu before TipTap's table Escape handler sees the key.
    // Fields inside popups retain their own Escape cancellation first.
    if(event.key==='Escape'&&!event.defaultPrevented&&!(event.target instanceof Element&&event.target.closest('.editor-menu-popover,[data-rich-table-view-controls]'))){
      const popups=menuRef.current?.querySelectorAll<HTMLDivElement>('.editor-menu-popover:popover-open');
      const popup=popups?.[popups.length-1];
      if(popup){event.preventDefault();event.stopPropagation();popup.hidePopover();popup.parentElement?.querySelector<HTMLButtonElement>(':scope > .editor-menu-trigger')?.focus({preventScroll:true});return;}
    }
    if(event.target instanceof Element&&event.target.closest('button,select,input'))return;
    // Presentation controls are outside the editable document and never create a content intention.
    if (basicView && (!(event.target instanceof Node) || !editorRef.current?.view.dom.contains(event.target))) return;
    const tableToolbar=event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&event.code==='F10';
    if (!contentMutationKey(event)&&!tableToolbar) return;
    if(!tableToolbar)mutationIntent.current = true;
    const editor = editorRef.current; const selection = document.getSelection();
    if (!editor || !selection?.anchorNode || !selection.focusNode || !editor.view.dom.contains(selection.anchorNode) || !editor.view.dom.contains(selection.focusNode)) return;
    const anchor = editor.view.posAtDOM(selection.anchorNode, selection.anchorOffset);
    const head = editor.view.posAtDOM(selection.focusNode, selection.focusOffset);
    if (Math.max(anchor, head) <= editor.state.doc.content.size && (editor.state.selection.anchor !== anchor || editor.state.selection.head !== head)) editor.commands.setTextSelection({ from: anchor, to: head });
  }, onKeyDown: onPassKeys, onBlur: endPassOnOutsideBlur };
  const liveEditor=editorRef.current;
  const rowContext=liveEditor?rowStyleContext(liveEditor.state):{available:false,level:0,reason:'Нет текстовой строки'};
  const fontContext=liveEditor?rowTypographyContext(liveEditor.state,bodyFontSize):{available:false,fontFamily:null,fontSize:null,reason:'Нет текстовой строки'};
  const customSize=liveEditor?.state.selection.$from.parent.attrs.style?.fontSizeOverride!==undefined;
  const insertionReason=liveEditor?sectionInsertionReason(liveEditor.state):'Редактор не готов';
  const insertionHint=liveEditor?.state.selection.empty
    ?'Вставить секцию в позиции курсора':'Перенести выделенный текст в секцию';
  const insertSection=(event:React.MouseEvent<HTMLButtonElement>)=>{
    event.preventDefault();
    const editor=editorRef.current;
    if(!active||!editor||editor.isDestroyed||!editor.isEditable||!editor.view.dom.isConnected)return;
    if(insertRichSection(editor.state,tr=>{onSectionInsert(block.uuid);mutationIntent.current=true;editor.view.dispatch(tr);}))editor.view.focus();
  };
  const rememberStyle=()=>{styleIntent.current?.release();styleIntent.current=liveEditor?captureRowStyleIntent(liveEditor):undefined;};
  const captureFont = (editor: RichEditorInstance) => captureRowTypographyIntent(editor, () => { mutationIntent.current = true; }, bodyFontSize);
  const rememberFont=()=>{fontIntent.current?.release();fontIntent.current=liveEditor?captureFont(liveEditor):undefined;};
  const applyFont=(patch:{fontFamily?:string;fontSize?:number},restoreFocus=true)=>{const editor=editorRef.current,intent=fontIntent.current;fontIntent.current=undefined;if(!editor)return false;const actual=intent??captureFont(editor);const applied=actual.apply(editor,patch,restoreFocus);actual.release();return applied;};
  const commitSize=(restoreFocus:boolean)=>{if(!sizeDirty.current){fontIntent.current?.release();fontIntent.current=undefined;if(restoreFocus)editorRef.current?.view.focus();return true;}const value=Number(sizeDraft);if(!/^\d+$/.test(sizeDraft)||!Number.isInteger(value)||value<1||value>512){setSizeError('Введите целое число от 1 до 512 px');return false;}sizeDirty.current=false;setSizeError('');const result=applyFont({fontSize:value},restoreFocus);if(!result)setSizeError('Строка больше недоступна для форматирования');return result;};
  const editorMenu = menuOpen ? <div key="menu" ref={menuRef} className="rich-toolbar rich-toolbar--typography rich-toolbar--compact" role="toolbar" aria-label="Меню редактирования" aria-orientation="horizontal" contentEditable={false} suppressContentEditableWarning onMouseDown={e => {if(!(e.target instanceof Element)||!e.target.closest('[data-rich-menu-focus]'))e.preventDefault();}}>
      <button type="button" aria-pressed={liveEditor?.isActive('bold')??false} title="Жирный" aria-label="Жирный" onClick={toolbar(ed => ed.chain().focus().toggleBold().run())}><EditorMenuIcon name="bold"/></button>
      <button type="button" aria-pressed={liveEditor?.isActive('italic')??false} title="Курсив" aria-label="Курсив" onClick={toolbar(ed => ed.chain().focus().toggleItalic().run())}><EditorMenuIcon name="italic"/></button>
      <span className="editor-menu-divider" aria-hidden="true"/>
      <EditorMenuGroup label="Текст" icon="text" hint="Текст: стиль строки, шрифт, размер и списки">
      <select data-rich-menu-focus aria-label="Стиль строки" title={rowContext.reason||'Стиль текущей строки'} disabled={!rowContext.available} value={customSize?`${rowContext.level}-custom`:rowContext.level} onPointerDown={rememberStyle} onFocus={rememberStyle} onChange={event=>{const editor=editorRef.current;if(!editor||!rowStyleContext(editor.state).available)return;const level=Number(event.currentTarget.value);if(rowStyleContext(editor.state).level!==level||customSize)mutationIntent.current=true;const intent=styleIntent.current??captureRowStyleIntent(editor);intent.apply(editor,level);intent.release();styleIntent.current=undefined;}}>{customSize&&<option value={`${rowContext.level}-custom`} disabled hidden>{rowContext.level?`Heading ${rowContext.level}`:'Обычный текст'} · свой размер</option>}<option value="0">Обычный текст</option>{[1,2,3,4,5,6].map(level=><option key={level} value={level}>Heading {level}</option>)}</select>
      <label className="rich-font-field">Шрифт <select data-rich-menu-focus aria-label="Шрифт" title={fontContext.reason||'Шрифт текущей строки'} disabled={!fontContext.available} value={fontContext.fontFamily??''} onPointerDown={rememberFont} onFocus={rememberFont} onChange={event=>{applyFont({fontFamily:event.currentTarget.value});}}><option value="" disabled>Смешанный</option>{fontFamilies.map(family=><option value={family} key={family}>{family==='serif'?'С засечками':family==='monospace'?'Моноширинный':family}</option>)}{fontContext.fontFamily&&!fontFamilies.some(f=>f===fontContext.fontFamily)&&<option value={fontContext.fontFamily}>{fontContext.fontFamily}</option>}</select></label>
      <label className="rich-font-field">Размер, px <input data-rich-menu-focus type="number" inputMode="numeric" min="1" max="512" step="1" aria-label="Размер шрифта" title={sizeError||fontContext.reason||'Размер текущей строки в пикселях'} aria-invalid={!!sizeError} placeholder={fontContext.available?'Смешанный':'—'} disabled={!fontContext.available} value={sizeDraft} onFocus={()=>{sizeEditing.current=true;sizeDirty.current=false;setSizeError('');setSizeDraft(fontContext.fontSize===null?'':String(fontContext.fontSize));rememberFont();}} onChange={event=>{sizeDirty.current=true;setSizeDraft(event.currentTarget.value);setSizeError('');}} onKeyDown={event=>{event.stopPropagation();if(event.key==='Enter'){event.preventDefault();if(commitSize(true))sizeEditing.current=false;}else if(event.key==='Escape'){event.preventDefault();sizeDirty.current=false;sizeEditing.current=false;setSizeError('');setSizeDraft(fontContext.fontSize===null?'':String(fontContext.fontSize));fontIntent.current?.release();fontIntent.current=undefined;editorRef.current?.view.focus();}}} onBlur={()=>{sizeEditing.current=false;if(!commitSize(false)){sizeDirty.current=false;setSizeDraft(fontContext.fontSize===null?'':String(fontContext.fontSize));fontIntent.current?.release();fontIntent.current=undefined;}}}/></label>
      {sizeError&&<span className="rich-font-error" role="alert">{sizeError}</span>}
      <button type="button" title="Список" aria-label="Список" onClick={toolbar(ed => ed.chain().focus().toggleBulletList().run())}>•≡</button>
      <button type="button" title="Очистить формат" aria-label="Очистить формат" onClick={toolbar(ed => ed.chain().focus().unsetAllMarks().run())}>⌦</button>
      </EditorMenuGroup>
      <RichTableControls editor={liveEditor} beforeAction={() => onPrepareTableAction(block.uuid)} onBoundary={() => onSectionInsert(block.uuid)} onMutation={() => { mutationIntent.current = true; }}>      <button data-rich-menu-focus type="button" aria-label="Вставить секцию" title={insertionReason||insertionHint} disabled={!!insertionReason} onMouseDown={event=>{if(liveEditor?.view.hasFocus())event.preventDefault();}} onClick={insertSection}>＋ Секция</button>
      <button data-rich-menu-focus type="button" aria-label="Убрать секцию" title={liveEditor&&sectionAtSelection(liveEditor.state)?'Сохранить заголовок и текст без оболочки секции':'Установите курсор внутри редактируемой секции'} disabled={!liveEditor||!sectionAtSelection(liveEditor.state)} onClick={toolbar(ed=>{unwrapRichSection(ed.state,tr=>ed.view.dispatch(tr));})}>Убрать секцию</button></RichTableControls>
      {liveEditor&&richTableAtSelection(liveEditor.state)&&<button data-rich-menu-focus type="button" aria-label="Вид текущей таблицы" onClick={()=>{const index=liveEditor.state.selection.$from.index(0);document.querySelector<HTMLButtonElement>(`[data-table-owner-block="${block.uuid}"][data-table-owner-index="${index}"] [data-table-view-trigger]`)?.click();}}>Вид таблицы</button>}
      <span className="editor-menu-spacer"/>
      {!basicView && <button type="button" title={max ? 'Свернуть блок' : 'Развернуть блок на весь экран'} aria-label={max ? 'Свернуть блок' : 'Развернуть блок на весь экран'} onClick={toolbar(() => onToggleMax(), false)}><EditorMenuIcon name={max ? 'collapse' : 'expand'} /></button>}
    </div> : null;
  // Stable editor key preserves the active DOM and caret through presentation changes.
  const pointer = readingEmptyCaret.current;
  const editorBody = <RichBlockEditor key={block.uuid + ':' + (focus?.uuid === block.uuid ? 'open' : epoch)} blockId={block.uuid} onReady={editor=>{if(!normalizedPassEntry.current)normalizedPassEntry.current=editor.state.doc;}} tableViewAdapter={tableViews.adapter} document={tableInput} acknowledgedDocument={tableAccepted} focused={focus?.uuid === block.uuid} caret={focus?.offset} editorRef={editorRef}
    onTableBoundary={()=>{onSectionInsert(block.uuid);mutationIntent.current=true;}}
    initialTableCaret={readingTableCaret.current && readingTableCaret.current.documentKey === sectionDisclosureDocumentKey(initial) ? readingTableCaret.current.target : undefined}
    initialEmptyRowCaret={pointer && pointer.documentKey === sectionDisclosureDocumentKey(initial) ? pointer.target : undefined}
    initialSectionDisclosure={disclosureFor(initial, readingDisclosure.current)}
      onSectionToggle={() => {
        if (editorEntry.current) editorEntry.current.persistDisclosure = true;
        rememberEditorDisclosure(true);
      }}
      onDraft={(blockId, document) => {
        if (!mutationIntent.current) {normalizedPassEntry.current=editorRef.current?.state.doc;return;}
        const candidate=documentForPass(document);onDraft(blockId, candidate);
        rememberEditorDisclosure(editorEntry.current?.persistDisclosure === true, candidate);
      }} onCommit={commit => onCommit(block.uuid, mutationIntent.current ? documentForPass({ ...commit.document, schema: 1 }) : (passDocument.current ?? initial))} />;
  if (basicView && onBasicView) return <BasicBlockView actionFooter={actionFooter} uuid={block.uuid} projection={projectBlockContent(initial, projectPlain(initial) || block.content)} state={basicView} full={<RichReadonlyView document={initial} />} {...(basicDescendants ? { descendants: basicDescendants } : {})} editing={{ content: editorBody, menu: tableViews.hasTables ? <>{tableViews.panels}{editorMenu}</> : editorMenu, host: mutationHost, handlers: passHandlers }} onChange={onBasicView} onMouseDown={() => {}} onActivate={() => {}} />;
  return <div ref={mutationHost} className={menuOpen ? 'rich-block-wrap rich-block-wrap--menu' : 'rich-block-wrap'} data-max={max || undefined} {...passHandlers}>{tableViews.panels}{editorMenu}{editorBody}{actionFooter && <div className="block-action-footer">{actionFooter}</div>}</div>;
}
type RichDocumentType = import('@tessera-ts/domain').RichDocument;
type TablePreferenceAcknowledger=(document:unknown,pendingDraft:boolean)=>Promise<void>;
type ActiveEditorCapture = (() => { uuid: string; document: unknown }) & {
  uuid: string;
  retainDisclosure: () => void;
  undoDraft: () => boolean;
};
// add-editor-menu M14: общий фокусный контракт приложения — переключение на другое приложение
// (или на панель разработчика Electron) не меняет ни фокус, ни состояния элементов, ни фокусные
// стили — ни для одного элемента, с открытой МР или без неё. Реальная деактивация снимает с
// элемента живой :focus (синтетический dispatchEvent этого не делает, поэтому пины §8 дефект не
// ловили), поэтому контракт ведёт свой след: targetless-потеря (capture focusout без
// relatedTarget либо blur окна) помечает потерянный элемент data-focus-held и корень
// data-window-inactive, зеркальные CSS-правила держат прежние фокусные цвета, возврат
// (window focus) возвращает реальный фокус удержанному элементу, пока он доступен и не
// перехвачен другим контролом, а любой настоящий focusin — навигация внутри приложения — снимает
// метки, так что фокусные стили продолжают переезжать с элемента на элемент.
function installHeldFocusContract(): void {
  let holder: Element | null = null;
  document.addEventListener('focusin', e => {
    if (holder && holder !== e.target) holder.removeAttribute('data-focus-held');
    holder = e.target instanceof Element ? e.target : null;
    document.documentElement.removeAttribute('data-window-inactive');
  }, true);
  document.addEventListener('focusout', e => {
    if (e.relatedTarget !== null || !(e.target instanceof Element) || !e.target.isConnected) return;
    holder = e.target;
    holder.setAttribute('data-focus-held', '');
    document.documentElement.setAttribute('data-window-inactive', '');
  }, true);
  window.addEventListener('blur', () => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || active === document.body || active === document.documentElement || !active.isConnected) return;
    holder = active;
    holder.setAttribute('data-focus-held', '');
    document.documentElement.setAttribute('data-window-inactive', '');
  });
  window.addEventListener('focus', () => {
    document.documentElement.removeAttribute('data-window-inactive');
    const held = holder instanceof HTMLElement ? holder : null;
    if (!held || !held.isConnected) return;
    const active = document.activeElement;
    if (active === held) { held.removeAttribute('data-focus-held'); return; }
    if (active instanceof HTMLElement && active !== document.body && active !== document.documentElement) return;
    held.focus({ preventScroll: true });
    held.removeAttribute('data-focus-held');
  });
}
installHeldFocusContract();
createRoot(document.getElementById('root')!).render(<App />);
