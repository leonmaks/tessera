import { expect, it } from 'vitest';
import fc from 'fast-check';
import * as domain from '../../packages/domain/src/index.js';
import type { GraphValue, TransactionAssertion, UUID } from '../../packages/domain/src/index.js';

const id = (n: number) => domain.asUUID(`24000000-0000-4000-8000-${n.toString().padStart(12, '0')}`);
const reserved = (n: number) => domain.asUUID(`22000000-0000-4000-8000-${n.toString().padStart(12, '0')}`);
const attr = (n: number) => `:property/value/${reserved(n)}`;
interface Entity { uuid: UUID; attributes: Record<string, GraphValue[]>; }
interface Plan { steps: readonly unknown[]; effects: readonly TransactionAssertion[]; }
function plan(raw: unknown, entities: readonly Entity[]): Plan {
  const api = domain as unknown as { planProjectJournal?: (raw: unknown, context: unknown) => Plan };
  if (!api.planProjectJournal) throw new Error('DOMAIN_CAPABILITY_UNAVAILABLE: setup RED, not pre-existing behavioral evidence');
  return api.planProjectJournal(raw, { revision: 1, entities, order: { between: () => '000200' }, titles: { equal: (left: string, right: string) => left.localeCompare(right, undefined, { sensitivity: 'accent' }) === 0 } });
}
const ref = (uuid: UUID): GraphValue => ({ type: 'entity', uuid });
const page = (n: number, kind: number, extras: Record<string, GraphValue[]> = {}): Entity => ({ uuid: id(n), attributes: { ':outliner/kind': ['page'], ':outliner/content': [`Page ${n}`], ':outliner/deleted': [false], ':entity/class': [ref(reserved(kind))], ...extras } });

it('PD05 randomized replacements are exact unique reference sets without content intents', () => {
  fc.assert(fc.property(fc.array(fc.integer({ min: 1, max: 6 }), { maxLength: 15 }), fc.array(fc.integer({ min: 1, max: 6 }), { maxLength: 15 }), (old, desired) => {
    const entities = [...Array.from({ length: 6 }, (_, i) => page(i + 1, 3, { [attr(8)]: [String(i + 1).padStart(6, '0')] })),
      page(10, 4, { [attr(9)]: ['Note'], [attr(10)]: ['2031-03-19'], [attr(12)]: [...new Set(old)].map(n => ref(id(n))) }),
      { uuid: id(11), attributes: { ':outliner/kind': ['block' as GraphValue], ':outliner/content': ['Notes' as GraphValue], ':outliner/parent': [ref(id(10))], ':outliner/page': [ref(id(10))], ':outliner/order': ['000100' as GraphValue], [attr(14)]: ['notes' as GraphValue] } }];
    const before = structuredClone(entities);
    const result = plan({ kind: 'event.metadata', operationId: id(90), uuid: id(10), projects: desired.map(id) }, entities);
    expect(result.steps).toEqual([]); expect(entities).toEqual(before);
    const values = new Set(old.map(n => id(n)));
    for (const effect of result.effects) {
      expect(effect.kind).not.toBe('entity.create');
      if (effect.kind === 'entity.create') throw new Error('Membership created an entity');
      expect(effect.entity).toBe(id(10)); expect(effect.attribute).toBe(attr(12));
      if (typeof effect.value !== 'object' || effect.value.type !== 'entity') throw new Error('Untyped membership');
      if (effect.kind === 'fact.retract') values.delete(effect.value.uuid); else values.add(effect.value.uuid);
    }
    expect([...values].sort()).toEqual([...new Set(desired.map(id))].sort());
    if (JSON.stringify([...new Set(old)].sort()) === JSON.stringify([...new Set(desired)].sort())) expect(result.effects).toEqual([]);
  }), { seed: 20261014, numRuns: 50 });
});

it('PD01 randomized ancestor cycles reject while valid leaf reparent only changes that node', () => {
  fc.assert(fc.property(fc.integer({ min: 2, max: 20 }), size => {
    const entities = Array.from({ length: size }, (_, i) => page(i + 1, 3, { [attr(8)]: ['000100'], ...(i === 0 ? {} : { [attr(7)]: [ref(id(i))] }) }));
    const before = structuredClone(entities);
    expect(() => plan({ kind: 'project.move', operationId: id(90), uuid: id(1), parent: id(size) }, entities)).toThrow(/CYCLE/);
    const result = plan({ kind: 'project.move', operationId: id(91), uuid: id(size) }, entities);
    expect(result.steps).toEqual([]);
    expect(result.effects.every(effect => effect.kind !== 'entity.create' && effect.entity === id(size))).toBe(true);
    expect(entities).toEqual(before);
  }), { seed: 20261014, numRuns: 50 });
});
