import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// One IIFE + one CSS file without hashes, loaded by simpleofferwall_theme_enqueue_app() from simpleofferwall.php.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'build',
    emptyOutDir: true,
    cssCodeSplit: false,
    target: 'es2019',
    rollupOptions: {
      input: 'src/main.tsx',
      output: { format: 'iife', entryFileNames: 'app.js', assetFileNames: 'app.[ext]' },
    },
  },
});
