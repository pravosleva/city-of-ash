import { describe, it, expect } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { DebugLogService } from './DebugLogService'

describe('DebugLogService — кольцевой буфер и защита от реактивных циклов', () => {
  it('не вызывает Infinite reactive loop при вызове log() внутри engine.effect', () => {
    const engine = new ReactiveEngine()
    const debugLog = engine.inject(DebugLogService)
    const trigger = engine.signal(0)

    let runs = 0
    engine.effect(() => {
      const val = trigger.value
      runs += 1
      debugLog.log('TEST', `val=${val}`)
    })

    expect(runs).toBe(1)
    trigger.value = 42
    expect(runs).toBe(2)
    expect(debugLog.entries.value.length).toBe(2)
  })

  it('ограничивает размер журнала 120 последними записями', () => {
    const engine = new ReactiveEngine()
    const debugLog = engine.inject(DebugLogService)

    for (let i = 0; 150 > i; i++) {
      debugLog.log('LOOP', `msg-${i}`)
    }

    expect(debugLog.entries.value.length).toBe(120)
    expect(debugLog.entries.value[0]?.msg).toBe('msg-30')
    expect(debugLog.entries.value.at(-1)?.msg).toBe('msg-149')
  })
})
