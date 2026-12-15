import * as THREE from 'three'
import type { PrefabBuilder } from './types'

interface HitSpark {
  mesh: THREE.Mesh
  vx: number
  vy: number
  vz: number
  life: number
}

export const buildPlayerPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()

  // 1. Модель игрока
  const bodyMat = new THREE.MeshLambertMaterial({ color: entity.color })
  const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.75, 8, 16), bodyMat)
  bodyMesh.position.y = 0.8
  root.add(bodyMesh)

  // Визор-направление (чтобы было видно, куда смотрит игрок)
  const visorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.18, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  )
  visorMesh.position.set(0, 1.15, -0.35)
  root.add(visorMesh)

  // 3. Состояние вспышки и искр при получении урона
  let prevHp = entity.hp.value
  let flashTimer = 0
  const sparks: HitSpark[] = []
  const sparkGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e })

  const spawnHitParticles = () => {
    const { x: dx, z: dz } = entity.lastHitDir
    for (let i = 0; 14 > i; i++) {
      const m = new THREE.Mesh(sparkGeo, sparkMat)
      m.position.set(0, 1.0, 0)
      root.add(m)

      const speed = 2.5 + Math.random() * 4.5
      sparks.push({
        mesh: m,
        vx: (dx + (Math.random() - 0.5) * 1.1) * speed,
        vy: 1.8 + Math.random() * 3.2,
        vz: (dz + (Math.random() - 0.5) * 1.1) * speed,
        life: 0.45 + Math.random() * 0.25,
      })
    }
  }

  const disposeEffect = engine.effect(() => {
    const currentHp = entity.hp.value

    root.visible = entity.isAlive.value && entity.isActive.value

    // Если HP уменьшилось — запускаем вспышку урона и частицы попадания
    if (prevHp > currentHp) {
      flashTimer = 0.18
      bodyMat.color.setHex(0xff2a55)
      spawnHitParticles()
    }
    prevHp = currentHp
  })

  return {
    root,
    disposeBindings: [
      disposeEffect,
      () => {
        bodyMat.dispose()
        sparkGeo.dispose()
        sparkMat.dispose()
      },
    ],
    onFrame: (dt) => {
      // Возврат исходного цвета корпуса после вспышки
      if (flashTimer > 0) {
        flashTimer -= dt
        if (0 >= flashTimer) {
          bodyMat.color.setHex(entity.color)
        }
      }

      // Физика разлёта частиц при попадании
      for (let i = sparks.length - 1; i + 1 > 0; i--) {
        const s = sparks[i]
        s.life -= dt
        if (0 >= s.life) {
          root.remove(s.mesh)
          sparks.splice(i, 1)
          continue
        }
        s.vy -= 14 * dt
        s.mesh.position.x += s.vx * dt
        s.mesh.position.y += s.vy * dt
        s.mesh.position.z += s.vz * dt
      }
    },
  }
}
