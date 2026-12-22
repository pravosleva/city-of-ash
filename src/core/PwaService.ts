import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { AnalyticsService } from './AnalyticsService'
import { APP_VERSION } from './storageVersion'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export class PwaService extends BaseREServiceEnhanced {
  private readonly analytics = this.engine.inject(AnalyticsService)

  public readonly canInstall = this.engine.signal<boolean>(false)
  public readonly isInstalled = this.engine.signal<boolean>(false)
  public readonly isIosHintVisible = this.engine.signal<boolean>(false)

  /** Сигналы обновления PWA */
  public readonly needRefresh = this.engine.signal<boolean>(false)
  public readonly isUpdating = this.engine.signal<boolean>(false)
  public readonly currentVersion = APP_VERSION
  public readonly availableVersion = this.engine.signal<string | null>(null)

  private deferredPrompt: BeforeInstallPromptEvent | null = null
  private applySwUpdate: ((reloadPage?: boolean) => Promise<void>) | null = null

  public onInit(): void {
    if (typeof window === 'undefined') return

    const isStandalone =
      (typeof window.matchMedia === 'function' &&
        (window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches ||
          window.matchMedia('(display-mode: minimal-ui)').matches)) ||
      (window.navigator as unknown as { standalone?: boolean } | undefined)?.standalone === true

    this.isInstalled.value = Boolean(isStandalone)

    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault()
      this.deferredPrompt = e as BeforeInstallPromptEvent
      if (!this.isInstalled.value) {
        this.canInstall.value = true
      }
    })

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null
      this.canInstall.value = false
      this.isInstalled.value = true
      this.analytics.trackEvent('pwa_install', {
        platform: this.isIosSafari ? 'ios' : 'chromium_or_other',
      })
    })

    const metaEnv = (import.meta as { env?: { PROD?: boolean; BASE_URL?: string } }).env
    if ('serviceWorker' in navigator && metaEnv?.PROD) {
      void import('virtual:pwa-register').then(({ registerSW }) => {
        this.applySwUpdate = registerSW({
          immediate: true,
          onNeedRefresh: () => {
            void this.fetchLatestVersion()
            this.needRefresh.value = true
          },
          onRegisteredSW: (_swUrl, registration) => {
            if (!registration) return
            document.addEventListener('visibilitychange', () => {
              if (!document.hidden) {
                void registration.update()
              }
            })
            setInterval(() => {
              void registration.update()
            }, 5 * 60 * 1000)
          },
        })
      })
    }
  }

  private async fetchLatestVersion(): Promise<void> {
    try {
      const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/'
      const url = `${base.endsWith('/') ? base : `${base}/`}version.json?t=${Date.now()}`
      const res = await fetch(url, { cache: 'no-store' })
      if (!res.ok) return
      const data = (await res.json()) as { version?: string }
      if (typeof data.version === 'string' && data.version) {
        this.availableVersion.value = data.version
      }
    } catch {
      // Если сеть временно недоступна, оставляем availableVersion = null
    }
  }

  public async confirmUpdate(): Promise<void> {
    if (this.isUpdating.value) return
    this.isUpdating.value = true
    try {
      if (this.applySwUpdate) {
        await this.applySwUpdate(true)
      } else {
        window.location.reload()
      }
    } catch {
      window.location.reload()
    }
  }

  public dismissUpdate(): void {
    this.needRefresh.value = false
  }

  public get isIosSafari(): boolean {
    if (typeof navigator === 'undefined') return false
    const ua = navigator.userAgent
    return /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream
  }

  public async promptInstall(): Promise<void> {
    if (this.deferredPrompt) {
      await this.deferredPrompt.prompt()
      const choice = await this.deferredPrompt.userChoice
      if (choice.outcome === 'accepted') {
        this.canInstall.value = false
        this.isInstalled.value = true
      }
      this.deferredPrompt = null
      return
    }

    if (this.isIosSafari && !this.isInstalled.value) {
      this.isIosHintVisible.value = !this.isIosHintVisible.value
    }
  }
}
