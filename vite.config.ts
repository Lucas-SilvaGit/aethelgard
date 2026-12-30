import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { syncLootDoc } from './scripts/sync-loot-doc.mjs';

const WATCHED_DATA_FILES = new Set([
  'src/types/game.ts',
  'src/data/items.ts',
  'src/data/monsters.ts',
  'src/data/maps.ts',
]);

function autoSyncLootDocPlugin(): Plugin {
  return {
    name: 'auto-sync-loot-doc',
    buildStart() {
      syncLootDoc();
    },
    configureServer(server) {
      syncLootDoc();
      server.watcher.on('change', (filePath) => {
        const rel = path.relative(server.config.root, filePath).replace(/\\/g, '/');
        if (!WATCHED_DATA_FILES.has(rel)) return;
        syncLootDoc();
      });
    },
  };
}

export default defineConfig({
  plugins: [autoSyncLootDocPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        sprites: path.resolve(__dirname, 'sprites.html'),
      },
    },
  },
  server: {
    port: 5173,
    open: false,
  },
});
