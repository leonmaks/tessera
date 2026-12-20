import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'.',testMatch:'diagnose-sort-trace.spec.ts',globalSetup:'../../../../tests/e2e/global-setup.ts',workers:1,retries:0,use:{baseURL:'http://127.0.0.1:4180',channel:'msedge'}});
