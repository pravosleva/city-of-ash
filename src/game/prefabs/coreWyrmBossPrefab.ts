import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface WyrmSegment {
  group: THREE.Group
  gillL: THREE.Mesh
  gillR: THREE.Mesh
  fin: THREE.Mesh
  baseZ: number
  scale: number
  index: number
}

interface PlasmaSparkState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildCoreWyrmBossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const scaleFactor = Math.max(0.85, (entity.size.y || 2.35) / 2.35)
  rig.scale.setScalar(scaleFactor)

  const armorMat = new THREE.MeshLambertMaterial({
    color: 0x161b26,
    emissive: 0x9a3412,
    emissiveIntensity: 0.16,
  })
  const fleshMat = new THREE.MeshLambertMaterial({
    color: 0x3b1710,
    emissive: 0xea580c,
    emissiveIntensity: 0.35,
  })
  const plasmaMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })
  const coreGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const fangMat = new THREE.MeshLambertMaterial({ color: 0xfde68a })

  const disposables: Array<{ dispose: () => void }> = [
    armorMat,
    fleshMat,
    plasmaMat,
    coreGlowMat,
    fangMat,
  ]

  // 1. Голова чудовища с 3 раскрывающимися челюстями-лепестками, рядами клыков и раскалённой глоткой (+Z)
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 0.92, 0.95)
  rig.add(headGroup)

  const skullGeo = new THREE.SphereGeometry(0.76, 16, 14)
  skullGeo.scale(1.1, 0.92, 1.25)
  const skull = new THREE.Mesh(skullGeo, armorMat)

  const mawCoreGeo = new THREE.SphereGeometry(0.46, 12, 12)
  const mawCore = new THREE.Mesh(mawCoreGeo, coreGlowMat)
  mawCore.position.set(0, -0.02, 0.68)

  const throatRingGeo = new THREE.TorusGeometry(0.52, 0.09, 8, 18)
  const throatRing = new THREE.Mesh(throatRingGeo, plasmaMat)
  throatRing.position.set(0, -0.02, 0.62)

  // 6 фасеточных хищных глаз по бокам черепа
  const eyeGeo = new THREE.SphereGeometry(0.085, 8, 8)
  for (const [ex, ey, ez] of [
    [-0.58, 0.28, 0.42],
    [0.58, 0.28, 0.42],
    [-0.68, 0.12, 0.18],
    [0.68, 0.12, 0.18],
    [-0.44, 0.44, 0.56],
    [0.44, 0.44, 0.56],
  ] as const) {
    const eye = new THREE.Mesh(eyeGeo, coreGlowMat)
    eye.position.set(ex, ey, ez)
    headGroup.add(eye)
  }

  // Три раскрывающиеся челюсти (верхняя, левая нижняя, правая нижняя) с клыками
  const jawPlateGeo = new THREE.ConeGeometry(0.42, 1.05, 6)
  jawPlateGeo.rotateX(Math.PI * 0.5)
  jawPlateGeo.translate(0, 0, 0.48)

  const fangGeo = new THREE.ConeGeometry(0.06, 0.34, 5)
  fangGeo.rotateX(Math.PI * 0.5)

  const jaws: Array<{ pivot: THREE.Group; basePitch: number; baseYaw: number }> = []
  const jawConfigs: Array<{ x: number; y: number; pitch: number; yaw: number; roll: number }> = [
    { x: 0, y: 0.38, pitch: -0.22, yaw: 0, roll: 0 },
    { x: -0.36, y: -0.24, pitch: 0.18, yaw: -0.24, roll: 2.1 },
    { x: 0.36, y: -0.24, pitch: 0.18, yaw: 0.24, roll: -2.1 },
  ]

  for (const cfg of jawConfigs) {
    const pivot = new THREE.Group()
    pivot.position.set(cfg.x, cfg.y, 0.52)
    pivot.rotation.set(cfg.pitch, cfg.yaw, cfg.roll)

    const plate = new THREE.Mesh(jawPlateGeo, armorMat)
    const f1 = new THREE.Mesh(fangGeo, fangMat)
    f1.position.set(-0.14, -0.14, 0.72)
    const f2 = new THREE.Mesh(fangGeo, fangMat)
    f2.position.set(0.14, -0.14, 0.72)
    const fTip = new THREE.Mesh(fangGeo, plasmaMat)
    fTip.position.set(0, -0.06, 0.96)

    pivot.add(plate, f1, f2, fTip)
    headGroup.add(pivot)
    jaws.push({ pivot, basePitch: cfg.pitch, baseYaw: cfg.yaw })
  }

  headGroup.add(skull, mawCore, throatRing)
  disposables.push(skullGeo, mawCoreGeo, throatRingGeo, eyeGeo, jawPlateGeo, fangGeo)

  // 2. Одиннадцать сочленённых бронированных сегментов змеевидного тела + хвостовое жало (-Z)
  const segShellGeo = new THREE.SphereGeometry(0.72, 14, 12)
  segShellGeo.scale(1.12, 0.88, 0.85)
  const gillGeo = new THREE.BoxGeometry(0.18, 0.36, 0.32)
  const finGeo = new THREE.ConeGeometry(0.14, 0.65, 5)
  disposables.push(segShellGeo, gillGeo, finGeo)

  const segments: WyrmSegment[] = []
  const SEG_COUNT = 11
  let cursorZ = 0.22

  for (let i = 0; SEG_COUNT > i; i++) {
    const t = i / (SEG_COUNT - 1) // 0 (шея) -> 1 (кончик хвоста)
    const segScale = 1.04 * (1 - t * 0.68)
    const segGroup = new THREE.Group()
    segGroup.position.set(0, 0.72 * segScale + 0.14, cursorZ)
    segGroup.scale.setScalar(segScale)

    const shell = new THREE.Mesh(segShellGeo, i % 2 === 0 ? armorMat : fleshMat)

    const gillL = new THREE.Mesh(gillGeo, plasmaMat)
    gillL.position.set(-0.78, 0.02, 0)
    const gillR = new THREE.Mesh(gillGeo, plasmaMat)
    gillR.position.set(0.78, 0.02, 0)

    const fin = new THREE.Mesh(finGeo, i % 2 === 0 ? plasmaMat : coreGlowMat)
    fin.position.set(0, 0.72, -0.08)
    fin.rotation.x = -0.35

    segGroup.add(shell, gillL, gillR, fin)
    rig.add(segGroup)

    segments.push({
      group: segGroup,
      gillL,
      gillR,
      fin,
      baseZ: cursorZ,
      scale: segScale,
      index: i,
    })

    cursorZ -= 0.74 * segScale
  }

  // Хвостовое плазменное жало на самом конце позвоночника
  const stingerGeo = new THREE.ConeGeometry(0.18, 1.15, 6)
  stingerGeo.rotateX(-Math.PI * 0.5)
  const stinger = new THREE.Mesh(stingerGeo, coreGlowMat)
  stinger.position.set(0, 0.34, cursorZ - 0.35)
  rig.add(stinger)
  disposables.push(stingerGeo)

  // 3. Пул плазменных искр при попадании и гибели
  const SPARK_POOL_SIZE = 28
  const sparkGeo = new THREE.SphereGeometry(0.085, 6, 6)
  disposables.push(sparkGeo)

  const sparks: PlasmaSparkState[] = []
  for (let i = 0; SPARK_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, i % 2 === 0 ? coreGlowMat : plasmaMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6 })
  }

  let sparkCursor = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false
  const DEATH_ANIM_SEC = 1.65
  let deathTimer = 0
  let deathPulseTimer = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let slitherPhase = 0

  const spawnPlasmaBurst = (count: number, power: number, spreadWidth = 2.4) => {
    const dirX = entity.lastHitDir.x
    const dirZ = entity.lastHitDir.z
    const host = root.parent ?? root
    const isWorldHost = host !== root

    for (let i = 0; count > i; i++) {
      const slot = sparks[sparkCursor]
      sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE
      if (slot.mesh.parent !== host) host.add(slot.mesh)

      slot.active = true
      slot.life = 0
      slot.maxLife = 0.42 + Math.random() * 0.35
      slot.mesh.visible = true
      slot.mesh.position.set(
        (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 1.1,
        (isWorldHost ? entity.pos.y : 0) + 0.8 + Math.random() * 0.7,
        (isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 1.4
      )
      const spread = (Math.random() - 0.5) * spreadWidth
      slot.vx = (dirX + -dirZ * spread) * (power * (0.7 + Math.random() * 0.85))
      slot.vz = (dirZ + dirX * spread) * (power * (0.7 + Math.random() * 0.85))
      slot.vy = 2.4 + Math.random() * (power * 0.95)
    }
  }

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        hitFlashTimer = 0.095
        spawnPlasmaBurst(0 >= hp ? 28 : 9, 0 >= hp ? 6.8 : 4.0)
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value

      if (alive && hasDied) {
        hasDied = false
        deathTimer = 0
        rig.position.y = 0
        for (const s of sparks) {
          s.active = false
          s.mesh.visible = false
        }
      }
      if (!alive && !hasDied && active) {
        hasDied = true
        deathTimer = DEATH_ANIM_SEC
        deathPulseTimer = 0.22
      }

      rig.visible = alive || deathTimer > 0
      root.visible = active && (alive || deathTimer > 0 || sparks.some((s) => s.active))
    }),
    () => {
      for (const s of sparks) s.mesh.parent?.remove(s.mesh)
      for (const item of disposables) item.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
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

        const isWorldSpark = s.mesh.parent !== root
        const wx = isWorldSpark ? s.mesh.position.x : entity.pos.x + s.mesh.position.x
        const wz = isWorldSpark ? s.mesh.position.z : entity.pos.z + s.mesh.position.z
        const gy = world.getElevationAt(wx, wz)
        const fy = isWorldSpark ? gy + 0.04 : gy - entity.pos.y + 0.04
        if (fy >= s.mesh.position.y) {
          s.mesh.position.y = fy
          s.vy = Math.abs(s.vy) * 0.35
          s.vx *= 0.65
          s.vz *= 0.65
        }
        s.mesh.scale.setScalar(Math.max(0.2, 1 - s.life / s.maxLife))
      }

      // Предсмертная агония червя-левиафана (конвульсивные изгибы сегментов без сжатия в точку)
      if (!entity.isAlive.value) {
        if (deathTimer > 0) {
          deathTimer = Math.max(0, deathTimer - dt)
          const progress = 1 - deathTimer / DEATH_ANIM_SEC
          deathPulseTimer -= dt
          if (0 >= deathPulseTimer) {
            deathPulseTimer = 0.24
            spawnPlasmaBurst(14, 5.8, 2.8)
          }

          rig.position.y = -progress * 0.38
          armorMat.emissiveIntensity = 0.55 + Math.sin(elapsed * 32) * 0.4
headGroup.position.x = Math.sin(elapsed * 36) * 0.22 * (1 - progress)
for (const seg of segments) {
const spasm = elapsed * 20 - seg.index * 0.7
seg.group.position.x = Math.sin(spasm) * (0.34 + seg.index * 0.03)
seg.group.rotation.z = Math.cos(spasm) * 0.32
}
if (0 >= deathTimer) {
spawnPlasmaBurst(28, 7.2, 3.2)
rig.visible = false
}
}
return
}
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
armorMat.emissiveIntensity = 0.16 + (hitFlashTimer / 0.095) * 0.85
} else {
armorMat.emissiveIntensity = 0.16
}
// Раскрытие трёхлепестковой пасти при выстреле
const lastShotAt = Number(entity.meta.lastShotAt ?? 0)
const shotAgeMs = lastShotAt > 0 ? performance.now() - lastShotAt : Infinity
const isFiring = shotAgeMs >= 0 && 280 > shotAgeMs
const jawOpen = isFiring ? 0.42 : 0.06 + Math.sin(elapsed * 4.5) * 0.06
jaws[0].pivot.rotation.x = jaws[0].basePitch - jawOpen
jaws[1].pivot.rotation.x = jaws[1].basePitch + jawOpen * 0.8
jaws[1].pivot.rotation.y = jaws[1].baseYaw - jawOpen * 0.65
jaws[2].pivot.rotation.x = jaws[2].basePitch + jawOpen * 0.8
jaws[2].pivot.rotation.y = jaws[2].baseYaw + jawOpen * 0.65
mawCore.scale.setScalar(isFiring ? 1.45 : 1.0 + Math.sin(elapsed * 6) * 0.1)
const player = world.getEntity('player')
if (player && player.isAlive.value) {
const dx = player.pos.x - entity.pos.x
const dz = player.pos.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - rig.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
rig.rotation.y += diff * Math.min(1, dt * 5.2)
}
}
// Синусоидальное скольжение 11 сегментов тела и хвостового жала
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving = moved > 0.004 || entity.state.value === 'chase'
slitherPhase += dt * (isMoving ? 10.5 : 3.2)
const amp = isMoving ? 0.36 : 0.12
headGroup.position.x = Math.sin(slitherPhase + 0.5) * (amp * 0.45)
headGroup.position.y = 0.92 + Math.cos(slitherPhase * 1.4) * 0.05
for (const seg of segments) {
const phase = slitherPhase - seg.index * 0.58
const waveX = Math.sin(phase) * amp * (0.65 + seg.index * 0.06)
seg.group.position.x = waveX
seg.group.rotation.y = Math.cos(phase) * 0.26
seg.group.position.y = 0.72 * seg.scale + 0.14 + Math.abs(Math.sin(phase)) * 0.04
}
const tailPhase = slitherPhase - SEG_COUNT * 0.58
stinger.position.x = Math.sin(tailPhase) * amp * 1.35
stinger.rotation.y = Math.cos(tailPhase) * 0.38
},
}
}