
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',

      includeAssets: [
        'apple-touch-icon.png'
      ],

      manifest: {
        id: '/',
        name: 'Haramaya Online Pharmacy',
        short_name: 'Haramaya Pharmacy',
        description: 'Your Health, Our Priority.',
        theme_color: '#087f5b',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',

        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          }
        ]
      }
    })
  ],

  server: {
    host: '0.0.0.0',
    port: 5173
  }
})
