import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@pixelshift/shared': path.resolve(__dirname, '../packages/shared/src/index.ts')
    }
  },
  server: {
    port: 5173,
    allowedHosts: ['.trycloudflare.com', '.lhr.life', '.ngrok-free.app', 'localhost', '127.0.0.1'],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true
      }
    }
  }
});
