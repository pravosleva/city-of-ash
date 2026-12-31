import { describe, it, expect, beforeEach, vi } from 'vitest'
import * as THREE from 'three'
import { ReactiveEngine } from '@pravosleva/reactive-engine'
import { ModelCacheService, resolveModelUrl } from './ModelCacheService'

const loadSpy = vi.fn()

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => {
  return {
    GLTFLoader: class MockGLTFLoader {
      public load = loadSpy
      public setDRACOLoader = vi.fn()
    },
  }
})

vi.mock('three/examples/jsm/loaders/DRACOLoader.js', () => {
  return {
    DRACOLoader: class MockDRACOLoader {
      public setDecoderPath = vi.fn()
      public dispose = vi.fn()
    },
  }
})

vi.mock('three/examples/jsm/utils/SkeletonUtils.js', () => {
  return {
    clone: (source: THREE.Object3D) => source.clone(true),
  }
})

const createMockGltf = (withAnimations = true) => {
  const scene = new THREE.Group()
  // Меш размером 2 x 4 x 2, смещённый по Y от 1 до 5 (чтобы проверить alignBottomToZero)
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), new THREE.MeshBasicMaterial())
  mesh.position.set(3, 3, -2)
  scene.add(mesh)

  const idleTrack = new THREE.NumberKeyframeTrack('.position[y]', [0, 1], [0, 0.2])
  const walkTrack = new THREE.NumberKeyframeTrack('.position[z]', [0, 1], [0, 1])

  const animations = withAnimations
    ? [
        new THREE.AnimationClip('Idle', 1, [idleTrack]),
        new THREE.AnimationClip('Walk', 1, [walkTrack]),
      ]
    : []

  return { scene, animations }
}

