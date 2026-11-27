/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Portas incomuns de propósito (não batem com outros projetos): site 24173, API 24080. Valores vêm do .env pelo compose.
// No Docker de desenvolvimento, o backend é "http://backend:24080" (VITE_API_ALVO no compose.dev.yaml).
const alvo = process.env.VITE_API_ALVO ?? 'http://localhost:24080';
const porta = Number(process.env.VITE_PORTA ?? 24173);

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: porta,
    strictPort: true,
    // Windows e macOS com Docker: a pasta montada não avisa mudanças; VITE_POLLING=1 liga a verificação periódica.
    watch: process.env.VITE_POLLING === '1' ? { usePolling: true, interval: 300 } : undefined,
    proxy: {
      '/api': { target: alvo, changeOrigin: false },
      '/actuator': { target: alvo, changeOrigin: false },
    },
  },
  build: {
    // O Spring Boot serve estes arquivos (Fase 12 copia dist/ para o JAR).
    outDir: 'dist',
    sourcemap: false,
    // Fontes sempre como arquivo: embutidas em data: seriam barradas pela CSP (font-src 'self').
    assetsInlineLimit: (arquivo) => (/\.woff2?$/.test(arquivo) ? false : undefined),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
