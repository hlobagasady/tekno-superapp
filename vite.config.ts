import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/mascot.png', 'icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'TeknoTemu — Etalase Elektronik, Tools & Kerja Rapi',
        short_name: 'TeknoTemu',
        description:
          'Etalase terkurasi elektronik, pembanding produk affiliate, template dokumen, dan mini-tools gratis dari @teknotemu.',
        theme_color: '#1c8be3',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: '/',
        lang: 'id',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
});
