import * as THREE from 'three'
import type { CleanupFn, ReactiveEngine } from '@pravosleva/reactive-engine'
import type { ReactiveEntity } from '../../core/WorldService'
import { AssetService } from '../AssetService'
import type { BuiltVisual } from './types'

export interface GltfPrefabOptions {
  url: string
  scale?: number
  yOffset?: number
  /** Соответствие entity.state -> имя клипа внутри GLB-файла */
  clipMap?: Record<string, string>
}

export function buildGltfPrefab(
  entity: ReactiveEntity,
  engine: ReactiveEngine,
  options: GltfPrefabOptions
): BuiltVisual {
  const assets = engine.inject(AssetService)
  const root = new THREE.Group()
  const scale = options.scale ?? 1
  const yOffset = options.yOffset ?? 0

  // 1. Временный лёгкий плейсхолдер на время асинхронной загрузки
  const placeholderGeo = new THREE.BoxGeometry(entity.size.x, entity.size.y, entity.size.z)
  const placeholderMat = new THREE.MeshBasicMaterial({
    color: entity.color,
    wireframe: true,
  })
  const placeholder = new THREE.Mesh(placeholderGeo, placeholderMat)
  placeholder.position.y = entity.size.y / 2
  root.add(placeholder)

  let mixer: THREE.AnimationMixer | null = null
  let activeAction: THREE.AnimationAction | null = null
  let disposed = false
  const actionsByName = new Map<string, THREE.AnimationAction>()

  const disposeBindings: CleanupFn[] = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
  ]

  // 2. Асинхронная загрузка и клонирование GLTF-модели
  assets
    .instantiate(options.url)
    .then(({ scene, animations }) => {
      if (disposed) return

      // Убираем плейсхолдер
      root.remove(placeholder)
      placeholderGeo.dispose()
      placeholderMat.dispose()

      scene.scale.setScalar(scale)
      scene.position.y = yOffset
      root.add(scene)

      // Настраиваем скелетную анимацию, если в модели есть клипы
      if (animations.length > 0) {
        mixer = new THREE.AnimationMixer(scene)
        for (const clip of animations) {
          actionsByName.set(clip.name.toLowerCase(), mixer.clipAction(clip))
        }

        // Реактивное переключение анимации при изменении entity.state
        const animEffectDispose = engine.effect(() => {
          const stateKey = entity.state.value.toLowerCase()
          const mappedClipName = (options.clipMap?.[stateKey] ?? stateKey).toLowerCase()
          const nextAction =
            actionsByName.get(mappedClipName) ?? actionsByName.values().next().value

          if (nextAction && nextAction !== activeAction) {
            nextAction.reset().fadeIn(0.2).play()
            activeAction?.fadeOut(0.2)
            activeAction = nextAction
          }
        })
        disposeBindings.push(animEffectDispose)
      }
    })
    .catch((err) => {
      console.error(`[GltfPrefab] Не удалось загрузить модель ${options.url}:`, err)
    })

  return {
    root,
    disposeBindings: [
      ...disposeBindings,
      () => {
        disposed = true
        mixer?.stopAllAction()
        placeholderGeo.dispose()
        placeholderMat.dispose()
      },
    ],
    onFrame: (dt) => {
      mixer?.update(dt)
    },
  }
}
