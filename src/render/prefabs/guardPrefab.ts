import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

interface DropletState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
}

export const buildGuardPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const armorColor = entity.color || 0xf43f5e
  const darkMetal = 0x1e293b
  const visorColor = 0x38bdf8

  const armorMat = new THREE.MeshLambertMaterial({ color: armorColor })
  const darkMat = new THREE.MeshLambertMaterial({ color: darkMetal })
  const visorMat = new THREE.MeshLambertMaterial({
    color: visorColor,
    emissive: visorColor,
    emissiveIntensity: 0.75,
  })

  // 1. Ноги
  const legGeo = new THREE.BoxGeometry(0.22, 0.58, 0.24)
  const leftLeg = new THREE.Mesh(legGeo, darkMat)
  leftLeg.position.set(-0.18, 0.29, 0)
  const rightLeg = new THREE.Mesh(legGeo, darkMat)
  rightLeg.position.set(0.18, 0.29, 0)
  bodyGroup.add(leftLeg, rightLeg)

  // 2. Торс и нагрудный бронежилет
  const torsoGeo = new THREE.BoxGeometry(0.66, 0.68, 0.42)
  const torso = new THREE.Mesh(torsoGeo, armorMat)
  torso.position.y = 0.92
  bodyGroup.add(torso)

  const chestPlateGeo = new THREE.BoxGeometry(0.54, 0.44, 0.48)
  const chestPlate = new THREE.Mesh(chestPlateGeo, darkMat)
  chestPlate.position.set(0, 0.96, 0.02)
  bodyGroup.add(chestPlate)

  const coreGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 10)
  coreGeo.rotateX(Math.PI / 2)
  const coreMesh = new THREE.Mesh(coreGeo, visorMat)
  coreMesh.position.set(0, 0.98, 0.03)
  bodyGroup.add(coreMesh)

  const packGeo = new THREE.BoxGeometry(0.42, 0.5, 0.22)
  const backpack = new THREE.Mesh(packGeo, darkMat)
  backpack.position.set(0, 0.96, -0.28)
  bodyGroup.add(backpack)

  // 3. Наплечники и руки
  const shoulderGeo = new THREE.BoxGeometry(0.26, 0.24, 0.34)
  const leftShoulder = new THREE.Mesh(shoulderGeo, armorMat)
  leftShoulder.position.set(-0.46, 1.16, 0)
  const rightShoulder = new THREE.Mesh(shoulderGeo, armorMat)
  rightShoulder.position.set(0.46, 1.16, 0)
  bodyGroup.add(leftShoulder, rightShoulder)

  const armGeo = new THREE.BoxGeometry(0.18, 0.48, 0.2)
  const leftArm = new THREE.Mesh(armGeo, darkMat)
  leftArm.position.set(-0.46, 0.84, 0.08)
  leftArm.rotation.x = -0.35

  const rightArm = new THREE.Mesh(armGeo, darkMat)
  rightArm.position.set(0.46, 0.84, 0.14)
  rightArm.rotation.x = -0.65
  bodyGroup.add(leftArm, rightArm)

  // 4. Плазменная винтовка (направлена вдоль локальной оси +Z) и дульная вспышка
  const gunBodyGeo = new THREE.BoxGeometry(0.12, 0.16, 0.72)
  const gunBody = new THREE.Mesh(gunBodyGeo, darkMat)
  gunBody.position.set(0.36, 0.86, 0.42)
  bodyGroup.add(gunBody)

  const barrelGeo = new THREE.BoxGeometry(0.07, 0.07, 0.28)
  const barrelTip = new THREE.Mesh(barrelGeo, visorMat)
  barrelTip.position.set(0.36, 0.88, 0.82)
  bodyGroup.add(barrelTip)

  const flashGeo = new THREE.SphereGeometry(0.2, 8, 8)
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfda4af,
    transparent: true,
    opacity: 0.95,
  })
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat)
  muzzleFlash.position.set(0.36, 0.88, 1.02)
  muzzleFlash.visible = false
  bodyGroup.add(muzzleFlash)

  // 5. Голова в шлеме (отлетает при гибели)
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.48, 0)

  const helmetGeo = new THREE.BoxGeometry(0.38, 0.36, 0.4)
  const helmet = new THREE.Mesh(helmetGeo, armorMat)
  headGroup.add(helmet)

  const visorGeo = new THREE.BoxGeometry(0.34, 0.12, 0.06)
  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, 0.02, 0.19)
  headGroup.add(visor)

  const crestGeo = new THREE.BoxGeometry(0.08, 0.08, 0.36)
  const crest = new THREE.Mesh(crestGeo, darkMat)
  crest.position.set(0, 0.2, 0)
  headGroup.add(crest)

  bodyGroup.add(headGroup)

  // 6. Пул частиц брызг (дуга падения) и лужиц на полу при попаданиях
  const DROPLET_POOL_SIZE = 18
  const PUDDLE_POOL_SIZE = 14
  const splashGeo = new THREE.SphereGeometry(0.055, 6, 6)
  const puddleGeo = new THREE.CircleGeometry(0.18, 10)
  puddleGeo.rotateX(-Math.PI / 2)

  const splashMat = new THREE.MeshBasicMaterial({ color: 0xb91c1c })
  const puddleMat = new THREE.MeshBasicMaterial({
    color: 0x7f1d1d,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  })

  const droplets: DropletState[] = []
  for (let i = 0; i < DROPLET_POOL_SIZE; i++) {
    const mesh = new THREE.Mesh(splashGeo, splashMat)
    mesh.visible = false
    root.add(mesh)
    droplets.push({ mesh, active: false, vx: 0, vy: 0, vz: 0 })
  }

  const puddles: THREE.Mesh[] = []
  for (let i = 0; i < PUDDLE_POOL_SIZE; i++) {
    const mesh = new THREE.Mesh(puddleGeo, puddleMat)
    mesh.visible = false
    root.add(mesh)
    puddles.push(mesh)
  }

  let dropletCursor = 0
  let puddleCursor = 0

  const spawnSplashBurst = (count: number, power: number) => {
    const dirX = entity.lastHitDir.x
    const dirZ = entity.lastHitDir.z

    for (let i = 0; i < count; i++) {
      const slot = droplets[dropletCursor]
      dropletCursor = (dropletCursor + 1) % DROPLET_POOL_SIZE

      slot.active = true
      slot.mesh.visible = true
      slot.mesh.position.set(
        (Math.random() - 0.5) * 0.25,
        0.95 + Math.random() * 0.45,
        (Math.random() - 0.5) * 0.25
      )

      const spread = (Math.random() - 0.5) * 1.4
      slot.vx = (dirX + -dirZ * spread) * (power * (0.65 + Math.random() * 0.7))
      slot.vz = (dirZ + dirX * spread) * (power * (0.65 + Math.random() * 0.7))
      slot.vy = 2.2 + Math.random() * (power * 0.85)
    }
  }

    const placePuddle = (x: number, z: number) => {
    const puddle = puddles[puddleCursor]
    puddleCursor = (puddleCursor + 1) % PUDDLE_POOL_SIZE

    puddle.visible = true
    puddle.position.set(x, 0.015, z)
    puddle.rotation.y = Math.random() * Math.PI * 2
    puddle.scale.setScalar(0.65 + Math.random() * 0.95)
  }

  let prevHp = entity.hp.value
  let headDetached = false
  const headVel = { x: 0, y: 0, z: 0 }
  const headRotVel = { x: 0, y: 0, z: 0 }

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp) {
        const isFatal = hp === 0
        spawnSplashBurst(isFatal ? 10 : 5, isFatal ? 4.4 : 3.1)
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value

      if (!alive && !headDetached && active) {
        headDetached = true
        headVel.x = entity.lastHitDir.x * 4.5 + (Math.random() - 0.5) * 2
        headVel.y = 5.2
        headVel.z = entity.lastHitDir.z * 4.5 + (Math.random() - 0.5) * 2
        headRotVel.x = (Math.random() - 0.5) * 12
        headRotVel.z = (Math.random() - 0.5) * 12
      }

      if (!alive) {
        muzzleFlash.visible = false
      }

      torso.visible = alive
      chestPlate.visible = alive
      coreMesh.visible = alive
      backpack.visible = alive
      leftLeg.visible = alive
      rightLeg.visible = alive
      leftShoulder.visible = alive
      rightShoulder.visible = alive
      leftArm.visible = alive
      rightArm.visible = alive
      gunBody.visible = alive
      barrelTip.visible = alive

      const hasActiveDrops = droplets.some((d) => d.active)
      const hasVisiblePuddles = puddles.some((p) => p.visible)
      root.visible =
        active && (alive || headGroup.position.y > -0.2 || hasActiveDrops || hasVisiblePuddles)
    }),
    () => {
      legGeo.dispose()
      torsoGeo.dispose()
      chestPlateGeo.dispose()
      coreGeo.dispose()
      packGeo.dispose()
      shoulderGeo.dispose()
      armGeo.dispose()
      gunBodyGeo.dispose()
      barrelGeo.dispose()
      flashGeo.dispose()
      helmetGeo.dispose()
      visorGeo.dispose()
      crestGeo.dispose()
      splashGeo.dispose()
      puddleGeo.dispose()
      armorMat.dispose()
      darkMat.dispose()
      visorMat.dispose()
      flashMat.dispose()
      splashMat.dispose()
      puddleMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      // 1. Симуляция дуги падения капель и образование лужиц на полу
      for (const drop of droplets) {
        if (!drop.active) continue
        drop.vy -= 15 * dt
        drop.mesh.position.x += drop.vx * dt
        drop.mesh.position.y += drop.vy * dt
        drop.mesh.position.z += drop.vz * dt

        if (0.02 >= drop.mesh.position.y) {
          placePuddle(drop.mesh.position.x, drop.mesh.position.z)
          drop.active = false
          drop.mesh.visible = false
        }
      }

      // 2. Анимация живого охранника: дульная вспышка и разворот к игроку
      if (entity.isAlive.value) {
        const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
        const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
        if (shotAgeMs >= 0 && 95 > shotAgeMs) {
          const k = 1 - shotAgeMs / 95
          muzzleFlash.visible = true
          muzzleFlash.scale.setScalar(0.55 + k * 0.85)
          flashMat.opacity = k
        } else {
          muzzleFlash.visible = false
        }

        const player = world.getEntity('player')
        if (player && player.isAlive.value) {
          const dx = player.pos.x - entity.pos.x
          const dz = player.pos.z - entity.pos.z
          const dist = Math.hypot(dx, dz)

          if (dist > 0.1 && 14 >= dist) {
            const targetYaw = Math.atan2(dx, dz)
            let diff = targetYaw - bodyGroup.rotation.y
            while (diff > Math.PI) diff -= Math.PI * 2
            while (-Math.PI > diff) diff += Math.PI * 2
            bodyGroup.rotation.y += diff * Math.min(1, dt * 8)
          }
        }

        const bob = Math.sin(elapsed * 6) * 0.03
        torso.position.y = 0.92 + bob
        chestPlate.position.y = 0.96 + bob
        headGroup.position.y = 1.48 + bob
        return
      }

      // 3. Физика отлетающей головы после гибели
      if (headDetached && headGroup.position.y > 0.18) {
        headVel.y -= 14 * dt
        headGroup.position.x += headVel.x * dt
        headGroup.position.y += headVel.y * dt
        headGroup.position.z += headVel.z * dt
        headGroup.rotation.x += headRotVel.x * dt
        headGroup.rotation.z += headRotVel.z * dt

        if (0.18 >= headGroup.position.y) {
          headGroup.position.y = 0.18
        }
      }
    },
  }
}
