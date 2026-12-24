import * as THREE from 'three'
import { WorldService } from '../../engine/core/WorldService'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

// Пул «жидких» капель в воздухе + пул растекающихся лужиц на полу
interface SplashParticle {
  mesh: THREE.Mesh
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

interface FloorPuddle {
  mesh: THREE.Mesh
  mat: THREE.MeshBasicMaterial
  spreadProgress: number
  targetScale: number
}

export const buildHalfLifeEnemyPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const style = String(entity.meta.enemyStyle ?? 'houndeye')
  const disposables: Array<{ dispose: () => void }> = []

  // -- HL exp
  const splashGeo = new THREE.SphereGeometry(0.085, 8, 8)
  const splashMat = new THREE.MeshLambertMaterial({
    color: 0x84cc16,
    emissive: 0x365314,
    emissiveIntensity: 0.45,
  })
  const puddleGeo = new THREE.CircleGeometry(0.24, 14)
  puddleGeo.rotateX(-Math.PI / 2)
  disposables.push(splashGeo, splashMat, puddleGeo)

  const splashParticles: SplashParticle[] = []
  for (let i = 0; 14 > i; i++) {
    const m = new THREE.Mesh(splashGeo, splashMat)
    m.visible = false
    root.add(m)
    splashParticles.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.45 })
  }

  const floorPuddles: FloorPuddle[] = []
  let puddleCursor = 0
  for (let i = 0; 18 > i; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x84cc16 : 0xa3e635,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
    const m = new THREE.Mesh(puddleGeo, mat)
    m.visible = false
    floorPuddles.push({ mesh: m, mat, spreadProgress: 0, targetScale: 1 })
  }

  const spawnFloorPuddle = (worldX: number, worldZ: number, scaleMult = 1) => {
    const host = root.parent ?? root
    const p = floorPuddles[puddleCursor % floorPuddles.length]
    puddleCursor += 1

    if (p.mesh.parent !== host) {
      host.add(p.mesh)
    }

    const isWorldHost = host !== root
    p.mesh.position.set(
      isWorldHost ? worldX : worldX - root.position.x,
      0.018 + (puddleCursor % 5) * 0.001,
      isWorldHost ? worldZ : worldZ - root.position.z
    )
    p.mesh.rotation.y = Math.random() * Math.PI * 2
    p.targetScale = (0.65 + Math.random() * 0.75) * scaleMult
    p.mesh.scale.setScalar(p.targetScale * 0.35)
    p.spreadProgress = 0
    p.mat.opacity = 0.78
    p.mesh.visible = true
  }

  const emitSplash = (count: number, speedScale = 1) => {
    // Сразу оставляем центральную лужицу под существом при попадании
    spawnFloorPuddle(
      root.position.x + (Math.random() - 0.5) * 0.4,
      root.position.z + (Math.random() - 0.5) * 0.4,
      speedScale
    )

    let spawned = 0
    for (const p of splashParticles) {
      if (p.life > 0) continue
      const angle = Math.random() * Math.PI * 2
      const speed = (1.3 + Math.random() * 2.2) * speedScale
      p.mesh.position.set(
        (Math.random() - 0.5) * 0.32,
        0.52 + Math.random() * 0.3,
        (Math.random() - 0.5) * 0.32
      )
      p.vx = Math.cos(angle) * speed
      p.vy = (1.8 + Math.random() * 2.1) * speedScale
      p.vz = Math.sin(angle) * speed
      p.maxLife = 0.42 + Math.random() * 0.2
      p.life = p.maxLife
      p.mesh.scale.set(0.9, 1.35, 0.9)
      p.mesh.visible = true
      spawned += 1
      if (spawned >= count) break
    }
  }
  // --

  let prevHp = entity.hp.value

  // Ссылки для анимации лап и звуковой ударной волны Хаундая
  const legPivots: THREE.Group[] = []
  let shockRingMesh: THREE.Mesh | null = null
  let shockRingMat: THREE.MeshBasicMaterial | null = null
  let eyeCoreMat: THREE.MeshBasicMaterial | null = null

  if (style === 'houndeye') {
    // 1. Материалы в палитре Houndeye из Half-Life (охристо-жёлтый хитин, синие полосы, фасеточный глаз)
    const hideMat = new THREE.MeshLambertMaterial({ color: 0xeab308 })
    const bellyMat = new THREE.MeshLambertMaterial({ color: 0xfef08a })
    const stripeMat = new THREE.MeshLambertMaterial({ color: 0x1e3a8a })
    const clawMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
    const eyeSocketMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
    eyeCoreMat = new THREE.MeshBasicMaterial({ color: 0x10b981 })
    shockRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    })

    disposables.push(hideMat, bellyMat, stripeMat, clawMat, eyeSocketMat, eyeCoreMat, shockRingMat)

    // 2. Грушевидное мускулистое тело с горбом и сужающейся задней частью
    const thoraxGeo = new THREE.SphereGeometry(0.46, 16, 14)
    thoraxGeo.scale(0.95, 0.92, 1.25)
    const abdomenGeo = new THREE.SphereGeometry(0.32, 14, 12)
    abdomenGeo.scale(0.85, 0.85, 1.35)
    const bellyGeo = new THREE.SphereGeometry(0.38, 12, 10)
    bellyGeo.scale(0.82, 0.55, 1.15)
    const stripeGeo = new THREE.BoxGeometry(0.68, 0.14, 0.11)
    const spineGeo = new THREE.ConeGeometry(0.06, 0.22, 6)

    disposables.push(thoraxGeo, abdomenGeo, bellyGeo, stripeGeo, spineGeo)

    const thorax = new THREE.Mesh(thoraxGeo, hideMat)
    thorax.position.set(0, 0.68, 0.08)

    const abdomen = new THREE.Mesh(abdomenGeo, hideMat)
    abdomen.position.set(0, 0.62, -0.45)

    const belly = new THREE.Mesh(bellyGeo, bellyMat)
    belly.position.set(0, 0.5, 0.04)

    bodyGroup.add(thorax, abdomen, belly)

    // Поперечные синие полосы и гребень шипов вдоль спины
    for (let i = 0; 4 > i; i++) {
      const zOff = 0.24 - i * 0.24
      const scaleW = 1 - i * 0.14
      const stripe = new THREE.Mesh(stripeGeo, stripeMat)
      stripe.scale.set(scaleW, 1, 1)
      stripe.position.set(0, 0.96 - i * 0.04, zOff)
      bodyGroup.add(stripe)

      const spine = new THREE.Mesh(spineGeo, stripeMat)
      spine.position.set(0, 1.12 - i * 0.04, zOff)
      spine.rotation.x = -0.25
      bodyGroup.add(spine)
    }

    // 3. Огромный фасеточный глаз на передней части морды + 2 боковых глазка
    const eyeSocketGeo = new THREE.SphereGeometry(0.28, 16, 14)
    eyeSocketGeo.scale(1.05, 1.0, 0.65)
    const eyeLensGeo = new THREE.SphereGeometry(0.23, 16, 14)
    eyeLensGeo.scale(1.02, 0.98, 0.55)
    const facetGeo = new THREE.SphereGeometry(0.048, 8, 8)
    const sideEyeGeo = new THREE.SphereGeometry(0.06, 8, 8)

    disposables.push(eyeSocketGeo, eyeLensGeo, facetGeo, sideEyeGeo)

    const eyeSocket = new THREE.Mesh(eyeSocketGeo, eyeSocketMat)
    eyeSocket.position.set(0, 0.72, 0.54)

    const eyeLens = new THREE.Mesh(eyeLensGeo, eyeCoreMat)
    eyeLens.position.set(0, 0.72, 0.58)

    bodyGroup.add(eyeSocket, eyeLens)

    // Фасетки поверх основного глаза
    const facetOffsets = [
      [0, 0, 0.12],
      [-0.09, 0.06, 0.1],
      [0.09, 0.06, 0.1],
      [-0.09, -0.06, 0.1],
      [0.09, -0.06, 0.1],
      [0, 0.1, 0.09],
      [0, -0.1, 0.09],
    ]
    for (const [fx, fy, fz] of facetOffsets) {
      const facet = new THREE.Mesh(facetGeo, eyeSocketMat)
      facet.position.set(fx, 0.72 + fy, 0.58 + fz)
      bodyGroup.add(facet)
    }

    for (const side of [-1, 1]) {
      const sideEye = new THREE.Mesh(sideEyeGeo, eyeCoreMat)
      sideEye.position.set(side * 0.36, 0.78, 0.36)
      bodyGroup.add(sideEye)
    }

    // 4. Три характерные конечности (две спереди по бокам и одна опорная сзади)
    const thighGeo = new THREE.BoxGeometry(0.15, 0.34, 0.16)
    const shinGeo = new THREE.BoxGeometry(0.11, 0.36, 0.12)
    const pawGeo = new THREE.BoxGeometry(0.18, 0.07, 0.24)
    const clawGeo = new THREE.ConeGeometry(0.025, 0.11, 5)
    clawGeo.rotateX(Math.PI / 2)

    disposables.push(thighGeo, shinGeo, pawGeo, clawGeo)

    const legConfigs = [
      { x: -0.36, y: 0.56, z: 0.28, rotY: 0.18 },  // Передняя левая
      { x: 0.36, y: 0.56, z: 0.28, rotY: -0.18 },  // Передняя правая
      { x: 0, y: 0.54, z: -0.48, rotY: 0 },        // Задняя центральная
    ]

    for (const cfg of legConfigs) {
      const pivot = new THREE.Group()
      pivot.position.set(cfg.x, cfg.y, cfg.z)
      pivot.rotation.y = cfg.rotY

      const thigh = new THREE.Mesh(thighGeo, hideMat)
      thigh.position.set(0, -0.14, -0.04)
      thigh.rotation.x = 0.28

      const shin = new THREE.Mesh(shinGeo, bellyMat)
      shin.position.set(0, -0.38, -0.02)
      shin.rotation.x = -0.22

      const paw = new THREE.Mesh(pawGeo, hideMat)
      paw.position.set(0, -0.52, 0.05)

      pivot.add(thigh, shin, paw)

      for (const cOff of [-0.055, 0, 0.055]) {
        const claw = new THREE.Mesh(clawGeo, clawMat)
        claw.position.set(cOff, -0.53, 0.2)
        pivot.add(claw)
      }

      bodyGroup.add(pivot)
      legPivots.push(pivot)
    }

    // 5. Кольцо звуковой ударной волны (Sonic Shockwave Ring) у пола
    const ringGeo = new THREE.RingGeometry(0.45, 1.35, 28)
    ringGeo.rotateX(-Math.PI / 2)
    disposables.push(ringGeo)

    shockRingMesh = new THREE.Mesh(ringGeo, shockRingMat)
    shockRingMesh.position.y = 0.06
    root.add(shockRingMesh)
  }

  const phaseOffset = (entity.pos.x + entity.pos.z) * 0.65

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp) {
        emitSplash(0 >= hp ? 14 : 5, 0 >= hp ? 1.4 : 1.0)
      }
      prevHp = hp
      if (entity.isAlive.value && entity.isActive.value) {
        root.visible = true
      } else {
        bodyGroup.visible = false
        if (shockRingMesh) shockRingMesh.visible = false
      }
    }),
    () => {
      for (const p of floorPuddles) {
        p.mesh.parent?.remove(p.mesh)
        p.mat.dispose()
      }
      for (const item of disposables) item.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      // 1. Физика жидких капель: при ударе об пол капля оставляет лужицу
      let anySplashAlive = false
      for (const p of splashParticles) {
        if (0 >= p.life) continue
        p.life -= dt
        if (0 >= p.life) {
          p.mesh.visible = false
          continue
        }
        p.vy -= 12.5 * dt
        p.mesh.position.x += p.vx * dt
        p.mesh.position.z += p.vz * dt
        const nextY = p.mesh.position.y + p.vy * dt

        if (0.04 >= nextY) {
          spawnFloorPuddle(
            root.position.x + p.mesh.position.x,
            root.position.z + p.mesh.position.z,
            0.75
          )
          p.life = 0
          p.mesh.visible = false
          continue
        }

        anySplashAlive = true
        p.mesh.position.y = nextY
        const ratio = p.life / p.maxLife
        // Вытягиваем каплю по вертикали, чтобы она выглядела как жидкость, а не круглая искра
        p.mesh.scale.set(ratio * 0.85, ratio * 1.45, ratio * 0.85)
      }

      // 2. Плавное растекание лужиц на полу (остаются до конца миссии)
      for (const pud of floorPuddles) {
        if (!pud.mesh.visible) continue
        if (1 > pud.spreadProgress) {
          pud.spreadProgress = Math.min(1, pud.spreadProgress + dt * 6.5)
          pud.mesh.scale.setScalar(pud.targetScale * (0.35 + pud.spreadProgress * 0.65))
        }
      }

      if (!entity.isAlive.value || !entity.isActive.value) {
        root.visible = anySplashAlive
        return
      }

      // 3. Поворот лицом к игроку
      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)

        if (dist > 0.1) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - root.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          root.rotation.y += diff * Math.min(1, dt * 10)
        }
      }

      // 4. Анимация приседания при зарядке звуковой волны ИЛИ бег на трёх лапах
      const charge = Number(entity.meta.sonicCharge ?? 0)
      const blastAgeMs = performance.now() - Number(entity.meta.sonicBlastAt ?? 0)
      const isBlasting = blastAgeMs >= 0 && 380 > blastAgeMs

      if (charge > 0) {
        bodyGroup.position.y = -0.14 * charge + Math.sin(elapsed * 45) * 0.015
        bodyGroup.rotation.z = Math.sin(elapsed * 50) * 0.03
        for (const pivot of legPivots) {
          pivot.rotation.x = -0.22 * charge
        }
      } else {
        const stride = elapsed * 13 + phaseOffset
        bodyGroup.position.y = Math.abs(Math.sin(stride)) * 0.075
        bodyGroup.rotation.z = Math.sin(stride * 0.5) * 0.05

        if (legPivots.length >= 3) {
          legPivots[0].rotation.x = Math.sin(stride) * 0.55
          legPivots[1].rotation.x = Math.sin(stride + Math.PI) * 0.55
          legPivots[2].rotation.x = Math.sin(stride + Math.PI * 0.5) * 0.6
        }
      }

      // 4. Визуализация кольца ударной волны и свечения фасеточного глаза
      if (shockRingMesh && shockRingMat && eyeCoreMat) {
        if (isBlasting) {
          const t = blastAgeMs / 380
          shockRingMesh.scale.setScalar(0.8 + t * 2.1)
          shockRingMat.opacity = (1 - t) * 0.9
          eyeCoreMat.color.setHex(0xe0f2fe)
        } else if (charge > 0) {
          shockRingMesh.scale.setScalar(1.35 - charge * 0.65)
          shockRingMat.opacity = 0.25 + charge * 0.6
          eyeCoreMat.color.setHex(0x38bdf8)
        } else {
          shockRingMat.opacity = 0
          eyeCoreMat.color.setHex(0x10b981)
        }
      }
    },
  }
}
