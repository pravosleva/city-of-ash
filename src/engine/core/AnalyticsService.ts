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
}

export class AnalyticsService extends BaseREServiceEnhanced {
  private gaWorker: Worker | null = null
  // Задел под будущий выделенный воркер Яндекс.Метрики (по аналогии с _app.tsx)
  private yandexWorker: Worker | null = null
  private clientId = ''

  public onInit(): void {
    const metaEnv = (import.meta as { env?: Record<string, string | boolean | undefined> }).env
    const gaId = metaEnv?.VITE_GA4_KEY as string | undefined
    const gaApiSecret = metaEnv?.VITE_GA4_API_SECRET as string | undefined
    const isEnabled = Boolean(metaEnv?.PROD) || metaEnv?.VITE_METRICS_ENABLED === '1'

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
          isDebug: IS_DEBUG_MODE,
        },
      })

      // Первичный page_view при холодном старте
      this.trackPageView(window.location.pathname)
    } catch {
      this.gaWorker = null
    }
  }

  private getOrCreateClientId(): string {
    try {
      const existing = localStorage.getItem(GA_CLIENT_ID_KEY)
      if (existing) return existing
      const created = Math.random().toString(36).substring(2) + Date.now().toString(36)
      localStorage.setItem(GA_CLIENT_ID_KEY, created)
      return created
    } catch {
      return Math.random().toString(36).substring(2) + Date.now().toString(36)
    }
  }

  private getBrowserPayload(path: string): BrowserMetricsPayload {
    const screenResolution = `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`
    const userLanguage = (window.navigator.language || 'ru').toLowerCase().split('-')[0] || 'ru'
    return {
      url: window.location.origin + path,
      title: document.title,
      referrer: document.referrer,
      screenResolution,
      userLanguage,
      clientId: this.clientId,
    }
  }

  private sendToGoogleWorker(message: GoogleWorkerMessage): void {
    this.gaWorker?.postMessage(message)
  }

  public trackPageView(path = typeof window !== 'undefined' ? window.location.pathname : '/'): void {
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
        params,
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
