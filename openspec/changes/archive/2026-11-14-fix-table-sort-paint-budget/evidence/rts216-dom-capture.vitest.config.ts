import{defineConfig,mergeConfig}from'vitest/config';
import{fileURLToPath}from'node:url';
import base from'../../../../vitest.config.ts';
export default mergeConfig(base,defineConfig({test:{setupFiles:[fileURLToPath(new URL('./rts216-dom-capture-setup-v2.ts',import.meta.url))]}}));
