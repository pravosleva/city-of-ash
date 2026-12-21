import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { createRouter, useRouter } from '@pravosleva/reactive-engine/router'
import { LoopService } from './LoopService'
import { MenuService } from './MenuService'
import { InputService } from './InputService'

describe('Встроенный хэш-роутинг (@pravosleva/reactive-engine/router)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('инициализируется на корневом маршруте /, переключается на /about со срабатыванием guard паузы и возвращается обратно', async () => {
    const engine = new ReactiveEngine()
    const loop = engine.inject(LoopService)
    const menu = engine.inject(MenuService)
    const input = engine.inject(InputService)

    await vi.advanceTimersByTimeAsync(0)

    const exitPointerLockSpy = vi.spyOn(input, 'exitPointerLock')

    const router = createRouter({
      engine,
      mode: 'hash',
      routes: [
        { path: '/', component: () => null as unknown as Node },
        {
          path: '/about',
          beforeEnter: () => {
            input.exitPointerLock()
            loop.isPaused.value = true
            menu.screenMode.value = 'menu'
            return true
          },
          component: () => null as unknown as Node,
        },
      ],
    })

    // 1. По умолчанию активен корневой маршрут '/'
    expect(useRouter()).toBe(router)
    expect(router.path.value).toBe('/')
    expect(router.isActive('/', true)).toBe(true)
    expect(router.isActive('/about', true)).toBe(false)

    // 2. Имитируем активную игру и переход на страницу '/about'
    menu.screenMode.value = 'playing'
    loop.isPaused.value = false

    router.navigate('/about')

    expect(router.path.value).toBe('/about')
    expect(router.isActive('/about', true)).toBe(true)
    expect(exitPointerLockSpy).toHaveBeenCalledTimes(1)
    expect(loop.isPaused.value).toBe(true)
    expect(menu.screenMode.value).toBe('menu')

    // 3. Возвращаемся в главное меню ('/')
    router.navigate('/')
    expect(router.path.value).toBe('/')
    expect(router.isActive('/', true)).toBe(true)

    router.destroy()
    expect(() => useRouter()).toThrow('[ReactiveRouter] No active router found')
  })

  it('поддерживает инициализацию из начального window.location.hash === "#/about"', async () => {
    const listeners = new Map<string, Set<EventListener>>()
    const mockWindow = {
      location: {
        hash: '#/about',
        pathname: '/',
        search: '',
      },
      history: {
        back: vi.fn(),
        pushState: vi.fn(),
        replaceState: vi.fn(),
      },
      addEventListener: vi.fn((event: string, cb: EventListener) => {
        if (!listeners.has(event)) listeners.set(event, new Set())
        listeners.get(event)!.add(cb)
      }),
      removeEventListener: vi.fn((event: string, cb: EventListener) => {
        listeners.get(event)?.delete(cb)
      }),
    }

    vi.stubGlobal('window', mockWindow)

    const engine = new ReactiveEngine()
    const loop = engine.inject(LoopService)
    const menu = engine.inject(MenuService)

    await vi.advanceTimersByTimeAsync(0)

    const router = createRouter({
      engine,
      mode: 'hash',
      routes: [
        { path: '/', component: () => null as unknown as Node },
        { path: '/about', component: () => null as unknown as Node },
      ],
    })

    // Стартовый путь считывается из window.location.hash
    expect(router.path.value).toBe('/about')
    expect(router.matched.value?.route.path).toBe('/about')
    expect(loop.isPaused.value).toBe(true)
    expect(menu.screenMode.value).toBe('menu')

    // Имитируем нажатие кнопки «Назад» в браузере (hashchange -> '#/')
    mockWindow.location.hash = '#/'
    for (const cb of listeners.get('hashchange') ?? []) {
      cb(new Event('hashchange'))
    }

    expect(router.path.value).toBe('/')
    expect(router.matched.value?.route.path).toBe('/')

    router.destroy()
    expect(mockWindow.removeEventListener).toHaveBeenCalledWith('hashchange', expect.any(Function))
  })
})