describe('ModelCacheService', () => {
  let engine: ReactiveEngine
  let modelCache: ModelCacheService

  beforeEach(() => {
    loadSpy.mockReset()
    engine = new ReactiveEngine()
    modelCache = engine.inject(ModelCacheService)
  })

  it('должен кэшировать исходный GLTF по URL и не дублировать сетевые запросы при повторной загрузке', async () => {
    const mockGltf = createMockGltf(false)
    loadSpy.mockImplementation((_url, onLoad) => {
      onLoad(mockGltf)
    })

    const [first, second] = await Promise.all([
      modelCache.loadRaw('https://example.com'),
      modelCache.loadRaw('https://example.com'),
    ])

    expect(loadSpy).toHaveBeenCalledTimes(1)
    expect(first).toBe(mockGltf)
    expect(second).toBe(mockGltf)
  })

  it('должен удалять URL из кэша при ошибке загрузки, чтобы позволить повторную попытку', async () => {
    loadSpy.mockImplementationOnce((_url, _onLoad, _onProgress, onError) => {
      queueMicrotask(() => onError(new Error('Network error')))
    })

    await expect(modelCache.loadRaw('https://example.com')).rejects.toThrow('Network error')

    const validGltf = createMockGltf(false)
    loadSpy.mockImplementationOnce((_url, onLoad) => {
      queueMicrotask(() => onLoad(validGltf))
    })

    const recovered = await modelCache.loadRaw('https://example.com')
    expect(loadSpy).toHaveBeenCalledTimes(2)
    expect(recovered).toBe(validGltf)
  })

  it('должен масштабировать экземпляр под targetSize, выравнивать основание по y = 0 и управлять AnimationMixer', async () => {
    const mockGltf = createMockGltf(true)
    loadSpy.mockImplementation((_url, onLoad) => {
      onLoad(mockGltf)
    })

    // Исходный размер 2 x 4 x 2, целевой 1 x 2 x 1 -> коэффициент масштаба = 0.5
    const instance = await modelCache.instantiate('https://example.com', {
      targetSize: { x: 1, y: 2, z: 1 },
      alignBottomToZero: true,
      initialClip: 'Idle',
    })

    const box = new THREE.Box3().setFromObject(instance.scene)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)

    expect(size.x).toBeCloseTo(1, 3)
    expect(size.y).toBeCloseTo(2, 3)
    expect(size.z).toBeCloseTo(1, 3)
    expect(box.min.y).toBeCloseTo(0, 3)
    expect(center.x).toBeCloseTo(0, 3)
    expect(center.z).toBeCloseTo(0, 3)

    // Проверка запуска и переключения анимационных клипов в AnimationMixer
    expect(instance.mixer).not.toBeNull()
    expect(instance.animations).toHaveLength(2)

    const walkAction = instance.playAnimation('Walk', 0.15)
    expect(walkAction).not.toBeNull()
    expect(walkAction?.getClip().name).toBe('Walk')
    expect(walkAction?.isRunning()).toBe(true)

    // Несуществующий клип безопасно возвращает null
    expect(instance.playAnimation('NonExistentClip')).toBeNull()

    instance.dispose()
    expect(instance.scene.children).toHaveLength(0)
  })

  it('должен корректно нормализовать локальные и внешние пути в resolveModelUrl с учётом BASE_URL', () => {
    vi.stubEnv('BASE_URL', '/city-of-ash/')

    expect(resolveModelUrl('./models/bot.glb')).toBe('/city-of-ash/models/bot.glb')
    expect(resolveModelUrl('models/bot.glb')).toBe('/city-of-ash/models/bot.glb')
    expect(resolveModelUrl('/models/bot.glb')).toBe('/city-of-ash/models/bot.glb')
    const externalUrl = ['https:/', 'example.com', 'models', 'bot.glb'].join('/')
    expect(resolveModelUrl(externalUrl)).toBe(externalUrl)
    expect(resolveModelUrl('blob:http://localhost:5173/1234')).toBe('blob:http://localhost:5173/1234')

    vi.unstubAllEnvs()
  })

  it('должен дедуплицировать сетевой запрос при передаче эквивалентных путей ("./models/bot.glb" и "models/bot.glb")', async () => {
    vi.stubEnv('BASE_URL', '/city-of-ash/')
    const mockGltf = createMockGltf(false)
    loadSpy.mockImplementation((_url, onLoad) => {
      onLoad(mockGltf)
    })

    const [a, b, c] = await Promise.all([
      modelCache.loadRaw('./models/bot.glb'),
      modelCache.loadRaw('models/bot.glb'),
      modelCache.loadRaw('/models/bot.glb'),
    ])

    expect(loadSpy).toHaveBeenCalledTimes(1)
    expect(loadSpy).toHaveBeenCalledWith('/city-of-ash/models/bot.glb', expect.any(Function), undefined, expect.any(Function))
    expect(a).toBe(mockGltf)
    expect(b).toBe(mockGltf)
    expect(c).toBe(mockGltf)

    vi.unstubAllEnvs()
  })

  it('должен кэшировать исходный Box3 по URL и не вызывать setFromObject повторно при спавне клонов с разными размерами', async () => {
    const mockGltf = createMockGltf(false)
    loadSpy.mockImplementation((_url, onLoad) => {
      onLoad(mockGltf)
    })

    const setFromObjectSpy = vi.spyOn(THREE.Box3.prototype, 'setFromObject')

    // 1. Первый экземпляр: вычисляет Box3 один раз и сохраняет в rawBoundsCache
    const inst1 = await modelCache.instantiate('./models/cached_building.glb', {
      targetSize: { x: 4, y: 8, z: 4 },
      alignBottomToZero: true,
    })
    expect(setFromObjectSpy).toHaveBeenCalledTimes(1)

    // 2. Второй экземпляр с другими целевыми габаритами и другим форматом пути: пересчёт без setFromObject
    const inst2 = await modelCache.instantiate('models/cached_building.glb', {
      targetSize: { x: 1, y: 2, z: 1 },
      alignBottomToZero: true,
    })
    expect(setFromObjectSpy).toHaveBeenCalledTimes(1)

    // Проверяем корректность аналитического выравнивания второго клона (размер 1 x 2 x 1, низ на y = 0)
    setFromObjectSpy.mockRestore()
    const box2 = new THREE.Box3().setFromObject(inst2.scene)
    const size2 = new THREE.Vector3()
    box2.getSize(size2)

    expect(size2.x).toBeCloseTo(1, 3)
    expect(size2.y).toBeCloseTo(2, 3)
    expect(size2.z).toBeCloseTo(1, 3)
    expect(box2.min.y).toBeCloseTo(0, 3)

    inst1.dispose()
    inst2.dispose()
  })

  it('должен корректно увеличивать и сбрасывать счётчик pendingCount при параллельной загрузке и ошибках', async () => {
    const callbacks = new Map<
      string,
      { onLoad: (gltf: unknown) => void; onError: (err: Error) => void }
    >()

    loadSpy.mockImplementation((url: string, onLoad, _onProgress, onError) => {
      callbacks.set(url, { onLoad, onError })
    })

    expect(modelCache.pendingCount.value).toBe(0)

    // Запускаем две уникальные модели + один дубликат
    const p1 = modelCache.loadRaw('./models/bot_a.glb')
    const p1Dup = modelCache.loadRaw('models/bot_a.glb')
    const p2 = modelCache.loadRaw('./models/bot_b.glb')

    // Уникальных сетевых загрузок — 2
    expect(modelCache.pendingCount.value).toBe(2)

    // Завершаем первую модель -> остаётся 1 активная загрузка
    const resolvedA = Array.from(callbacks.keys()).find((k) => k.endsWith('bot_a.glb'))!
    callbacks.get(resolvedA)!.onLoad(createMockGltf(false))
    await Promise.all([p1, p1Dup])

    expect(modelCache.pendingCount.value).toBe(1)

    // Вторая модель падает с ошибкой -> счётчик всё равно сбрасывается в 0
    const resolvedB = Array.from(callbacks.keys()).find((k) => k.endsWith('bot_b.glb'))!
    callbacks.get(resolvedB)!.onError(new Error('Failed to load bot_b'))
    await expect(p2).rejects.toThrow('Failed to load bot_b')

    expect(modelCache.pendingCount.value).toBe(0)
  })

})
