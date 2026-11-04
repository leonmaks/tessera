import {defineConfig} from '@playwright/test';
import {resolve} from 'node:path';
export default defineConfig({testDir:resolve('tests/e2e'),globalSetup:resolve('openspec/changes/add-keyboard-shortcuts-dialog/evidence/baseline-global-setup.ts'),workers:1,retries:0,use:{baseURL:'http://127.0.0.1:4180',channel:'msedge',trace:'retain-on-failure'},outputDir:resolve('.tmp/shortcut-help-baseline-results')});
