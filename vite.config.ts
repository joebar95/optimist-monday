/// <reference types="vitest" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

// Sous-chemin GitHub Pages : https://joebar95.github.io/optimist-monday/
const BASE = '/optimist-monday/';
const pkg = JSON.parse(readFileSync('./package.json', 'utf8')) as { version: string };

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

/**
 * Génère dist/sw.js à partir de sw/sw-template.js après la construction :
 * liste de pré-cache exhaustive (tous les fichiers de dist) + version unique.
 */
function serviceWorkerPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'optimist-service-worker',
    apply: 'build',
    configResolved(cfg) { outDir = cfg.build.outDir; },
    closeBundle() {
      const files = listFiles(outDir)
        .map((f) => relative(outDir, f).split('\\').join('/'))
        .filter((f) => f !== 'sw.js' && !f.endsWith('.map') && f !== '404.html');
      const hash = createHash('sha256');
      for (const f of files.sort()) hash.update(f).update(readFileSync(join(outDir, f)));
      const version = `${pkg.version}-${hash.digest('hex').slice(0, 10)}`;
      const urls = ['./', ...files.map((f) => `./${f}`)];
      const sw = readFileSync('sw/sw-template.js', 'utf8')
        .replace('__SW_VERSION__', version)
        .replace('"__PRECACHE_URLS__"', JSON.stringify(urls));
      writeFileSync(join(outDir, 'sw.js'), sw);
      writeFileSync(join(outDir, 'version.json'), JSON.stringify({ version, builtAt: new Date().toISOString() }));
      console.log(`[sw] version ${version} — ${urls.length} ressources pré-cachées`);
    },
  };
}

export default defineConfig({
  base: BASE,
  plugins: [react(), serviceWorkerPlugin()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: { target: 'es2020', sourcemap: false, chunkSizeWarningLimit: 900 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
