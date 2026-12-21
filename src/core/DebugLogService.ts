import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'

export interface DebugLogEntry {
  t: string
  tag: string
  msg: string
}

export class DebugLogService extends BaseREServiceEnhanced {
  public readonly entries = this.engine.signal<DebugLogEntry[]>([])
  public readonly isModalOpen = this.engine.signal<boolean>(false)
  public readonly copyStatus = this.engine.signal<string>('')

  private readonly startMs = Date.now()

  public log(tag: string, msg: string, data?: unknown): void {
    const elapsed = ((Date.now() - this.startMs) / 1000).toFixed(3)
    const suffix = data !== undefined ? ` | ${JSON.stringify(data)}` : ''
    const next: DebugLogEntry = {
      t: `+${elapsed}s`,
      tag,
      msg: `${msg}${suffix}`,
    }

    this.engine.untrack(() => {
      const list = this.entries.value
      this.entries.value = list.length >= 120 ? [...list.slice(-119), next] : [...list, next]
    })
  }

  public formatAll(): string {
    return this.entries.value.map((e) => `[${e.t}] [${e.tag}] ${e.msg}`).join('\n')
  }

  public async copyToClipboard(): Promise<void> {
    const text = this.formatAll() || 'Лог пуст'
    try {
      await navigator.clipboard.writeText(text)
      this.copyStatus.value = '✔ Скопировано!'
    } catch {
      // Фолбэк для старых WebView / PWA
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      this.copyStatus.value = '✔ Скопировано!'
    }
    setTimeout(() => {
      this.copyStatus.value = ''
    }, 2000)
  }

  public clear(): void {
    this.entries.value = []
  }
}
