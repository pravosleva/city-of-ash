import * as THREE from 'three'
import type { CleanupFn, ReactiveEngine } from '@pravosleva/reactive-engine'
import type { ReactiveEntity } from '../../core/WorldService'

interface HitSpark {
  mesh: THREE.Mesh
  vx: number
  vy: number
  vz: number
  life: number
}

export interface HitFeedbackHandle {
  onFrame: (dt: number) => void
  dispose: CleanupFn
}

export function attachHitFeedback(
  root: THREE.Group,
  entity: ReactiveEntity,
  engine: ReactiveEngine
): HitFeedbackHandle {
  let prevHp = entity.hp.value
  let flashTimer = 0

  // Запоминаем исходные цвета материалов мешей внутри модели для корректного восстановления
  const originalColors = new Map<THREE.MeshStandardMaterial | THREE.MeshLambertMaterial, number>()
  const sparks: HitSpark[] = []

  const sparkGeo = new THREE.BoxGeometry(0.09, 0.09, 0.09)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })

  const triggerFlash = () => {
    flashTimer = 0.12
        root.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (!mesh.isMesh) return
      const mat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshLambertMaterial
      if (mat && 'color' in mat && ('isMeshLambertMaterial' in mat || 'isMeshStandardMaterial' in mat)) {
        if (!originalColors.has(mat)) {
          originalColors.set(mat, mat.color.getHex())
        }
        mat.color.setHex(0xffffff)
      }
    })
  }

  const restoreColors = () => {
    for (const [mat, hex] of originalColors.entries()) {
      mat.color.setHex(hex)
    }
  }

  const spawnSparks = () => {
    const { x: dx, z: dz } = entity.lastHitDir
    const hitHeight = Math.min(1.1, entity.size.y * 0.55)

    const targetParent = root.parent ?? root
    const offsetX = targetParent === root ? 0 : root.position.x
    const offsetZ = targetParent === root ? 0 : root.position.z

    for (let i = 0; 12 > i; i++) {
      const m = new THREE.Mesh(sparkGeo, sparkMat)
      m.position.set(offsetX, hitHeight, offsetZ)
      targetParent.add(m)

      const speed = 3.0 + Math.random() * 5.0
      sparks.push({
        mesh: m,
        vx: (dx + (Math.random() - 0.5) * 1.2) * speed,
        vy: 1.5 + Math.random() * 3.5,
        vz: (dz + (Math.random() - 0.5) * 1.2) * speed,
        life: 0.35 + Math.random() * 0.2,
      })
    }
  }

  const disposeEffect = engine.effect(() => {
    const currentHp = entity.hp.value
    if (prevHp > currentHp) {
      triggerFlash()
      // Если враг ещё жив — пускаем сноп искр (при смерти guard сработает его собственный эффект)
      if (currentHp > 0 || entity.prefab !== 'guard') {
        spawnSparks()
      }
    }
    prevHp = currentHp
  })

  return {
    onFrame: (dt: number) => {
      if (flashTimer > 0) {
        flashTimer -= dt
        if (0 >= flashTimer) {
          restoreColors()
        }
      }

      for (let i = sparks.length - 1; i + 1 > 0; i--) {
        const s = sparks[i]
        s.life -= dt
        if (0 >= s.life) {
          s.mesh.parent?.remove(s.mesh)
          sparks.splice(i, 1)
          continue
        }
        s.vy -= 15 * dt
        s.mesh.position.x += s.vx * dt
        s.mesh.position.y += s.vy * dt
        s.mesh.position.z += s.vz * dt
        s.mesh.rotation.x += 12 * dt
        s.mesh.rotation.y += 12 * dt
      }
    },
    dispose: () => {
      disposeEffect()
      restoreColors()
      originalColors.clear()
      for (const s of sparks) {
        s.mesh.parent?.remove(s.mesh)
      }
      sparks.length = 0
      sparkGeo.dispose()
      sparkMat.dispose()
    },
  }
}
