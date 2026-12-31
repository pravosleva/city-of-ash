import * as THREE from 'three'
import type { PrefabBuilder } from './types'
import { WorldService } from '../../core/WorldService'
import { ModelCacheService, type SpawnedGltfInstance } from '../ModelCacheService'

export const buildGltfModelPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const modelCache = engine.inject(ModelCacheService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  const baseRotY = Number(entity.meta.rotY ?? 0)
  rig.rotation.y = baseRotY
  root.add(rig)

  const modelUrl = String(entity.meta.modelUrl ?? '')
  const sx = entity.size.x || 1
  const sy = entity.size.y || 1.8
  const sz = entity.size.z || 1

  // Лёгкая каркасная заглушка на время асинхронной загрузки .glb
  const placeholderGeo = new THREE.BoxGeometry(sx * 0.7, sy * 0.85, sz * 0.7)
  const placeholderMat = new THREE.MeshBasicMaterial({
    color: entity.color || 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.35,
  })
  const placeholder = new THREE.Mesh(placeholderGeo, placeholderMat)
  placeholder.position.y = sy * 0.425
  rig.add(placeholder)

  let instance: SpawnedGltfInstance | null = null
  let isDisposed = false
  let lastClipKey = ''

  if (modelUrl) {
    modelCache
      .instantiate(modelUrl, {
        targetSize: { x: sx, y: sy, z: sz },
        alignBottomToZero: entity.meta.alignBottomToZero !== false,
        scaleMultiplier: Number(entity.meta.scaleMultiplier ?? 1),
        stretchToFit: Boolean(entity.meta.stretchToFit),
        enableShadows: entity.meta.enableShadows !== false,
        maxMetalness: Number(entity.meta.maxMetalness ?? 0.45),
        initialClip: (entity.meta.animClip as string | number | undefined) ?? 0,
      })
      .then((loaded) => {
        if (isDisposed) {
          loaded.dispose()
          return
        }
        instance = loaded
        // Поправка на исходную ось "вперёд" у сторонней модели (например, Math.PI, если модель смотрит назад)
        if (entity.meta.modelYawOffset !== undefined) {
          loaded.scene.rotation.y = Number(entity.meta.modelYawOffset)
        }
        rig.remove(placeholder)
        placeholderGeo.dispose()
        placeholderMat.dispose()
        rig.add(loaded.scene)
      })
      .catch((err) => {
        console.error(`[gltf-model] Не удалось загрузить "${modelUrl}":`, err)
      })
  }

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
      const desiredClip = String(entity.meta.animClip ?? entity.state.value ?? '')
      if (instance && desiredClip && desiredClip !== lastClipKey) {
        lastClipKey = desiredClip
        instance.playAnimation(desiredClip, 0.2)
      }
    }),
    () => {
      isDisposed = true
      if (instance) {
        instance.dispose()
        instance = null
      } else {
        placeholderGeo.dispose()
        placeholderMat.dispose()
      }
    },
  ]

  const shouldFacePlayer =
    entity.kind === 'enemy' && !entity.meta.stationary && entity.meta.facePlayer !== false

  return {
    root,
    disposeBindings,
    onFrame: (dt) => {
      if (instance?.mixer) {
        const animSpeed = Number(entity.meta.animSpeed ?? 1)
        instance.mixer.update(dt * animSpeed)
      }

      // Плавный поворот подвижного врага лицом к игроку (здания и декорации не поворачиваются)
      if (shouldFacePlayer && entity.isAlive.value) {
        const player = world.getEntity('player')
        if (player && player.isAlive.value) {
          const dx = player.pos.x - entity.pos.x
          const dz = player.pos.z - entity.pos.z
          if (dx * dx + dz * dz > 0.01) {
            const targetYaw = Math.atan2(dx, dz) + baseRotY
            let diff = targetYaw - rig.rotation.y
            while (diff > Math.PI) diff -= Math.PI * 2
            while (-Math.PI > diff) diff += Math.PI * 2
            rig.rotation.y += diff * Math.min(1, dt * 8.5)
          }
        }
      }
    },
  }
}
