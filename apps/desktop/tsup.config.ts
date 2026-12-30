import { defineConfig } from 'tsup';

export default defineConfig([
  { entry: ['src/main.ts', 'src/mcp-bridge.ts'], format: 'esm', external: ['electron'], clean: true },
  // One file: the app seeds its database without `tsx`
  { entry: { seed: '../api/prisma/seed.ts' }, format: 'cjs', noExternal: [/.*/] },
]);
