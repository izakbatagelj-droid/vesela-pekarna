import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import { iwsdkDev } from '@iwsdk/vite-plugin-dev';

// Vtičnik IWSDK (emulator IWER, orodja) je samo za razvoj z `npm run dev:iwsdk`.
// Navaden razvoj, testi in gradnja ga ne vključijo, zato emulatorja ni v produkciji.
function razlicica(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); }
  catch { return 'lokalna'; }
}

const zIwsdk = process.env.npm_lifecycle_event === 'dev:iwsdk' || process.env.IWSDK_DEV === '1';

export default defineConfig(({ command }) => ({
  base: '/vesela-pekarna/',
  // Ob gradnji vtičnik samo izreže neuporabljene dele SDK (UI, fizika, gibanje, prijem, zvok); emulatorja ne vstavi.
  plugins: command === 'build' ? [iwsdkDev({ bundle: { exclude: ['spatialUI', 'audio', 'locomotion', 'grabbing', 'physics', 'sceneUnderstanding', 'environmentRaycast', 'camera'] } } as never)] : zIwsdk ? [iwsdkDev({ https: false } as never)] : [],
  server: { host: '127.0.0.1', port: 8081, open: false },
  resolve: { dedupe: ['three'] },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 2000,
    rollupOptions: { input: './index.html' },
  },
  optimizeDeps: { esbuildOptions: { target: 'esnext' } },
  define: { __DEV__: JSON.stringify(command === 'serve'), 'import.meta.env.VITE_RAZLICICA': JSON.stringify(razlicica()) },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 120_000 },
}));
