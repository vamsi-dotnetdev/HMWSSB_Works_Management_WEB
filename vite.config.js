import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        -> dist/        (normal build for a web server)
// `npm run build:single` -> dist-single/ (one self-contained index.html for offline demos)
export default defineConfig(({ mode }) => ({
  base: './',
  server: { port: 5177, strictPort: true },
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist' },
}));
