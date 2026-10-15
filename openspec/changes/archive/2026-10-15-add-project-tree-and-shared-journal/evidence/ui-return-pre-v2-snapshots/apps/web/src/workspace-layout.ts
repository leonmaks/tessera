export const ACTIVITY_BAR_WIDTH = 48;
export const NAVIGATOR_DEFAULT_WIDTH = 268;

export function workspaceGeometry({ viewport, zoom, minimum }: { viewport: number; zoom: number; minimum: number }) {
  const maximum = Math.max(0, Math.min(viewport * .7 / zoom, viewport / zoom - ACTIVITY_BAR_WIDTH - 240));
  return { maximum, overlay: viewport <= 760 || maximum < minimum, overlayWidth: Math.max(0, viewport / zoom - ACTIVITY_BAR_WIDTH) };
}

export function navigatorWidth({ clientX, origin, zoom, minimum, maximum }: {
  clientX: number; origin: number; zoom: number; minimum: number; maximum: number;
}): number {
  return Math.max(minimum, Math.min(maximum, (clientX - origin) / zoom));
}
