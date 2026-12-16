import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

interface SparkState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildJuggernautPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const armorColor = entity.color || 0xdc2626
  const darkMetal = 0x0f172a
  const steelTrim = 0x475569
  const coreGlow = 0xf59e0b

  const armorMat = new THREE.MeshLambertMaterial({ color: armorColor })
  const darkMat = new THREE.MeshLambertMaterial({ color: darkMetal })
  const steelMat = new THREE.MeshLambertMaterial({ color: steelTrim })
  const glowMat = new THREE.MeshBasicMaterial({ color: coreGlow })

  const disposables: Array<{ dispose: () => void }> = [armorMat, darkMat, steelMat, glowMat]

  // 1. Тяжёлые гидравлические опоры-ноги
  const legGeo = new THREE.BoxGeometry(0.42, 0.85, 0.48)
  const footGeo = new THREE.BoxGeometry(0.52, 0.22, 0.68)
  disposables.push(legGeo, footGeo)

  for (const xSide of [-0.46, 0.46]) {
    const leg = new THREE.Mesh(legGeo, darkMat)
    leg.position.set(xSide, 0.45, 0)
    const foot = new THREE.Mesh(footGeo, steelMat)
    foot.position.set(xSide, 0.11, 0.08)
    bodyGroup.add(leg, foot)
  }

  // 2. Массивный бронированный корпус и реакторное ядро на груди
  const hullGeo = new THREE.BoxGeometry(1.36, 1.15, 0.96)
  const frontShieldGeo = new THREE.BoxGeometry(1.16, 0.86, 0.22)
  const reactorGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.28, 16)
  reactorGeo.rotateX(Math.PI / 2)
  const backPackGeo = new THREE.BoxGeometry(1.05, 0.95, 0.45)
  disposables.push(hullGeo, frontShieldGeo, reactorGeo, backPackGeo)

  const hull = new THREE.Mesh(hullGeo, armorMat)
  hull.position.set(0, 1.38, 0)

  const frontShield = new THREE.Mesh(frontShieldGeo, darkMat)
  frontShield.position.set(0, 1.42, 0.46)

  const reactorCore = new THREE.Mesh(reactorGeo, glowMat)
  reactorCore.position.set(0, 1.44, 0.48)

  const backPack = new THREE.Mesh(backPackGeo, steelMat)
  backPack.position.set(0, 1.46, -0.62)

  bodyGroup.add(hull, frontShield, reactorCore, backPack)

  // 3. Огромные наплечники и спаренные плазменные автопушки
  const pauldronGeo = new THREE.BoxGeometry(0.54, 0.56, 0.78)
  const cannonHousingGeo = new THREE.BoxGeometry(0.32, 0.34, 1.15)
  const barrelGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.55, 10)
  barrelGeo.rotateX(Math.PI / 2)
  disposables.push(pauldronGeo, cannonHousingGeo, barrelGeo)

  const flashGeo = new THREE.SphereGeometry(0.28, 8, 8)
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  })
  disposables.push(flashGeo, flashMat)

  const muzzleFlashes: THREE.Mesh[] = []

  for (const xSide of [-0.92, 0.92]) {
    const pauldron = new THREE.Mesh(pauldronGeo, armorMat)
    pauldron.position.set(xSide, 1.76, 0)

    const cannon = new THREE.Mesh(cannonHousingGeo, darkMat)
    cannon.position.set(xSide, 1.24, 0.38)

    const barrelTop = new THREE.Mesh(barrelGeo, steelMat)
    barrelTop.position.set(xSide, 1.32, 1.05)

    const barrelBot = new THREE.Mesh(barrelGeo, steelMat)
    barrelBot.position.set(xSide, 1.16, 1.05)

    const flash = new THREE.Mesh(flashGeo, flashMat)
    flash.position.set(xSide, 1.24, 1.42)
    flash.visible = false
    muzzleFlashes.push(flash)

    bodyGroup.add(pauldron, cannon, barrelTop, barrelBot, flash)
  }

  // 4. Бронированный шлем-визор босса
  const headGeo = new THREE.BoxGeometry(0.64, 0.44, 0.62)
  const visorGeo = new THREE.BoxGeometry(0.56, 0.14, 0.08)
  disposables.push(headGeo, visorGeo)

  const head = new THREE.Mesh(headGeo, darkMat)
  head.position.set(0, 2.14, 0.06)

  const visor = new THREE.Mesh(visorGeo, glowMat)
  visor.position.set(0, 2.16, 0.36)
  bodyGroup.add(head, visor)

  // 5. Напольный индикатор опасной ауры ближнего боя (auraRadius)
  const auraRadius = Number(entity.meta.auraRadius ?? 0)
  let auraRing: THREE.Mesh | null = null
  if (auraRadius > 0) {
    const auraGeo = new THREE.RingGeometry(auraRadius - 0.12, auraRadius, 44)
    auraGeo.rotateX(-Math.PI / 2)
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
    disposables.push(auraGeo, auraMat)

    auraRing = new THREE.Mesh(auraGeo, auraMat)
    auraRing.position.y = 0.02
    root.add(auraRing)
  }

  // 6. Пул искр при попаданиях и финальном взрыве босса
  const SPARK_POOL = 28
  const sparkGeo = new THREE.BoxGeometry(0.09, 0.09, 0.24)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  disposables.push(sparkGeo, sparkMat)

  const sparks: SparkState[] = []
  for (let i = 0; i < SPARK_POOL; i++) {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.7 })
  }

  let sparkCursor = 0
  const burstSparks = (count: number, speedMult: number) => {
    for (let i = 0; count > i; i++) {
      const s = sparks[sparkCursor]
      sparkCursor = (sparkCursor + 1) % SPARK_POOL

      const theta = Math.random() * Math.PI * 2
      const speed = (2.5 + Math.random() * 4.5) * speedMult

      s.active = true
      s.life = 0
      s.maxLife = 0.45 + Math.random() * 0.35
      s.mesh.visible = true
      s.mesh.position.set(
        (Math.random() - 0.5) * 0.9,
        1.0 + Math.random() * 0.8,
        (Math.random() - 0.5) * 0.9
      )
      s.vx = Math.cos(theta) * speed + entity.lastHitDir.x * 2
      s.vy = 2.5 + Math.random() * 4.0 * speedMult
      s.vz = Math.sin(theta) * speed + entity.lastHitDir.z * 2
      s.mesh.rotation.y = -theta
    }
  }

  let prevHp = entity.hp.value
  let deathElapsed = 0

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        const isFatal = 0 >= hp
        burstSparks(isFatal ? 26 : 6, isFatal ? 1.6 : 1.0)
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value
      if (!alive) {
        for (const f of muzzleFlashes) f.visible = false
        if (auraRing) auraRing.visible = false
      }
      bodyGroup.visible = alive
      root.visible = active && (alive || 1.6 > deathElapsed)
    }),
    () => {
      for (const item of disposables) {
        item.dispose()
      }
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      // Симуляция искр
      for (const s of sparks) {
        if (!s.active) continue
        s.life += dt
        if (s.life >= s.maxLife) {
          s.active = false
          s.mesh.visible = false
          continue
        }
        s.vy -= 14 * dt
        s.mesh.position.x += s.vx * dt
        s.mesh.position.y += s.vy * dt
        s.mesh.position.z += s.vz * dt
        s.mesh.scale.setScalar(Math.max(0.1, 1 - s.life / s.maxLife))
      }

      if (!entity.isAlive.value) {
        deathElapsed += dt
        if (deathElapsed >= 1.6) root.visible = false
        return
      }

      // Плавный разворот босса к игроку
      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)
        if (dist > 0.1 && 18 >= dist) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bodyGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          bodyGroup.rotation.y += diff * Math.min(1, dt * 5.5)
        }
      }

      // Тяжёлое покачивание корпуса и пульсация реактора в груди
      bodyGroup.position.y = Math.sin(elapsed * 4) * 0.035
      const pulse = 0.92 + Math.sin(elapsed * 9) * 0.1
      reactorCore.scale.set(pulse, 1, pulse)

      if (auraRing) {
        auraRing.rotation.z += dt * 0.9
      }

      // Дульные вспышки обеих автопушек
      const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
      const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
      const showFlash = shotAgeMs >= 0 && 110 > shotAgeMs
      for (const f of muzzleFlashes) {
        f.visible = showFlash
        if (showFlash) {
          const k = 1 - shotAgeMs / 110
          f.scale.setScalar(0.7 + k * 0.9)
        }
      }
    },
  }
}