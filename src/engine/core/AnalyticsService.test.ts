import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { AnalyticsService } from './AnalyticsService'

describe('AnalyticsService', () => {
  let postMessageSpy: ReturnType<typeof vi.fn>
  let terminateSpy: ReturnType<typeof vi.fn>
  let mockLocation: { hash: string; origin: string; pathname: string }

  beforeEach(() => {
    postMessageSpy = vi.fn()
    terminateSpy = vi.fn()

    class MockWorker {
      public postMessage = postMessageSpy
      public terminate = terminateSpy
    }

    const storageMap = new Map<string, string>()
    const mockStorage = {
      getItem: (k: string) => storageMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storageMap.set(k, v)
      },
      removeItem: (k: string) => {
        storageMap.delete(k)
      },
      clear: () => {
        storageMap.clear()
      },
    }

    mockLocation = {
      hash: '#/play',
      origin: 'https://pravosleva.pro/reactive-3d-engine',
      pathname: '/',
    }

    vi.stubGlobal('Worker', MockWorker)
    vi.stubGlobal('localStorage', mockStorage)
    vi.stubGlobal('window', {
      location: mockLocation,
      screen: { width: 1920, height: 1080, colorDepth: 24 },
      navigator: { language: 'ru-RU' },
    })
    vi.stubGlobal('document', {
      title: 'Reactive 3D Engine',
      referrer: '',
    })

    vi.stubEnv('VITE_METRICS_ENABLED', '1')
    vi.stubEnv('VITE_GA4_KEY', 'G-TEST12345')
    vi.stubEnv('VITE_GA4_API_SECRET', 'secret_key_xyz')
    vi.stubEnv('VITE_LS_PREFIX', 'city_of_ash')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('должен инициализировать воркер с gameId из VITE_LS_PREFIX и отправлять первичный page_view по hash-маршруту', () => {
    const engine = new ReactiveEngine()
    const analytics = engine.inject(AnalyticsService)
    analytics.onInit()

    expect(postMessageSpy).toHaveBeenCalledTimes(2)

    expect(postMessageSpy).toHaveBeenNthCalledWith(2, {
      type: 'track_pageview',
      payload: expect.objectContaining({
        url: `${mockLocation.origin}/#/play`,
        gameId: 'city_of_ash',
        clientId: expect.stringMatching(/^\d+\.\d+$/),
      }),
    })

    expect(postMessageSpy).toHaveBeenNthCalledWith(2, {
      type: 'track_pageview',
      payload: expect.objectContaining({
        url: `${mockLocation.origin}/#/play`,
        gameId: 'city_of_ash',
        clientId: expect.any(String),
      }),
    })

    analytics.destroy()
    expect(terminateSpy).toHaveBeenCalledTimes(1)
  })

  it('должен использовать VITE_GAME_TITLE_RU, если VITE_LS_PREFIX не задан', () => {
    vi.stubEnv('VITE_LS_PREFIX', '')
    vi.stubEnv('VITE_GAME_TITLE_RU', 'Город пепла')
    mockLocation.hash = '#/about'

    const engine = new ReactiveEngine()
    const analytics = engine.inject(AnalyticsService)
    analytics.onInit()

    expect(postMessageSpy).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        type: 'track_pageview',
        payload: expect.objectContaining({
          url: `${mockLocation.origin}/#/about`,
          gameId: 'Город пепла',
        }),
      })
    )
  })

  it('должен отправлять trackPageView для переходов и добавлять game_id в trackEvent', () => {
    const engine = new ReactiveEngine()
    const analytics = engine.inject(AnalyticsService)
    analytics.onInit()
    postMessageSpy.mockClear()

    analytics.trackPageView('/about')
    analytics.trackPageView('/about')
    expect(postMessageSpy).toHaveBeenCalledWith({
      type: 'track_pageview',
      payload: expect.objectContaining({
        url: `${mockLocation.origin}/#/about`,
        gameId: 'city_of_ash',
      }),
    })

    analytics.trackEvent('mission_victory', {
      mission_id: 'chapter-3-mission-noir-epilogue',
      elapsed_sec: 145,
    })

    expect(postMessageSpy).toHaveBeenLastCalledWith({
      type: 'track_event',
      payload: {
        action: 'mission_victory',
        params: {
          game_id: 'city_of_ash',
          mission_id: 'chapter-3-mission-noir-epilogue',
          elapsed_sec: 145,
        },
        clientId: expect.stringMatching(/^\d+\.\d+$/),
      },
    })
  })

  it('не должен создавать воркер, если аналитика выключена или отсутствуют ключи GA4', () => {
    vi.stubEnv('VITE_METRICS_ENABLED', '0')
    vi.stubEnv('PROD', false)

    const engine = new ReactiveEngine()
    const analytics = engine.inject(AnalyticsService)
    analytics.onInit()

    expect(postMessageSpy).not.toHaveBeenCalled()
  })

  it('должен заменять устаревший нечисловой clientId в localStorage на валидный формат GA4 (<digits>.<digits>)', () => {
    localStorage.setItem('re_3d_ga_client_id', 'legacy_base36_id_abc123')

    const engine = new ReactiveEngine()
    const analytics = engine.inject(AnalyticsService)
    analytics.onInit()

    const pageViewCall = postMessageSpy.mock.calls[1]?.[0] as {
      payload: { clientId: string }
    }
    expect(pageViewCall.payload.clientId).toMatch(/^\d+\.\d+$/)
    expect(pageViewCall.payload.clientId).not.toBe('legacy_base36_id_abc123')
  })
})
