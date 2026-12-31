import * as THREE from 'three'
import { BaseREServiceEnhanced } from '@pravosleva/reactive-engine'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone as cloneSkinnedScene } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'

const getBaseUrl = (): string => {
  const raw = import.meta.env.BASE_URL ?? './'
  return raw.endsWith('/') ? raw : `${raw}/`
}

/**
 * Приводит путь к модели к корректному URL с учётом `import.meta.env.BASE_URL`.
 * Внешние URL (`http://`, `https://`, `blob:`, `data:`) возвращаются без изменений.
 */
export const resolveModelUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim()
  if (!trimmed) return ''
  if (/^(?:https?:|blob:|data:|\/{2})/i.test(trimmed)) {
    return trimmed
  }
  const cleanPath = trimmed.replace(/^\.?\//, '')
  return `${getBaseUrl()}${cleanPath}`
}

export interface SpawnedGltfInstance {
  /** Корневой контейнер с отмасштабированной и выровненной моделью */
  scene: THREE.Group
  /** Список всех встроенных анимационных клипов из файла */
  animations: THREE.AnimationClip[]
  /** Миксер анимаций для этого экземпляра (если в модели есть клипы) */
  mixer: THREE.AnimationMixer | null
  /** Запускает клип по имени или индексу с плавным переходом */
  playAnimation: (
    nameOrIndex: string | number,
    fadeSec?: number,
    loopMode?: THREE.AnimationActionLoopStyles
  ) => THREE.AnimationAction | null
  /** Очистка ресурсов экземпляра при удалении сущности */
  dispose: () => void
}

export interface LoadGltfOptions {
  /** Целевые габариты { x, y, z } из entity.size для автоматического масштабирования */
  targetSize?: { x: number; y: number; z: number }
  /** Выравнивать ли нижнюю грань модели строго по y = 0 (по умолчанию true) */
  alignBottomToZero?: boolean
  /** Дополнительный ручной множитель масштаба поверх авто-подгонки (по умолчанию 1) */
  scaleMultiplier?: number
  /** Имя или индекс стартовой анимации (если не задано — запускается клип 0, если он есть) */
  initialClip?: string | number
  /** Максимально допустимый metalness у PBR-материалов (по умолчанию 0.45, чтобы модель не чернела без envMap) */
  maxMetalness?: number
  /** Включить ли отбрасывание и приём теней для всех мешей модели (по умолчанию true) */
  enableShadows?: boolean
  /** Если true — растягивает модель по каждой оси X/Y/Z точно под targetSize (полезно для зданий и стен) */
  stretchToFit?: boolean
}

const disposeObject3DResources = (root: THREE.Object3D): void => {
  const disposedGeos = new Set<THREE.BufferGeometry>()
  const disposedMats = new Set<THREE.Material>()

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (!mesh.isMesh) return

    if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
      disposedGeos.add(mesh.geometry)
      mesh.geometry.dispose()
    }

    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
    for (const mat of materials) {
      if (disposedMats.has(mat)) continue
      disposedMats.add(mat)

      for (const value of Object.values(mat)) {
        if (value && typeof value === 'object' && 'isTexture' in value) {
          ;(value as THREE.Texture).dispose()
        }
      }
      mat.dispose()
    }
  })
}

export class ModelCacheService extends BaseREServiceEnhanced {
  private readonly cache = new Map<string, Promise<GLTF>>()
  private readonly loadedScenes = new Set<THREE.Object3D>()
  private readonly rawBoundsCache = new Map<string, THREE.Box3>()
  /** Количество 3D-моделей, находящихся в процессе загрузки и распаковки */
  public readonly pendingCount = this.engine.signal<number>(0)

  private readonly dracoLoader = (() => {
    const draco = new DRACOLoader()
    draco.setDecoderPath(`${getBaseUrl()}draco/`)
    return draco
  })()

  private readonly loader = (() => {
    const gltfLoader = new GLTFLoader()
    gltfLoader.setDRACOLoader(this.dracoLoader)
    return gltfLoader
  })()

  /** Загружает и кэширует исходный GLTF по URL (повторные вызовы возвращают тот же Promise) */
  public loadRaw(url: string): Promise<GLTF> {
    const resolvedUrl = resolveModelUrl(url)
    let pending = this.cache.get(resolvedUrl)
    if (!pending) {
      this.pendingCount.value += 1
      pending = new Promise<GLTF>((resolve, reject) => {
        this.loader.load(
          resolvedUrl,
          (gltf) => {
            if (gltf?.scene) this.loadedScenes.add(gltf.scene)
            resolve(gltf)
          },
          undefined,
          (err) => {
            this.cache.delete(resolvedUrl)
            this.rawBoundsCache.delete(resolvedUrl)
            reject(err)
          }
        )
      }).finally(() => {
        this.pendingCount.value = Math.max(0, this.pendingCount.value - 1)
      })
      this.cache.set(resolvedUrl, pending)
    }
    return pending
  }

  /** Предзагружает список URL моделей в кэш до начала миссии */
  public preload(urls: readonly string[]): Promise<void> {
    return Promise.all(
      urls.filter(Boolean).map((url) => this.loadRaw(url).catch(() => undefined))
    ).then(() => undefined)
  }

