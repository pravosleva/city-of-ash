import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json'

function emitVersionJsonPlugin(): Plugin {
  return {
    name: 'emit-version-json',
    writeBundle(options) {
      const outDir = options.dir ? path.resolve(options.dir) : path.resolve('dist')
      fs.mkdirSync(outDir, { recursive: true })
      fs.writeFileSync(
        path.join(outDir, 'version.json'),
        JSON.stringify({ version: pkg.version, builtAt: Date.now() }),
        'utf-8'
      )
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const rawBase =
    env.VITE_BASE_PATH ||
    process.env.VITE_BASE_PATH ||
    (process.env.GITHUB_ACTIONS ? '/reactive-3d-engine/' : '/')
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`

  const gameTitle =
    env.VITE_GAME_TITLE_EN?.trim() ||
    env.VITE_GAME_TITLE_RU?.trim() ||
    env.VITE_GAME_TITLE?.trim() ||
    'TACTICAL 3D SHOOTER'

  return {
    base,
    plugins: [
      emitVersionJsonPlugin(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['rocket-thruster.svg', 'icons/*.png'],
        manifest: {
          name: gameTitle,
          short_name: 'Reactive 3D',
          description: 'Интерактивная 3D-экшен витрина и конструктор сценариев на базе @pravosleva/reactive-engine',
          theme_color: '#080c14',
          background_color: '#080c14',
          display: 'standalone',
          orientation: 'landscape',
          start_url: base,
          scope: base,
          icons: [
            { src: `${base}rocket-thruster.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
            { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: `${base}icons/icon-512-maskable.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // version.json НЕ кэшируем в SW, чтобы всегда получать актуальную версию с сервера
          globIgnores: ['**/version.json'],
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
        ...(mode === 'test'
          ? {
              'virtual:pwa-register': fileURLToPath(
                new URL('./src/test/pwaRegisterMock.ts', import.meta.url)
              ),
            }
          : {}),
      },
    },
    server: {
      host: true,
      port: 5173,
    },
    build: {
      chunkSizeWarningLimit: 750,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) {
              return 'vendor-three'
            }
            if (id.includes('node_modules/@pravosleva/reactive-engine')) {
              return 'vendor-engine'
            }
            if (id.includes('/src/scenario/missions/')) {
              return 'game-missions'
            }
          },
        },
      },
    },
  }
})
