import { expect, it, vi } from 'vitest';
import { createWorkspaceNavigation } from '../../apps/web/src/workspace-navigation.js';

it('WS11 waits for acknowledged leave before publishing its destination', async () => {
  let resolve!: () => void;
  const leave = vi.fn(() => new Promise<void>(done => { resolve = done; }));
  const publish = vi.fn();
  const navigation = createWorkspaceNavigation({ initialPath: '/journal', leave, publish });
  const transition = navigation.request('/knowledge');
  await Promise.resolve();
  expect(navigation.currentPath()).toBe('/journal');
  expect(publish).not.toHaveBeenCalled();
  resolve();
  await transition;
  expect(navigation.currentPath()).toBe('/knowledge');
  expect(publish).toHaveBeenCalledExactlyOnceWith('/knowledge');
});

it('WS14 shares one pending leave and publishes only the last intent', async () => {
  let resolve!: () => void;
  const leave = vi.fn(() => new Promise<void>(done => { resolve = done; }));
  const publish = vi.fn();
  const navigation = createWorkspaceNavigation({ initialPath: '/journal', leave, publish });
  const first = navigation.request('/projects');
  const second = navigation.request('/knowledge');
  await Promise.resolve();
  expect(leave).toHaveBeenCalledTimes(1);
  resolve(); await Promise.all([first, second]);
  expect(publish).toHaveBeenCalledExactlyOnceWith('/knowledge');
});

it('WS12 rejection retains the committed source and retry keeps its target', async () => {
  const leave = vi.fn().mockRejectedValueOnce(new Error('stale revision')).mockResolvedValue(undefined);
  const publish = vi.fn();
  const navigation = createWorkspaceNavigation({ initialPath: '/journal', leave, publish });
  await expect(navigation.request('/projects')).rejects.toThrow('stale revision');
  expect(navigation.currentPath()).toBe('/journal');
  expect(publish).not.toHaveBeenCalled();
  await navigation.retry();
  expect(navigation.currentPath()).toBe('/projects');
});

it('WS16 current address is a no-op before leaving', async () => {
  const leave = vi.fn(); const publish = vi.fn();
  const navigation = createWorkspaceNavigation({ initialPath: '/journal', leave, publish });
  await navigation.request('/journal');
  expect(leave).not.toHaveBeenCalled(); expect(publish).not.toHaveBeenCalled();
});

it('WS13 retries the preserved intention after a rejected save', async () => {
  let revision = 3;
  const revisions: number[] = [];
  const navigation = createWorkspaceNavigation({ initialPath: '/journal', leave: async () => {
    revisions.push(revision);
    if (revision === 3) { revision = 4; throw new Error('stale'); }
  }, publish() {} });
  await expect(navigation.request('/knowledge')).rejects.toThrow('stale');
  expect(navigation.currentPath()).toBe('/journal');
  await navigation.retry();
  expect(revisions).toEqual([3, 4]);
  expect(navigation.currentPath()).toBe('/knowledge');
});
