import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

test('development, installed runtime and portable packager agree on Electron 45.3.2', () => {
  const manifest: unknown = JSON.parse(readFileSync('package.json', 'utf8'));
  const installed: unknown = createRequire(import.meta.url)('electron/package.json');
  expect(manifest).toMatchObject({ devDependencies: { electron: '45.3.2' } });
  expect(installed).toMatchObject({ version: '45.3.2' });
  expect(readFileSync('pnpm-lock.yaml', 'utf8')).toMatch(/electron:\s+specifier: 45\.3\.2\s+version: 45\.3\.2(?:\(|\s)/);
  expect(readFileSync('scripts/package-desktop.mjs', 'utf8')).toContain("const version = '45.3.2';");
});
