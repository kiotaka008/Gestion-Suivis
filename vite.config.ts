/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Adresse du backend Spring Boot (port 3000 par défaut, comme backend/.env.example).
  const backend = env.VITE_BACKEND_URL || 'http://localhost:3000';

  return {
    plugins: [react(), tailwindcss()],
    build: {
      rolldownOptions: {
        output: {
          // Bibliothèques tierces à part : bundle principal sous 500 ko et meilleur cache navigateur
          // (elles changent rarement, contrairement au code de l'application).
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
              { name: 'charts', test: /node_modules[\\/](chart\.js|react-chartjs-2|@kurkle)[\\/]/ },
              { name: 'vendor', test: /node_modules[\\/]/ },
            ],
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        // Même origine pour le navigateur : cookie de session et jeton CSRF fonctionnent sans CORS.
        '/api': {
          target: backend,
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/tests/setup.ts',
      maxWorkers: 1,
      // Les rendus jsdom sont lents sur un poste chargé (compilation Maven en parallèle, etc.) :
      // 5 s par défaut provoquaient des échecs aléatoires par dépassement de délai.
      testTimeout: 20000,
      hookTimeout: 20000,
    },
  };
});
