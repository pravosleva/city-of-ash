import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

export const buildSpiderDronePrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const rig = new THREE.Group()
  root.add(rig)

  // Грейд защиты (tier: 1 — лёгкий разведывательный, 2 — штурмовой, 3 — тяжёлый)
  const tier = Math.max(1, Math.min(3, Number(entity.meta.shieldTier ?? 1)))
  const accentColor = entity.color || 0xdc2626
  const shieldColor = tier === 1 ? 0x38bdf8 : tier === 2 ? 0xf59e0b : 0xf43f5e

  const chassisMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const armorMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const legMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const pistonMat = new THREE.MeshLambertMaterial({ color: 0x64748b })
  const gunMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const eyeMat = new THREE.MeshBasicMaterial({ color: accentColor })
  const shieldMat = new THREE.MeshBasicMaterial({
    color: shieldColor,
    transparent: true,
    opacity: 0.16 + tier * 0.05,
    wireframe: tier === 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const shieldArcMat = new THREE.MeshBasicMaterial({
    color: shieldColor,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    chassisMat,
    armorMat,
    legMat,
    pistonMat,
    gunMat,
    eyeMat,
    shieldMat,
    shieldArcMat,
  ]

  // 1. Низкопрофильный панцирь-брюшко паука
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.56, 0)
  rig.add(bodyGroup)

  const coreGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.28, 8)
  const core = new THREE.Mesh(coreGeo, chassisMat)

  const carapaceGeo = new THREE.BoxGeometry(0.56, 0.16, 0.68)
  const carapace = new THREE.Mesh(carapaceGeo, armorMat)
  carapace.position.set(0, 0.14, -0.04)

  const visorGeo = new THREE.BoxGeometry(0.36, 0.08, 0.08)
  const visor = new THREE.Mesh(visorGeo, eyeMat)
  visor.position.set(0, 0.06, 0.36)

  // Верхняя турельная установка со спаренными стволами
  const turretGroup = new THREE.Group()
  turretGroup.position.set(0, 0.24, -0.02)
  bodyGroup.add(turretGroup)

  const turretBaseGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.14, 10)
  const turretBase = new THREE.Mesh(turretBaseGeo, gunMat)

  const barrelGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.48, 8)
  barrelGeo.rotateX(Math.PI / 2)
  const barrelL = new THREE.Mesh(barrelGeo, gunMat)
  barrelL.position.set(-0.1, 0.03, 0.26)
  const barrelR = new THREE.Mesh(barrelGeo, gunMat)
  barrelR.position.set(0.1, 0.03, 0.26)

  turretGroup.add(turretBase, barrelL, barrelR)
  bodyGroup.add(core, carapace, visor)
  disposables.push(coreGeo, carapaceGeo, visorGeo, turretBaseGeo, barrelGeo)

  // 2. Детализированные 3-суставные паучьи лапы (бедро + гидроцилиндр + колено + голень + коготь)
  const hipSocketGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.12, 8)
  const upperLegGeo = new THREE.BoxGeometry(0.065, 0.075, 0.42)
  const pistonGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.34, 6)
  pistonGeo.rotateX(Math.PI / 2)
  const kneeJointGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.11, 8)
  kneeJointGeo.rotateZ(Math.PI / 2)
  const lowerLegGeo = new THREE.BoxGeometry(0.05, 0.46, 0.06)
  const ankleJointGeo = new THREE.SphereGeometry(0.04, 8, 8)
  const clawGeo = new THREE.ConeGeometry(0.035, 0.18, 6)
  clawGeo.rotateX(Math.PI)

  disposables.push(
    hipSocketGeo,
    upperLegGeo,
    pistonGeo,
    kneeJointGeo,
    lowerLegGeo,
    ankleJointGeo,
    clawGeo
  )

  // Диагональная походка паука: пара (FL + RR) в фазе 0, пара (FR + RL) в противофазе PI
  const legConfigs = [
    { name: 'FL', baseYaw: Math.PI * 0.26, side: 1, frontSign: 1, phase: 0 },
    { name: 'RR', baseYaw: -Math.PI * 0.74, side: -1, frontSign: -1, phase: 0 },
    { name: 'FR', baseYaw: -Math.PI * 0.26, side: -1, frontSign: 1, phase: Math.PI },
    { name: 'RL', baseYaw: Math.PI * 0.74, side: 1, frontSign: -1, phase: Math.PI },
  ]

  const legs = legConfigs.map((cfg) => {
    // Тазобедренный узел (вращается по горизонтали Y и поднимает бедро по X)
    const yawPivot = new THREE.Group()
    yawPivot.position.set(cfg.side * 0.24, 0.48, cfg.frontSign * 0.22)
    yawPivot.rotation.y = cfg.baseYaw

    const hipSocket = new THREE.Mesh(hipSocketGeo, armorMat)
    yawPivot.add(hipSocket)

    const hipLiftPivot = new THREE.Group()
    yawPivot.add(hipLiftPivot)

    // Бедро (наклонено слегка вверх к колену)
    const upper = new THREE.Mesh(upperLegGeo, legMat)
    upper.position.set(0, 0.08, 0.21)
    upper.rotation.x = -0.34

    // Гидравлический поршень над бедром
    const piston = new THREE.Mesh(pistonGeo, pistonMat)
    piston.position.set(0, 0.14, 0.18)
    piston.rotation.x = -0.28

    hipLiftPivot.add(upper, piston)

    // Коленный шарнир (сгибается по X, поднимая и поджимая голень)
    const kneePivot = new THREE.Group()
    kneePivot.position.set(0, 0.16, 0.4)
    hipLiftPivot.add(kneePivot)

    const kneeDrum = new THREE.Mesh(kneeJointGeo, eyeMat)
    const lower = new THREE.Mesh(lowerLegGeo, armorMat)
    lower.position.set(0, -0.22, 0.08)
    lower.rotation.x = -0.32

    // Голеностопный шарнир и опорный коготь
    const anklePivot = new THREE.Group()
    anklePivot.position.set(0, -0.44, 0.16)
    const ankle = new THREE.Mesh(ankleJointGeo, pistonMat)
    const claw = new THREE.Mesh(clawGeo, gunMat)
    claw.position.set(0, -0.09, 0.02)
    claw.rotation.x = -0.15

    anklePivot.add(ankle, claw)
    kneePivot.add(kneeDrum, lower, anklePivot)
    rig.add(yawPivot)

    return {
      yawPivot,
      hipLiftPivot,
      kneePivot,
      anklePivot,
      baseYaw: cfg.baseYaw,
      side: cfg.side,
      frontSign: cfg.frontSign,
      phase: cfg.phase,
    }
  })

  // 3. Энергетический щит защиты (рейд защиты: 1-й уровень — лёгкий каркасный купол и 2 дуги)
  const shieldGroup = new THREE.Group()
  shieldGroup.position.set(0, 0.62, 0)
  rig.add(shieldGroup)

  const domeGeo = new THREE.SphereGeometry(0.76, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)
  const dome = new THREE.Mesh(domeGeo, shieldMat)
  shieldGroup.add(dome)
  disposables.push(domeGeo)

  const arcGeo = new THREE.RingGeometry(0.68, 0.75, 16, 1, -0.45, 0.9)
  arcGeo.rotateX(-Math.PI / 2)
  disposables.push(arcGeo)

  const shieldPlates: THREE.Mesh[] = []
  const plateCount = tier + 1
  for (let i = 0; plateCount > i; i++) {
    const plate = new THREE.Mesh(arcGeo, shieldArcMat)
    plate.position.y = -0.22 + i * 0.14
    plate.rotation.y = (i * Math.PI * 2) / plateCount
    shieldGroup.add(plate)
    shieldPlates.push(plate)
  }

  let prevX = entity.pos.x
  let prevZ = entity.pos.z
  let stridePhase = 0
  let gaitBlend = 0

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
      const hpRatio = entity.hp.value / Math.max(1, entity.maxHp)
      shieldGroup.visible = hpRatio > 0.45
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
      // Наведение корпуса и верхней турели на игрока
      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        if (dx * dx + dz * dz > 0.01) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - rig.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          rig.rotation.y += diff * Math.min(1, dt * 8)
        }
      }

      const moved = Math.hypot(entity.pos.x - prevX, entity.pos.z - prevZ)
      prevX = entity.pos.x
      prevZ = entity.pos.z
      const speed = dt > 0 ? moved / dt : 0
      const isMoving =
        speed > 0.08 ||
        entity.state.value === 'chase' ||
        entity.state.value === 'run'

      // Плавное нарастание/затухание амплитуды шага (без резких рывков при остановке)
      const targetBlend = isMoving ? 1 : 0
      gaitBlend += (targetBlend - gaitBlend) * Math.min(1, dt * 10)

      // Частота перебора лап пропорциональна реальной скорости движения
      const stepFreq = isMoving ? Math.max(11, Math.min(20, speed * 3.4)) : 4
      stridePhase += dt * stepFreq

      for (const leg of legs) {
        const theta = stridePhase + leg.phase
        // swing > 0: лапа в воздухе переносится вперёд; swing <= 0: лапа опирается о пол и толкает назад
        const swingSin = Math.sin(theta)
        const lift = Math.max(0, Math.cos(theta)) * gaitBlend

        // 1. Горизонтальный вынос бедра (вперёд в фазе переноса, плавный откат назад в фазе опоры)
        const sweepDir = leg.side * leg.frontSign
        leg.yawPivot.rotation.y = leg.baseYaw + sweepDir * swingSin * 0.32 * gaitBlend

        // 2. Подъём бедра вверх при переносе лапы над полом
        leg.hipLiftPivot.rotation.x = -lift * 0.42

        // 3. Сгибание колена и компенсация наклона когтя в голеностопе
        leg.kneePivot.rotation.x = lift * 0.68
        leg.anklePivot.rotation.x = -lift * 0.26
      }

      // Пружинящее покачивание корпуса и микро-отдача стволов в такт шагам
      const bodyBob = Math.abs(Math.sin(stridePhase)) * 0.045 * gaitBlend
      const idleHover = Math.sin(elapsed * 3.5) * 0.015 * (1 - gaitBlend)
      bodyGroup.position.y = 0.56 + bodyBob + idleHover
      bodyGroup.rotation.z = Math.sin(stridePhase) * 0.045 * gaitBlend
      bodyGroup.rotation.x = 0.05 * gaitBlend

      // Вращение сегментов энергощита
      shieldGroup.rotation.y = elapsed * (1.4 + tier * 0.5)
      for (let i = 0; shieldPlates.length > i; i++) {
        shieldPlates[i].rotation.y += dt * (i % 2 === 0 ? 1.8 : -1.8)
}
},
}
}