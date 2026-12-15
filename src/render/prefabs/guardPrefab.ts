import * as THREE from 'three'
import type { PrefabBuilder } from './types'

interface Droplet {
  mesh: THREE.Mesh
  vx: number
  vy: number
  vz: number
  life: number
}

export const buildGuardPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()

  // 1. Тело (остаётся лежать на полу после смерти)
  const torsoGroup = new THREE.Group()
  const bodyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.1, 0.45),
    new THREE.MeshLambertMaterial({ color: entity.color })
  )
  bodyMesh.position.y = 0.55
  torsoGroup.add(bodyMesh)
  root.add(torsoGroup)

  // 2. Отдельная голова (до смерти сидит на плечах)
  const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.42, 0.42),
    new THREE.MeshLambertMaterial({ color: 0xfde68a })
  )
  headMesh.position.set(0, 1.35, 0)
  root.add(headMesh)

  // Состояние полёта головы и частиц
  let headDetached = false
  let headVel = { x: 0, y: 0, z: 0 }
  let headSpin = { x: 0, z: 0 }
  let fallProgress = 0
  const droplets: Droplet[] = []

  const dropGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11)
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 })

  const spawnSplash = (dirX: number, dirZ: number) => {
    for (let i = 0; 28 > i; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat)
      m.position.set(0, 1.25, 0)
      root.add(m)

      const spread = 0.55
      const speed = 3.5 + Math.random() * 6.5
      droplets.push({
        mesh: m,
        vx: (dirX + (Math.random() - 0.5) * spread) * speed,
        vy: 2.2 + Math.random() * 4.5,
        vz: (dirZ + (Math.random() - 0.5) * spread) * speed,
        life: 1.8 + Math.random() * 1.2,
      })
    }
  }

  const disposeEffect = engine.effect(() => {
    const alive = entity.isAlive.value
    root.visible = entity.isActive.value

    if (!alive && !headDetached) {
      headDetached = true
      const { x: dx, z: dz } = entity.lastHitDir

      // Импульс отлетающей головы по вектору пули
      headVel = {
        x: dx * (6 + Math.random() * 3),
        y: 4.8,
        z: dz * (6 + Math.random() * 3),
      }
      headSpin = { x: (Math.random() - 0.5) * 14, z: (Math.random() - 0.5) * 14 }

      spawnSplash(dx, dz)
    } else if (alive && headDetached) {
      // Сброс при рестарте без пересоздания меша
      headDetached = false
      fallProgress = 0
      torsoGroup.rotation.set(0, 0, 0)
      headMesh.position.set(0, 1.35, 0)
      headMesh.rotation.set(0, 0, 0)
    }
  })

  return {
    root,
    disposeBindings: [
      disposeEffect,
      () => {
        dropGeo.dispose()
        dropMat.dispose()
      },
    ],
    onFrame: (dt) => {
      // Физика отлетевшей головы
      if (headDetached) {
        if (1 > fallProgress) {
          fallProgress = Math.min(1, fallProgress + dt * 3.5)
          torsoGroup.rotation.x = (-Math.PI / 2) * fallProgress
        }

        if (headMesh.position.y > 0.21 || headVel.y > 0) {
          headVel.y -= 16 * dt // гравитация
          headMesh.position.x += headVel.x * dt
          headMesh.position.y += headVel.y * dt
          headMesh.position.z += headVel.z * dt
          headMesh.rotation.x += headSpin.x * dt
          headMesh.rotation.z += headSpin.z * dt

          if (0.21 >= headMesh.position.y) {
            headMesh.position.y = 0.21
            headVel.x *= 0.45
            headVel.z *= 0.45
            headVel.y = Math.abs(headVel.y) > 1.2 ? -headVel.y * 0.35 : 0
          }
        }
      }

      // Физика брызг (дуга падения + лужицы на полу)
      for (let i = droplets.length - 1; i + 1 > 0; i--) {
        const d = droplets[i]
        d.life -= dt
        if (0 >= d.life) {
          root.remove(d.mesh)
          droplets.splice(i, 1)
          continue
        }

        if (d.mesh.position.y > 0.03) {
          d.vy -= 18 * dt
          d.mesh.position.x += d.vx * dt
          d.mesh.position.y += d.vy * dt
          d.mesh.position.z += d.vz * dt

          // Капля упала на пол — расплющиваем в лужицу
          if (0.03 >= d.mesh.position.y) {
            d.mesh.position.y = 0.02
            d.mesh.scale.set(1.8, 0.2, 1.8)
          }
        }
      }
    },
  }
}
