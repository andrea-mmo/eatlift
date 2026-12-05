/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// BASE: ruta donde se publica. En GitHub Pages es "/<nombre-del-repo>/".
// Se puede cambiar con la variable de entorno BASE al compilar.
const base = process.env.BASE ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // 'prompt': la versión nueva se instala cuando tú lo pides, para no recargar a mitad de un registro.
      registerType: 'prompt',
      manifest: {
        name: 'Eatlift',
        short_name: 'Eatlift',
        description: 'Diario de entreno y nutrición. Todos los datos se quedan en tu dispositivo.',
        lang: 'es',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        id: base,
        background_color: '#F1F4F5',
        theme_color: '#6A3DB8',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Todo lo necesario para abrir sin conexión. Los .woff son solo respaldo de navegadores antiguos.
        globPatterns: ['**/*.{js,css,html,woff2,png,webmanifest}'],
        navigateFallback: base + 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
