import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Le site est servi sur https://<utilisateur>.github.io/stat-meteo/
const base = '/stat-meteo/';

export default defineConfig({
  base,
  plugins: [
    VitePWA({
      registerType: 'prompt', // la mise à jour est proposée via un bandeau
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Stat Météo',
        short_name: 'Stat Météo',
        description: 'Températures mini et maxi par jour, semaine et mois.',
        lang: 'fr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        background_color: '#1b1f24',
        theme_color: '#1b1f24',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: { cleanupOutdatedCaches: true }
    })
  ]
});