  /**
   * Создаёт независимый экземпляр модели (с безопасным клонированием костей SkeletonUtils),
   * адаптирует PBR-материалы и тени, подгоняет под габариты сущности и настраивает AnimationMixer.
   */
  public async instantiate(url: string, options: LoadGltfOptions = {}): Promise<SpawnedGltfInstance> {
    const gltf = await this.loadRaw(url)
    const clonedModel = cloneSkinnedScene(gltf.scene) as THREE.Group

    const maxMetalness = options.maxMetalness ?? 0.45
    const enableShadows = options.enableShadows !== false
    const clonedMaterials: THREE.Material[] = []

    clonedModel.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return

      if (enableShadows) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }

      if (mesh.material) {
        const rawMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        const adaptedMats = rawMats.map((srcMat) => {
          const mat = srcMat.clone()
          clonedMaterials.push(mat)

          if ('metalness' in mat && typeof mat.metalness === 'number' && mat.metalness > maxMetalness) {
            mat.metalness = maxMetalness
          }
          if ('roughness' in mat && typeof mat.roughness === 'number' && 0.25 > mat.roughness) {
            mat.roughness = 0.25
          }
          return mat
        })

        mesh.material = Array.isArray(mesh.material) ? adaptedMats : adaptedMats[0]
      }
    })

    const wrapper = new THREE.Group()
    wrapper.add(clonedModel)

    // Инициализируем AnimationMixer и применяем нулевой кадр до расчёта Box3,
    // чтобы кости SkinnedMesh заняли корректную позу с актуальными матрицами мира
    const animations = gltf.animations ?? []
    const mixer = animations.length > 0 ? new THREE.AnimationMixer(clonedModel) : null
    let activeAction: THREE.AnimationAction | null = null

    const playAnimation = (
      nameOrIndex: string | number,
      fadeSec = 0.2,
      loopMode: THREE.AnimationActionLoopStyles = THREE.LoopRepeat
    ): THREE.AnimationAction | null => {
      if (!mixer || animations.length === 0) return null
      const clip =
        typeof nameOrIndex === 'number'
          ? animations[nameOrIndex]
          : THREE.AnimationClip.findByName(animations, nameOrIndex)
      if (!clip) return null

      const nextAction = mixer.clipAction(clip)
      nextAction.setLoop(loopMode, Infinity)
      nextAction.clampWhenFinished = loopMode === THREE.LoopOnce

      if (activeAction && activeAction !== nextAction) {
        nextAction.reset().fadeIn(fadeSec).play()
        activeAction.fadeOut(fadeSec)
      } else {
        nextAction.reset().play()
      }
      activeAction = nextAction
      return nextAction
    }

    if (mixer && animations.length > 0) {
      playAnimation(options.initialClip ?? 0, 0)
      mixer.update(0)
    }

        const resolvedUrl = resolveModelUrl(url)
    let baseBox = this.rawBoundsCache.get(resolvedUrl)

    if (!baseBox) {
      wrapper.updateMatrixWorld(true)
      baseBox = new THREE.Box3().setFromObject(wrapper)
      this.rawBoundsCache.set(resolvedUrl, baseBox)
    }

    const initialScale = clonedModel.scale.clone()

    // Автоматическая подгонка размера модели под entity.size по закэшированному Box3 (O(1))
    if (options.targetSize) {
      const size = new THREE.Vector3()
      baseBox.getSize(size)

      const sy = size.y > 0.0001 ? options.targetSize.y / size.y : 1
      const sx = size.x > 0.0001 ? options.targetSize.x / size.x : sy
      const sz = size.z > 0.0001 ? options.targetSize.z / size.z : sy
      const mult = options.scaleMultiplier ?? 1

      if (options.stretchToFit) {
        clonedModel.scale.set(
          initialScale.x * sx * mult,
          initialScale.y * sy * mult,
          initialScale.z * sz * mult
        )
      } else {
        const uniformScale = Math.min(sx, sy, sz) * mult
        clonedModel.scale.multiplyScalar(uniformScale)
      }
    } else if (options.scaleMultiplier && options.scaleMultiplier !== 1) {
      clonedModel.scale.multiplyScalar(options.scaleMultiplier)
    }

    // Аналитически пересчитываем границы после масштабирования без повторного обхода вершин
    const ratioX = initialScale.x !== 0 ? clonedModel.scale.x / initialScale.x : 1
    const ratioY = initialScale.y !== 0 ? clonedModel.scale.y / initialScale.y : 1
    const ratioZ = initialScale.z !== 0 ? clonedModel.scale.z / initialScale.z : 1

    const minX = baseBox.min.x * ratioX
    const maxX = baseBox.max.x * ratioX
    const minY = baseBox.min.y * ratioY
    const minZ = baseBox.min.z * ratioZ
    const maxZ = baseBox.max.z * ratioZ

    clonedModel.position.x -= (minX + maxX) * 0.5
    clonedModel.position.z -= (minZ + maxZ) * 0.5
    if (options.alignBottomToZero !== false) {
      clonedModel.position.y -= minY
    }
    wrapper.updateMatrixWorld(true)

    return {
      scene: wrapper,
      animations,
      mixer,
      playAnimation,
      dispose: () => {
        if (mixer) {
          mixer.stopAllAction()
          mixer.uncacheRoot(clonedModel)
        }
        for (const mat of clonedMaterials) {
          mat.dispose()
        }
        wrapper.clear()
      },
    }
  }

  public destroy(): void {
    this.dracoLoader.dispose()
    this.rawBoundsCache.clear()
    for (const scene of this.loadedScenes) {
      disposeObject3DResources(scene)
    }
    this.loadedScenes.clear()
    this.cache.clear()
  }
}
