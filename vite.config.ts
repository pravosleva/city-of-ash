import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const rawBase =
    env.VITE_BASE_PATH ||
    process.env.VITE_BASE_PATH ||
    (process.env.GITHUB_ACTIONS ? '/reactive-3d-engine/' : '/')
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`

  return {
    base:
      process.env.VITE_BASE_PATH ||
      (process.env.GITHUB_ACTIONS ? '/reactive-3d-engine/' : '/'),
        plugins: [
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['rocket-thruster.svg', 'icons/*.png'],
            manifest: {
              name: 'Reactive Engine 3D',
              short_name: 'Reactive 3D',
              description: 'Интерактивная 3D-экшен витрина на базе @pravosleva/reactive-engine',
              theme_color: '#080c14',
              background_color: '#080c14',
              display: 'fullscreen',
              orientation: 'landscape',
              start_url: base,
              scope: base,
              icons: [
                {
                  src: `${base}rocket-thruster.svg`,
                  sizes: 'any',
                  type: 'image/svg+xml',
                  purpose: 'any',
                },
                {
                  src: `${base}icons/icon-192.png`,
                  sizes: '192x192',
                  type: 'image/png',
                  purpose: 'any',
                },
                {
                  src: `${base}icons/icon-512.png`,
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'any',
                },
                {
                  src: `${base}icons/icon-512-maskable.png`,
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'maskable',
                },
              ],
            },
            workbox: {
              globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
              runtimeCaching: [
                {
                  urlPattern: /^https:\/\/pravosleva\.(pro|ru)\/.*\.(mp3|ogg|wav|webp|png|jpg)$/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'external-media-cache',
                    expiration: {
                      maxEntries: 60,
                      maxAgeSeconds: 60 * 60 * 24 * 30,
                    },
                    cacheableResponse: {
                      statuses: [200],
                    },
                  },
                },
              ],
            },
          }),
        ],
        resolve: {
          alias: {
            '~/': fileURLToPath(new URL('./src/', import.meta.url)),
          },
        },
        server: {
          host: true,
          port: 5173,
        },
  }
})
