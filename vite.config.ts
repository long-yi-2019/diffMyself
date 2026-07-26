import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'fs'

// TAURI_ENV_PLATFORM is set by the Tauri CLI in beforeDevCommand / beforeBuildCommand.
// In Tauri builds the app runs inside a native webview: no service worker / manifest
// needed, and the dev server must be plain HTTP (webview rejects self-signed certs).
const isTauri = !!process.env.TAURI_ENV_PLATFORM

// Strip crossorigin attribute from script/link tags to fix offline PWA execution.
// Vite adds crossorigin by default, but service-worker-served precache responses
// lack CORS headers, causing the browser to refuse executing the cached JS.
const stripCrossorigin = () => ({
  name: 'strip-crossorigin',
  transformIndexHtml(html: string) {
    return html.replace(/ crossorigin(?=[ >])/g, '')
  },
})

export default defineConfig({
  base: './',
  // Prevent vite from obscuring rust errors in `tauri dev` output
  clearScreen: !isTauri,
  plugins: [
    react(),
    tailwindcss(),
    stripCrossorigin(),
    !isTauri && VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      includeAssets: ['favicon.svg', 'icons.svg', 'template-questions.json'],
      manifest: {
        name: 'TimeCapsule',
        short_name: 'TimeCapsule',
        description: 'Your personal time capsule',
        theme_color: '#863bff',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        scope: './',
        start_url: './',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,json,svg,png,woff,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api/],
        runtimeCaching: [
          {
            urlPattern: /template-questions\.json$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'template-questions',
              expiration: { maxEntries: 1, maxAgeSeconds: 86400 }
            }
          }
        ]
      }
    })
  ].filter(Boolean),
  server: {
    host: '0.0.0.0',
    // Tauri dev requires a fixed plain-HTTP origin; web PWA dev keeps local HTTPS
    strictPort: isTauri,
    ...(isTauri ? {} : {
      https: {
        key: fs.readFileSync('./certs/key.pem'),
        cert: fs.readFileSync('./certs/cert.pem'),
      },
    }),
  }
})
