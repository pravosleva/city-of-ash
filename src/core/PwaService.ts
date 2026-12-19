import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { AnalyticsService } from './AnalyticsService'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export class PwaService extends BaseREServiceEnhanced {
  public readonly canInstall = this.engine.signal<boolean>(false)
  public readonly isInstalled = this.engine.signal<boolean>(false)
  public readonly isIosHintVisible = this.engine.signal<boolean>(false)
  private readonly analytics = this.engine.inject(AnalyticsService)

  private deferredPrompt: BeforeInstallPromptEvent | null = null

  public onInit(): void {
    if (typeof window === 'undefined') return

    const isStandalone =
      window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true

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
