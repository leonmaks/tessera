import { expect, it } from 'vitest';
import { navigatorWidth, workspaceGeometry } from '../../apps/web/src/workspace-layout.js';

it('WS34 computes width from the visual navigator origin at non-unit zoom', () => {
  expect(navigatorWidth({ clientX: 412.4, origin: 62.4, zoom: 1.3, minimum: 180, maximum: 600 })).toBeCloseTo(350 / 1.3, 8);
});
it('WS34 preserves a usable main area and overlays impossible ranges', () => {
  expect(workspaceGeometry({ viewport: 1024, zoom: 1.3, minimum: 180 }).maximum).toBeCloseTo((1024 - 48 * 1.3 - 240 * 1.3) / 1.3);
  expect(workspaceGeometry({ viewport: 320, zoom: 2, minimum: 268 }).overlay).toBe(true);
});
