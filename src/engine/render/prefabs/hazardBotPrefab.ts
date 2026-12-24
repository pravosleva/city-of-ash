import * as THREE from 'three'
import type { PrefabBuilder } from './types'

interface ShardState {
  mesh: THREE.Object3D
  vx: number
  vy: number
  vz: number
  rx: number
  rz: number
  grounded: boolean
}

interface SparkState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildHazardBotPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()

  const primaryColor = entity.color || 0xa855f7
  const dangerColor = 0xef4444
  const darkMetal = 0x1e293b

  const darkMat = new THREE.MeshLambertMaterial({ color: darkMetal })
  const bodyMat = new THREE.MeshLambertMaterial({ color: primaryColor })
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 })
  const emitterMat = new THREE.MeshLambertMaterial({
    color: dangerColor,
    emissive: dangerColor,
    emissiveIntensity: 0.85,
  })

  const disposables: Array<{ dispose: () => void }> = [darkMat, bodyMat, coreMat, emitterMat]

  // 1. Тяжёлое бронированное основание + 4 стабилизирующие опоры (остаются как остов после взрыва)
  const baseGeo = new THREE.CylinderGeometry(0.56, 0.72, 0.28, 8)
  const base = new THREE.Mesh(baseGeo, darkMat)
  base.position.y = 0.14
  root.add(base)
  disposables.push(baseGeo)

  const strutGeo = new THREE.BoxGeometry(0.18, 0.34, 0.28)
  disposables.push(strutGeo)
  for (let i = 0; 4 > i; i++) {
    const angle = (i * Math.PI) / 2
    const strut = new THREE.Mesh(strutGeo, bodyMat)
    strut.position.set(Math.cos(angle) * 0.56, 0.2, Math.sin(angle) * 0.56)
    strut.rotation.y = -angle
    root.add(strut)
  }

  // 2. Центральный плазменный стержень и 4 отлетающих защитных ребра
  const coreGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.05, 14)
  const core = new THREE.Mesh(coreGeo, coreMat)
  core.position.y = 0.8
  root.add(core)
  disposables.push(coreGeo)

  const ribGeo = new THREE.BoxGeometry(0.1, 1.02, 0.14)
  disposables.push(ribGeo)
  const ribs: THREE.Mesh[] = []
  for (let i = 0; 4 > i; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4
    const rib = new THREE.Mesh(ribGeo, darkMat)
    rib.position.set(Math.cos(angle) * 0.36, 0.8, Math.sin(angle) * 0.36)
    rib.rotation.y = -angle
    root.add(rib)
    ribs.push(rib)
  }

  // 3. Вращающиеся катушки-индукторы Теслы
  const coilGroup = new THREE.Group()
  coilGroup.position.y = 0.82
  root.add(coilGroup)

  const ringGeo = new THREE.TorusGeometry(0.46, 0.045, 8, 24)
  ringGeo.rotateX(Math.PI / 2)
  disposables.push(ringGeo)

  const lowerCoil = new THREE.Mesh(ringGeo, bodyMat)
  lowerCoil.position.y = -0.22
  const upperCoil = new THREE.Mesh(ringGeo, bodyMat)
  upperCoil.position.y = 0.22
  coilGroup.add(lowerCoil, upperCoil)

  // 4. Верхний парящий кристалл-излучатель
  const topGroup = new THREE.Group()
  topGroup.position.y = 1.56
  root.add(topGroup)

  const crystalGeo = new THREE.OctahedronGeometry(0.26, 0)
  const capGeo = new THREE.ConeGeometry(0.32, 0.22, 8)
  disposables.push(crystalGeo, capGeo)

  const crystal = new THREE.Mesh(crystalGeo, emitterMat)
  const cap = new THREE.Mesh(capGeo, darkMat)
  cap.position.y = -0.2
  topGroup.add(crystal, cap)

  // 5. Визуализация красной опасной зоны и ударной волны (auraRadius)
  const auraRadius = Number(entity.meta.auraRadius ?? 0)
  let auraGroup: THREE.Group | null = null
  let pulseRing: THREE.Mesh | null = null
  let pulseMat: THREE.MeshBasicMaterial | null = null

  if (auraRadius > 0) {
    auraGroup = new THREE.Group()
    root.add(auraGroup)

    const zoneGeo = new THREE.CircleGeometry(auraRadius, 40)
    zoneGeo.rotateX(-Math.PI / 2)
    const zoneMat = new THREE.MeshBasicMaterial({
      color: dangerColor,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })

    const borderGeo = new THREE.RingGeometry(auraRadius - 0.1, auraRadius, 40)
    borderGeo.rotateX(-Math.PI / 2)
    const borderMat = new THREE.MeshBasicMaterial({
      color: dangerColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })

    const innerGeo = new THREE.RingGeometry(auraRadius * 0.52 - 0.04, auraRadius * 0.52, 32)
    innerGeo.rotateX(-Math.PI / 2)
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })

    const pulseGeo = new THREE.RingGeometry(0.88, 1.0, 36)
    pulseGeo.rotateX(-Math.PI / 2)
    pulseMat = new THREE.MeshBasicMaterial({
      color: 0xfca5a5,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    })

    disposables.push(zoneGeo, zoneMat, borderGeo, borderMat, innerGeo, innerMat, pulseGeo, pulseMat)

    const zoneDisc = new THREE.Mesh(zoneGeo, zoneMat)
    zoneDisc.position.y = 0.015

    const borderRing = new THREE.Mesh(borderGeo, borderMat)
    borderRing.position.y = 0.022

    const innerRing = new THREE.Mesh(innerGeo, innerMat)
    innerRing.position.y = 0.02

    pulseRing = new THREE.Mesh(pulseGeo, pulseMat)
    pulseRing.position.y = 0.025

    auraGroup.add(zoneDisc, borderRing, innerRing, pulseRing)
  }

  // 6. Пул электрических искр и физика разлёта обломков при взрыве
  const SPARK_COUNT = 22
  const sparkGeo = new THREE.BoxGeometry(0.07, 0.07, 0.18)
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  disposables.push(sparkGeo, sparkMat)

  const sparks: SparkState[] = []
  for (let i = 0; SPARK_COUNT > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6 })
  }

  let shattered = false
  let deathElapsed = 0
  const shards: ShardState[] = []

  const triggerExplosionShatter = () => {
    if (shattered) return
    shattered = true
    deathElapsed = 0

    core.visible = false
    if (auraGroup) auraGroup.visible = false

    const hitX = entity.lastHitDir.x
    const hitZ = entity.lastHitDir.z

    // Переносим катушки в корень, чтобы они разлетелись независимо
    root.add(lowerCoil, upperCoil)
    lowerCoil.position.set(0, 0.6, 0)
    upperCoil.position.set(0, 1.05, 0)

    const debrisTargets: Array<{ obj: THREE.Object3D; upSpeed: number; outSpeed: number }> = [
      { obj: topGroup, upSpeed: 6.4, outSpeed: 4.5 },
      { obj: upperCoil, upSpeed: 5.2, outSpeed: 4.8 },
      { obj: lowerCoil, upSpeed: 3.8, outSpeed: 4.2 },
      ...ribs.map((r) => ({ obj: r, upSpeed: 4.6, outSpeed: 5.4 })),
    ]

    for (const item of debrisTargets) {
      const radialX = item.obj.position.x || (Math.random() - 0.5)
      const radialZ = item.obj.position.z || (Math.random() - 0.5)
      const len = Math.hypot(radialX, radialZ) || 1

      shards.push({
        mesh: item.obj,
        vx: (radialX / len) * item.outSpeed + hitX * 2.2 + (Math.random() - 0.5) * 1.6,
        vy: item.upSpeed + Math.random() * 1.4,
        vz: (radialZ / len) * item.outSpeed + hitZ * 2.2 + (Math.random() - 0.5) * 1.6,
        rx: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        grounded: false,
      })
    }

    // Вспышка электрических искр во все стороны
    for (let i = 0; SPARK_COUNT > i; i++) {
      const s = sparks[i]
      const theta = (i / SPARK_COUNT) * Math.PI * 2 + Math.random() * 0.4
      const speed = 3.5 + Math.random() * 5.5

      s.active = true
      s.life = 0
      s.maxLife = 0.45 + Math.random() * 0.35
      s.mesh.visible = true
      s.mesh.position.set(0, 0.95 + (Math.random() - 0.5) * 0.4, 0)
      s.vx = Math.cos(theta) * speed + hitX * 1.8
      s.vy = 2.8 + Math.random() * 4.8
      s.vz = Math.sin(theta) * speed + hitZ * 1.8
      s.mesh.rotation.y = -theta
    }
  }

  const disposeBindings = [
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value

      if (!alive && active && !shattered) {
        triggerExplosionShatter()
      }

      // После разрушения оставляем остов на 2.4 сек, пока разлетаются обломки и гаснут искры
      root.visible = active && (alive || (shattered && 2.4 > deathElapsed))
    }),
    () => {
      for (const item of disposables) {
        item.dispose()
      }
    },
  ]

  const auraInterval = Math.max(0.25, Number(entity.meta.auraInterval ?? 0.75))

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      if (entity.isAlive.value) {
        coilGroup.rotation.y += dt * 1.8
        topGroup.rotation.y -= dt * 3.1
        topGroup.position.y = 1.56 + Math.sin(elapsed * 5) * 0.06

        const coreScale = 0.94 + Math.sin(elapsed * 10) * 0.08
        core.scale.set(coreScale, 1, coreScale)

        if (pulseRing && pulseMat && auraRadius > 0) {
          const phase = (elapsed % auraInterval) / auraInterval
          const currentR = Math.max(0.35, phase * auraRadius)
          pulseRing.scale.setScalar(currentR)
          pulseMat.opacity = (1 - phase) * 0.75
        }
        return
      }

      if (!shattered) return

      deathElapsed += dt
      if (deathElapsed >= 2.4) {
        root.visible = false
        return
      }

      // Физика разлёта обломков с отскоком от пола
      for (const shard of shards) {
        if (shard.grounded) continue
        shard.vy -= 16 * dt
        shard.mesh.position.x += shard.vx * dt
        shard.mesh.position.y += shard.vy * dt
        shard.mesh.position.z += shard.vz * dt
        shard.mesh.rotation.x += shard.rx * dt
        shard.mesh.rotation.z += shard.rz * dt

        if (0.08 >= shard.mesh.position.y) {
          shard.mesh.position.y = 0.08
          if (Math.abs(shard.vy) > 1.8) {
            shard.vy = -shard.vy * 0.35
            shard.vx *= 0.65
            shard.vz *= 0.65
          } else {
            shard.grounded = true
          }
        }
      }

      // Физика электрических искр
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
        if (0.03 >= s.mesh.position.y) {
          s.mesh.position.y = 0.03
          s.vy = Math.abs(s.vy) * 0.45
        }
        const scale = Math.max(0.1, 1 - s.life / s.maxLife)
        s.mesh.scale.setScalar(scale)
      }
    },
  }
}