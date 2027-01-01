import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import type { GoogleWorkerMessage } from '../workers/analytics.google.worker'
import { getStorageKey, IS_DEBUG_MODE } from './storageVersion'

const GA_CLIENT_ID_KEY = getStorageKey('re_3d_ga_client_id')

export interface BrowserMetricsPayload {
  url: string
  title: string
  referrer: string
  screenResolution: string
  userLanguage: string
  clientId: string
  gameId: string
}
export class AnalyticsService extends BaseREServiceEnhanced {
  private gaWorker: Worker | null = null
  // Задел под будущий выделенный воркер Яндекс.Метрики (по аналогии с _app.tsx)
  private yandexWorker: Worker | null = null
  private clientId = ''

  private gameId = ''

  private resolveCurrentRoutePath(): string {
    if (typeof window === 'undefined') return '/'
    const hash = window.location.hash || ''
    if (hash.startsWith('#/')) {
      return hash.slice(1)
    }
    return window.location.pathname || '/'
  }

  public onInit(): void {
    if (!!this.gaWorker) return
    const gaId = import.meta.env.VITE_GA4_KEY as string | undefined
    const gaApiSecret = import.meta.env.VITE_GA4_API_SECRET as string | undefined
    const isEnabled = Boolean(import.meta.env.PROD) || import.meta.env.VITE_METRICS_ENABLED === '1'

    this.gameId = String(
      import.meta.env.VITE_LS_PREFIX || import.meta.env.VITE_GAME_TITLE_RU || 'unknown_game'
    )

    if (!isEnabled || !gaId || !gaApiSecret) return

    this.clientId = this.getOrCreateClientId()

    try {
      this.gaWorker = new Worker(
        new URL('../workers/analytics.google.worker.ts', import.meta.url),
        { type: 'module' }
      )
      this.sendToGoogleWorker({
        type: 'init',
        payload: {
          gaId,
          gaApiSecret,
          gameId: this.gameId,
          isDebug: IS_DEBUG_MODE,
        },
      })

      // Первичный page_view при холодном старте с учётом hash-маршрута (#/, #/play, #/about)
      this.trackPageView(this.resolveCurrentRoutePath())
    } catch {
      this.gaWorker = null
    }
  }

  private getOrCreateClientId(): string {
    try {
      const existing = localStorage.getItem(GA_CLIENT_ID_KEY)
      // Проверяем, что client_id соответствует формату GA4 (<digits>.<digits>)
      if (existing && /^\d+\.\d+$/.test(existing)) return existing
      const created = `${Math.floor(100000000 + Math.random() * 900000000)}.${Math.floor(Date.now() / 1000)}`
      localStorage.setItem(GA_CLIENT_ID_KEY, created)
      return created
    } catch {
      return `${Math.floor(100000000 + Math.random() * 900000000)}.${Math.floor(Date.now() / 1000)}`
    }
  }

  private getBrowserPayload(path: string): BrowserMetricsPayload {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    const basePath = window.location.pathname.endsWith('/')
      ? window.location.pathname
      : `${window.location.pathname}/`
    const screenResolution = `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`
    const userLanguage = (window.navigator.language || 'ru').toLowerCase().split('-')[0] || 'ru'
    return {
      url: `${window.location.origin}${basePath}#${normalizedPath}`,
      title: `${this.gameId} | ${document.title}`,
      referrer: document.referrer,
      screenResolution,
      userLanguage,
      clientId: this.clientId,
      gameId: this.gameId,
    }
  }

  private sendToGoogleWorker(message: GoogleWorkerMessage): void {
    this.gaWorker?.postMessage(message)
  }

  public trackPageView(path = this.resolveCurrentRoutePath()): void {
    if (!this.gaWorker || !this.clientId) return
    const payload = this.getBrowserPayload(path)
    this.sendToGoogleWorker({ type: 'track_pageview', payload })
    // В будущем сюда же добавится: this.yandexWorker?.postMessage({ type: 'track_pageview', payload })
  }

  public trackEvent(
    action: string,
    params?: Record<string, string | number | boolean>
  ): void {
    if (!this.gaWorker || !this.clientId) return
    this.sendToGoogleWorker({
      type: 'track_event',
      payload: {
        action,
        params: {
          game_id: this.gameId,
          ...params,
        },
        clientId: this.clientId,
      },
    })
  }

  public destroy(): void {
    this.gaWorker?.terminate()
    this.gaWorker = null
    this.yandexWorker?.terminate()
    this.yandexWorker = null
  }
}
