// D3/D5 (add-journal-and-pages-navigation): the journal feed, the ordinary-page navigator and the
// block tree are three projections of the same immutable snapshot, so they live in one module that
// imports NOTHING — not even types at runtime. That keeps them loadable from the graph runtime in
// BDD, from the renderer and from unit tests without dragging React or the editor bundle along, and
// it makes the two namespaces (journal days vs ordinary pages) a single readable rule instead of a
// condition duplicated across components. Everything here is a pure function of (pages, blocks):
// reading a listing never produces a graph transaction, which is what the delta contracts.

export interface ViewPage {
  readonly uuid: string;
  readonly content: string;
  readonly journalDate?: string | undefined;
}
export interface ViewBlock {
  readonly uuid: string;
  readonly content: string;
  readonly parent: string;
  readonly page: string;
  readonly order: string;
}
export interface FeedDay {
  readonly uuid: string;
  readonly date: string;
  readonly blocks: number;
}
export interface ViewNode {
  readonly uuid: string;
  readonly content: string;
  readonly depth: number;
}

/** Sibling order is the opaque order token compared as text — the same rule the renderer drew before. */
export function sortedChildren(parent: string, blocks: readonly ViewBlock[]): ViewBlock[] {
  return blocks.filter(block => block.parent === parent).sort((a, b) => a.order.localeCompare(b.order));
}

/**
 * Depth-first walk of the subtree rooted at `root` (a page or a block uuid), in sibling order.
 * `collapsed` is renderer state: the collapsed block stays visible, its descendants do not.
 */
export function treeUnder(root: string, blocks: readonly ViewBlock[], collapsed?: ReadonlySet<string>): ViewNode[] {
  const nodes: ViewNode[] = [];
  const walk = (parent: string, depth: number): void => {
    for (const block of sortedChildren(parent, blocks)) {
      nodes.push({ uuid: block.uuid, content: block.content, depth });
      if (!collapsed?.has(block.uuid)) walk(block.uuid, depth + 1);
    }
  };
  walk(root, 0);
  return nodes;
}

/** A journal day enters the feed only while it holds at least one live block; newest date first. */
export function journalFeed(pages: readonly ViewPage[], blocks: readonly ViewBlock[]): FeedDay[] {
  return pages
    .filter(page => page.journalDate !== undefined)
    .map(page => ({ uuid: page.uuid, date: page.journalDate!, blocks: blocks.filter(block => block.page === page.uuid).length }))
    .filter(day => day.blocks > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** The other namespace: pages without `journalDate`. Snapshot order is kept, days never appear. */
export function ordinaryPages(pages: readonly ViewPage[]): ViewPage[] {
  return pages.filter(page => page.journalDate === undefined);
}

/** The canonical date of a page, when it is a journal day. */
export function journalDateOf(pages: readonly ViewPage[], uuid: string): string | undefined {
  return pages.find(page => page.uuid === uuid)?.journalDate;
}
