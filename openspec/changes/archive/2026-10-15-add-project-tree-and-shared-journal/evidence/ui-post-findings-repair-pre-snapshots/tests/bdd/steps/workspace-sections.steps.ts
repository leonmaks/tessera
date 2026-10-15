import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { Before, Given, When, Then } from '@cucumber/cucumber';

interface WorkspaceWorld {
  workspaceCheck?: { file: string; pattern: string; kind: 'unit' | 'web' | 'desktop' };
  workspaceResult?: { status: number; output: string };
}
const runs = new Map<string, { status: number; output: string }>();
const unit: Record<string, string> = {
  WS08: 'workspace-section-context', WS10: 'workspace-section-context', WS13: 'workspace-navigation',
  WS14: 'workspace-navigation', WS25: 'workspace-view-state', WS26: 'workspace-view-state', WS27: 'workspace-view-state',
};
const files: Record<string, string> = {
  WS11: 'workspace-section-save', WS12: 'workspace-section-save', WS16: 'workspace-section-save',
  WS23: 'workspace-section-restore', WS24: 'workspace-section-restore',
  WS28: 'workspace-section-layout', WS31: 'workspace-section-layout', WS32: 'workspace-section-layout',
  WS33: 'workspace-section-layout', WS34: 'workspace-section-layout',
};
const retained: Record<string, [string, string]> = {
  'Toggle hides and shows with a slide': ['app-shell', 'shell: the sidebar slides away and back, and the state survives a reload'],
  'Visibility survives a reload': ['app-shell', 'shell: the sidebar slides away and back, and the state survives a reload'],
  'Search reveals a hidden sidebar': ['app-shell', 'shell: Search reveals a hidden sidebar and focuses its field'],
  'Resize highlight keeps the existing quick fade': ['workspace-section-layout', 'Resize highlight keeps the existing quick fade'],
  'Navigator cap excludes the activity bar': ['workspace-section-layout', 'Navigator cap excludes the activity bar'],
  'Journal minimum includes the complete calendar': ['workspace-section-layout', 'Journal minimum includes the complete calendar'],
  'Resize pointer accounts for rail offset and zoom': ['workspace-section-layout', 'Resize pointer accounts for rail offset and zoom'],
};
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
Before({ tags: '@workspace-sections' }, function (this: WorkspaceWorld, { pickle }) {
  const id = /^WS\d+/.exec(pickle.name)?.[0];
  if (!id) {
    const check = retained[pickle.name]; assert.ok(check, `Unmapped scenario ${pickle.name}`);
    this.workspaceCheck = { file: `tests/e2e/${check[0]}.spec.ts`, pattern: `${escape(check[1])}$`, kind: 'web' }; return;
  }
  const desktop = id === 'WS18' && pickle.steps.some(step => step.text.includes('the desktop shell'));
  const path = id === 'WS18' ? pickle.steps.find(step => step.text.includes('directly open'))?.text.match(/"([^"]+)"/)?.[1] : undefined;
  this.workspaceCheck = unit[id]
    ? { file: `tests/unit/${unit[id]}.test.ts`, pattern: `^${id} `, kind: 'unit' }
    : { file: `tests/${desktop ? 'desktop' : 'e2e'}/${files[id] ?? 'workspace-sections'}.spec.ts`, pattern: `${id} ${path ? escape(path) : ''}`, kind: desktop ? 'desktop' : 'web' };
});
Given(/^workspace setup: (.*)$/, function (text: string) { assert.ok(text.length); });
When(/^workspace action: (.*)$/, { timeout: 120000 }, function (this: WorkspaceWorld, text: string) {
  assert.ok(text.length);
  if (this.workspaceResult) return;
  const check = this.workspaceCheck; assert.ok(check);
  const key = JSON.stringify(check); let result = runs.get(key);
  if (!result) {
    const require = createRequire(import.meta.url);
    const args = check.kind === 'unit'
      ? [join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs'), 'run', check.file, '--testNamePattern', check.pattern]
      : [require.resolve('@playwright/test/cli'), 'test', '--config', check.kind === 'desktop' ? 'playwright.electron.config.ts' : 'playwright.config.ts', check.file, '--grep', check.pattern, '--retries=0'];
    const run = spawnSync(process.execPath, ['--require', './scripts/windows-user-info-shim.cjs', ...args], { windowsHide: true, encoding: 'utf8', timeout: 110000 });
    result = { status: run.status ?? -1, output: `${run.stdout}\n${run.stderr}\n${run.error ?? ''}` };
    runs.set(key, result);
  }
  this.workspaceResult = result;
});
Then(/^workspace outcome: (.*)$/, function (this: WorkspaceWorld, text: string) {
  assert.ok(text.length); assert.ok(this.workspaceResult, 'Mapped behavioral check must execute');
  assert.equal(this.workspaceResult.status, 0, this.workspaceResult.output);
  assert.match(this.workspaceResult.output, /\b[1-9]\d* passed\b/, 'Zero selected tests cannot satisfy a scenario');
});
