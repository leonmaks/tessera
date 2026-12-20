import {mergeConfig} from 'vitest/config';
import base from '../../../../vitest.config.ts';
import {fileURLToPath} from 'node:url';
export default mergeConfig(base,{test:{setupFiles:[fileURLToPath(new URL('./observe-causal.mjs',import.meta.url))]}});
