import { defineConfig } from 'vite';

// './' makes every asset path relative, so the same build runs at a domain root,
// inside https://USERNAME.github.io/operation-roma/ or from any other folder.
// Set VITE_BASE=/operation-roma/ if you ever need absolute paths.
export default defineConfig({
  base: process.env.VITE_BASE ?? './',
  define: { __BUILD__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) ?? Date.now().toString(36)) },
  build: {
    outDir: 'dist', target: 'es2021', chunkSizeWarningLimit: 1600,
    rollupOptions: { output: { manualChunks: (id: string) => (id.includes('node_modules/phaser') ? 'phaser' : undefined) } },
  },
});
