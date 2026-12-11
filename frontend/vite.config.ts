import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // Dev-only: forward API calls to the running Spring Boot backend.
      '/api': 'http://localhost:8081',
    },
  },
  build: {
    // Ship the built React app inside Spring Boot's static folder so a
    // single `mvn spring-boot:run` serves both API and UI.
    outDir: path.resolve(rootDir, '../src/main/resources/static'),
    emptyOutDir: true,
  },
});
