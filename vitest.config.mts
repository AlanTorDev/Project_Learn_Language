import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve:{alias:{'@linguaflow/shared/validation':fileURLToPath(new URL('./libs/shared/validation/src/index.ts',import.meta.url))}}
});
