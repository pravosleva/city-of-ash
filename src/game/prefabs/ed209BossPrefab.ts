import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

interface MechSparkState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
  life: number
  maxLife: number
}

export const buildEd209BossPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  const hullMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const darkArmorMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const jointMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const gunMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const visorMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  const muzzleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  const sparkHotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
  const sparkAmberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 })

  const disposables: Array<{ dispose: () => void }> = [
    hullMat,
    darkArmorMat,
    jointMat,
    gunMat,
    visorMat,
    muzzleMat,
    sparkHotMat,
    sparkAmberMat,
  ]

  // 1. Массивный куполообразный корпус-голова ED-209
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 1.55, 0)
  rig.add(bodyGroup)

  const domeGeo = new THREE.BoxGeometry(1.18, 0.72, 1.28)
  const dome = new THREE.Mesh(domeGeo, hullMat)
  dome.position.set(0, 0.14, 0)

  const hoodGeo = new THREE.BoxGeometry(1.04, 0.22, 1.12)
  const hood = new THREE.Mesh(hoodGeo, hullMat)
  hood.position.set(0, 0.56, -0.04)

  // Широкий красный сенсорный визор и радиаторная решётка в стиле ED-209
  const visorFrameGeo = new THREE.BoxGeometry(0.86, 0.2, 0.1)
  const visorFrame = new THREE.Mesh(visorFrameGeo, darkArmorMat)
  visorFrame.position.set(0, 0.22, 0.63)

  const visorGeo = new THREE.BoxGeometry(0.76, 0.12, 0.06)
  const visor = new THREE.Mesh(visorGeo, visorMat)
  visor.position.set(0, 0.22, 0.67)

  const grillGeo = new THREE.BoxGeometry(0.74, 0.22, 0.08)
  const grill = new THREE.Mesh(grillGeo, darkArmorMat)
  grill.position.set(0, -0.05, 0.63)

  // Нижний тазовый шарнирный блок
  const pelvisGeo = new THREE.BoxGeometry(0.76, 0.26, 0.72)
  const pelvis = new THREE.Mesh(pelvisGeo, darkArmorMat)
  pelvis.position.set(0, -0.32, 0)

  bodyGroup.add(dome, hood, visorFrame, visor, grill, pelvis)
  disposables.push(domeGeo, hoodGeo, visorFrameGeo, visorGeo, grillGeo, pelvisGeo)

  // 2. Боковые орудийные гондолы (спаренные пулемёты и ракетные блоки)
  const podGeo = new THREE.BoxGeometry(0.36, 0.44, 0.88)
  const barrelGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.75, 10)
  barrelGeo.rotateX(Math.PI / 2)
  const tipGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10)
  tipGeo.rotateX(Math.PI / 2)
  const rocketPodGeo = new THREE.BoxGeometry(0.3, 0.22, 0.42)
  const shoulderGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10)
  shoulderGeo.rotateZ(Math.PI / 2)
  disposables.push(podGeo, barrelGeo, tipGeo, rocketPodGeo, shoulderGeo)

  const buildWeaponArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group()
    armGroup.position.set(side * 0.78, 0.04, 0.08)

    const shoulder = new THREE.Mesh(shoulderGeo, jointMat)
    shoulder.position.set(-side * 0.16, 0, 0)

    const pod = new THREE.Mesh(podGeo, gunMat)
    pod.position.set(0, -0.04, 0.1)

    const rocketPod = new THREE.Mesh(rocketPodGeo, darkArmorMat)
    rocketPod.position.set(0, 0.26, -0.02)

    const barrelIn = new THREE.Mesh(barrelGeo, jointMat)
    barrelIn.position.set(-0.08, -0.06, 0.72)
    const barrelOut = new THREE.Mesh(barrelGeo, jointMat)
    barrelOut.position.set(0.08, -0.06, 0.72)

    const tipIn = new THREE.Mesh(tipGeo, muzzleMat)
    tipIn.position.set(-0.08, -0.06, 1.1)
    const tipOut = new THREE.Mesh(tipGeo, muzzleMat)
    tipOut.position.set(0.08, -0.06, 1.1)

    armGroup.add(shoulder, pod, rocketPod, barrelIn, barrelOut, tipIn, tipOut)
    bodyGroup.add(armGroup)
    return armGroup
  }

  const leftArm = buildWeaponArm(-1)
  const rightArm = buildWeaponArm(1)

  // 3. Двуногие гидравлические опоры с обратным сгибом колена (как у ED-209)
  const upperLegGeo = new THREE.BoxGeometry(0.24, 0.62, 0.28)
  const kneeJointGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.28, 10)
  kneeJointGeo.rotateZ(Math.PI / 2)
  const lowerLegGeo = new THREE.BoxGeometry(0.22, 0.68, 0.26)
  const footGeo = new THREE.BoxGeometry(0.44, 0.16, 0.68)
  const toeGeo = new THREE.BoxGeometry(0.16, 0.14, 0.24)
  disposables.push(upperLegGeo, kneeJointGeo, lowerLegGeo, footGeo, toeGeo)

  const buildMechLeg = (offsetX: number) => {
    const hipPivot = new THREE.Group()
    hipPivot.position.set(offsetX, 1.16, 0)

    // Бедро наклонено назад
    const upperLeg = new THREE.Mesh(upperLegGeo, hullMat)
    upperLeg.position.set(0, -0.26, -0.14)
    upperLeg.rotation.x = 0.42
    hipPivot.add(upperLeg)

    // Обратный коленный шарнир
    const kneePivot = new THREE.Group()
    kneePivot.position.set(0, -0.52, -0.28)
    hipPivot.add(kneePivot)

    const kneeDrum = new THREE.Mesh(kneeJointGeo, jointMat)
    const lowerLeg = new THREE.Mesh(lowerLegGeo, darkArmorMat)
    lowerLeg.position.set(0, -0.3, 0.16)
    lowerLeg.rotation.x = -0.38

    // Широкая трёхпалая стопа
    const foot = new THREE.Mesh(footGeo, hullMat)
    foot.position.set(0, -0.56, 0.34)
    const toeL = new THREE.Mesh(toeGeo, darkArmorMat)
    toeL.position.set(-0.14, -0.57, 0.68)
    const toeR = new THREE.Mesh(toeGeo, darkArmorMat)
    toeR.position.set(0.14, -0.57, 0.68)

    kneePivot.add(kneeDrum, lowerLeg, foot, toeL, toeR)
    rig.add(hipPivot)
    return { hipPivot, kneePivot }
  }

  const leftLeg = buildMechLeg(-0.46)
  const rightLeg = buildMechLeg(0.46)

  // 4. Пул искр короткого замыкания при попаданиях и гибели ED-209
  const SPARK_POOL_SIZE = 32
  const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.16)
  disposables.push(sparkGeo)

  const sparks: MechSparkState[] = []
  for (let i = 0; SPARK_POOL_SIZE > i; i++) {
    const mesh = new THREE.Mesh(sparkGeo, i % 2 === 0 ? sparkHotMat : sparkAmberMat)
    mesh.visible = false
    root.add(mesh)
    sparks.push({ mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 })
  }

  let sparkCursor = 0
  let hitFlashTimer = 0
  let prevHp = entity.hp.value
  let hasDied = false
  let wreckageSettled = false
  const DEATH_ANIM_SEC = 1.65
  let deathTimer = 0
  let deathPulseTimer = 0
  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let walkPhase = 0

  const spawnMechSparks = (count: number, power: number, spreadWidth = 2.4) => {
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
      slot.maxLife = 0.35 + Math.random() * 0.35
      slot.mesh.visible = true
      slot.mesh.position.set(
        (isWorldHost ? entity.pos.x : 0) + (Math.random() - 0.5) * 0.9,
        (isWorldHost ? entity.pos.y : 0) + 1.25 + Math.random() * 0.65,
        (isWorldHost ? entity.pos.z : 0) + (Math.random() - 0.5) * 0.9
      )
      const spread = (Math.random() - 0.5) * spreadWidth
      slot.vx = (dirX + -dirZ * spread) * (power * (0.65 + Math.random() * 0.9))
      slot.vz = (dirZ + dirX * spread) * (power * (0.65 + Math.random() * 0.9))
      slot.vy = 2.2 + Math.random() * (power * 0.95)
    }
  }

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        hitFlashTimer = 0.085
        spawnMechSparks(0 >= hp ? 28 : 8, 0 >= hp ? 6.8 : 4.2)
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value

      if (alive && hasDied) {
        wreckageSettled = false
        hasDied = false
        deathTimer = 0
        rig.position.set(0, 0, 0)
        rig.rotation.set(0, 0, 0)
        for (const s of sparks) {
          s.active = false
          s.mesh.visible = false
        }
      }
      if (!alive && !hasDied && active) {
        hasDied = true
        deathTimer = DEATH_ANIM_SEC
        deathPulseTimer = 0.2
      }

      rig.visible = alive || deathTimer > 0
      root.visible = active && (alive || deathTimer > 0 || sparks.some((s) => s.active))
    }),
    () => {
      for (const s of sparks) s.mesh.parent?.remove(s.mesh)
      for (const item of disposables) {
        item.dispose()
      }
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      // Физика разлетающихся искр с отскоком от земли
      for (const s of sparks) {
        if (!s.active) continue
        s.life += dt
        if (s.life >= s.maxLife) {
          s.active = false
          s.mesh.visible = false
          continue
        }
        s.vy -= 15 * dt
        s.mesh.position.x += s.vx * dt
        s.mesh.position.y += s.vy * dt
        s.mesh.position.z += s.vz * dt
        s.mesh.rotation.x += dt * 12
        s.mesh.rotation.y += dt * 10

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
        s.mesh.scale.setScalar(Math.max(0.25, 1 - s.life / s.maxLife))
      }

      // Анимация крушения ED-209 при гибели: подлом гидравлических ног, завал вперёд на орудийные гондолы и залпы искр
if (!entity.isAlive.value) {
  if (deathTimer > 0) {
  deathTimer = Math.max(0, deathTimer - dt)
  const progress = 1 - deathTimer / DEATH_ANIM_SEC
  const fallEase = Math.min(1, progress * 1.45)
  deathPulseTimer -= dt
  if (0 >= deathPulseTimer) {
  deathPulseTimer = 0.22
  spawnMechSparks(12, 5.6, 2.8)
  }
  // Конвульсивная тряска при коротком замыкании и завал корпуса вперёд
  const jitter = (1 - fallEase) * Math.sin(elapsed * 44) * 0.09
  rig.rotation.x = fallEase * 1.05
  rig.rotation.z = fallEase * 0.28 + jitter
  rig.position.y = -fallEase * 0.62
  leftLeg.hipPivot.rotation.x = -fallEase * 0.55
  rightLeg.hipPivot.rotation.x = -fallEase * 0.45
  leftArm.rotation.x = fallEase * 0.35
  rightArm.rotation.x = fallEase * 0.45
  // Угасающий аварийный визор
  const blink = Math.sin(elapsed * 36) > 0 ? 1 - progress : 0.1
  visorMat.color.setHex(0xdc2626).multiplyScalar(Math.max(0.05, blink))
  if (0 >= deathTimer) {
            if (!wreckageSettled) {
              wreckageSettled = true
              spawnMechSparks(26, 7.2, 3.2)
            }
            // Оставляем обломки робота лежать на земле до конца миссии
            rig.visible = true
            visorMat.color.setHex(0x1e293b)
          }
  }
  return
}
const waypoints = entity.meta.scriptedWaypoints as Array<{ x: number; z: number }> | undefined
const hasScriptedMove = Array.isArray(waypoints) && waypoints.length > 0
// Плавный разворот ED-209 в сторону игрока
rig.rotation.y = 0
const player = world.getEntity('player')
const lookTarget = player && player.isAlive.value ? player.pos : hasScriptedMove ? waypoints[0] : null
if (lookTarget) {
const dx = lookTarget.x - entity.pos.x
const dz = lookTarget.z - entity.pos.z
if (dx * dx + dz * dz > 0.01) {
const targetYaw = Math.atan2(dx, dz)
let diff = targetYaw - root.rotation.y
while (diff > Math.PI) diff -= Math.PI * 2
while (-Math.PI > diff) diff += Math.PI * 2
root.rotation.y += diff * Math.min(1, dt * 6)
}
}
const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
prevX = entity.pos.x
prevZ = entity.pos.z
const isMoving =
hasScriptedMove ||
(dt > 0 && moved / dt > 0.12) ||
entity.state.value === 'chase' ||
entity.state.value === 'run'
if (isMoving) {
walkPhase += dt * 7.5
const sL = Math.sin(walkPhase)
const sR = Math.sin(walkPhase + Math.PI)
leftLeg.hipPivot.rotation.x = sL * 0.36
leftLeg.kneePivot.rotation.x = Math.max(0, -sL) * 0.35
rightLeg.hipPivot.rotation.x = sR * 0.36
rightLeg.kneePivot.rotation.x = Math.max(0, -sR) * 0.35
// Тяжёлая поступь и покачивание купола ED-209
bodyGroup.position.y = 1.55 + Math.abs(Math.cos(walkPhase)) * 0.08
bodyGroup.rotation.z = sL * 0.06
leftArm.rotation.x = sR * 0.12
rightArm.rotation.x = sL * 0.12
} else {
leftLeg.hipPivot.rotation.x = 0
leftLeg.kneePivot.rotation.x = 0
rightLeg.hipPivot.rotation.x = 0
rightLeg.kneePivot.rotation.x = 0
bodyGroup.position.y = 1.55 + Math.sin(elapsed * 2.5) * 0.025
bodyGroup.rotation.z = 0
leftArm.rotation.x = Math.sin(elapsed * 3) * 0.04
rightArm.rotation.x = -Math.sin(elapsed * 3) * 0.04
}
if (hitFlashTimer > 0) {
hitFlashTimer = Math.max(0, hitFlashTimer - dt)
visorMat.color.setHex(0xfef08a)
} else {
// Тревожное мерцание красного визора ED-209
const pulse = 0.65 + 0.35 * Math.sin(elapsed * 10)
visorMat.color.setHex(0xdc2626).multiplyScalar(pulse)
}
},
}
}
