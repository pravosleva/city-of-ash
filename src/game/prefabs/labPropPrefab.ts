import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'
import { WorldService } from '~/engine/core/WorldService'

export const buildLabPropPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const style = String(entity.meta.propStyle ?? 'bio-tank')
  let lampRef: { tubeMat: THREE.MeshBasicMaterial; poolMat: THREE.MeshBasicMaterial; flicker: boolean } | null = null

  const metalMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const brassMat = new THREE.MeshLambertMaterial({ color: 0x06b6d4 })
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
  })
  const specimenMat = new THREE.MeshLambertMaterial({
    color: entity.color || 0xa855f7,
    emissive: entity.color || 0x7c3aed,
    emissiveIntensity: 0.45,
  })
  const moldMat = new THREE.MeshLambertMaterial({
    color: entity.color || 0x4c1d95,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.35,
  })
  const sporeMat = new THREE.MeshBasicMaterial({ color: 0x10b981 })
  const coatMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  const bloodMat = new THREE.MeshBasicMaterial({ color: 0x991b1b })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xd6d3d1 })
  const camLedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 })

  const disposables: Array<{ dispose: () => void }> = [
    metalMat,
    brassMat,
    glassMat,
    specimenMat,
    moldMat,
    sporeMat,
    coatMat,
    bloodMat,
    skinMat,
    camLedMat,
  ]
  const disposeBindings: Array<() => void> = []

  let specimenMesh: THREE.Group | null = null
  let cameraHead: THREE.Group | null = null
  let moldAnimRef: {
    spores: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; offset: number }>
    nodes: Array<{ mesh: THREE.Mesh; baseScale: number; offset: number }>
    ring: THREE.Mesh
  } | null = null
  let eggSacRef: {
    sacMesh: THREE.Mesh
    embryoMesh: THREE.Mesh
    baseScaleX: number
    baseScaleY: number
    baseScaleZ: number
  } | null = null
  let slimeBurstRef: {
    drops: Array<{
      mesh: THREE.Mesh
      active: boolean
      vx: number
      vy: number
      vz: number
      life: number
      maxLife: number
    }>
    world: WorldService
  } | null = null

  const phase = (entity.pos.x + entity.pos.z) * 0.7


  if (style === 'bio-tank') {
    // Биокапсула с чудовищем внутри (или разбитая капсула при meta.broken === true)
    const broken = Boolean(entity.meta.broken)
    const baseGeo = new THREE.CylinderGeometry(0.78, 0.85, 0.35, 16)
    const topGeo = new THREE.CylinderGeometry(0.85, 0.78, 0.35, 16)
    const pillarGeo = new THREE.BoxGeometry(0.1, 2.5, 0.1)
    disposables.push(baseGeo, topGeo, pillarGeo)

    const base = new THREE.Mesh(baseGeo, metalMat)
    base.position.y = 0.175
    const top = new THREE.Mesh(topGeo, metalMat)
    top.position.y = 2.75
    root.add(base, top)

    for (let i = 0; 4 > i; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const pillar = new THREE.Mesh(pillarGeo, brassMat)
      pillar.position.set(Math.cos(a) * 0.72, 1.45, Math.sin(a) * 0.72)
      root.add(pillar)
    }

    if (!broken) {
      // Целая стеклянная колба с плавающим внутри мутантом
      const tubeGeo = new THREE.CylinderGeometry(0.68, 0.68, 2.25, 16, 1, true)
      const bodyGeo = new THREE.OctahedronGeometry(0.38, 1)
      const tentacleGeo = new THREE.ConeGeometry(0.09, 0.65, 6)
      disposables.push(tubeGeo, bodyGeo, tentacleGeo)

      const tube = new THREE.Mesh(tubeGeo, glassMat)
      tube.position.y = 1.45
      root.add(tube)

      specimenMesh = new THREE.Group()
      specimenMesh.position.y = 1.45
      const core = new THREE.Mesh(bodyGeo, specimenMat)
      specimenMesh.add(core)

      for (let t = 0; 4 > t; t++) {
        const tent = new THREE.Mesh(tentacleGeo, specimenMat)
        const ang = (t * Math.PI) / 2
        tent.position.set(Math.cos(ang) * 0.28, -0.35, Math.sin(ang) * 0.28)
        tent.rotation.z = Math.cos(ang) * 0.4
        specimenMesh.add(tent)
      }
      root.add(specimenMesh)
    } else {
      // Разбитая изнутри капсула: рваные осколки стекла и лужа биослизи на полу
      const shardGeo = new THREE.ConeGeometry(0.24, 0.65, 3)
      const puddleGeo = new THREE.CircleGeometry(1.15, 14)
      puddleGeo.rotateX(-Math.PI / 2)
      disposables.push(shardGeo, puddleGeo)

      const puddle = new THREE.Mesh(puddleGeo, moldMat)
      puddle.position.set(0.2, 0.02, 0.45)
      root.add(puddle)

      for (let s = 0; 6 > s; s++) {
        const ang = (s * Math.PI) / 3
        const shard = new THREE.Mesh(shardGeo, glassMat)
        shard.position.set(Math.cos(ang) * 0.66, 0.55, Math.sin(ang) * 0.66)
        shard.rotation.z = (Math.random() - 0.5) * 0.4
        root.add(shard)
      }
    }
  } else if (style === 'fallen-scientist') {
    // Погибший лаборант в белом халате на полу
    const puddleGeo = new THREE.CircleGeometry(0.72, 12)
    puddleGeo.rotateX(-Math.PI / 2)
    const torsoGeo = new THREE.BoxGeometry(0.56, 0.24, 0.78)
    const legGeo = new THREE.BoxGeometry(0.18, 0.18, 0.65)
    const armGeo = new THREE.BoxGeometry(0.52, 0.14, 0.16)
    const headGeo = new THREE.BoxGeometry(0.28, 0.26, 0.28)
    disposables.push(puddleGeo, torsoGeo, legGeo, armGeo, headGeo)

    const rotY = Number(entity.meta.rotY ?? 0)
    const body = new THREE.Group()
    body.rotation.y = rotY

    const blood = new THREE.Mesh(puddleGeo, bloodMat)
    blood.position.set(0.1, 0.015, 0.1)

    const torso = new THREE.Mesh(torsoGeo, coatMat)
    torso.position.set(0, 0.13, 0)

    const legL = new THREE.Mesh(legGeo, metalMat)
    legL.position.set(-0.16, 0.1, 0.65)
    legL.rotation.y = 0.22
    const legR = new THREE.Mesh(legGeo, metalMat)
    legR.position.set(0.18, 0.1, 0.62)
    legR.rotation.y = -0.3

    const armL = new THREE.Mesh(armGeo, coatMat)
    armL.position.set(-0.46, 0.09, -0.1)
    armL.rotation.y = 0.45
    const armR = new THREE.Mesh(armGeo, coatMat)
    armR.position.set(0.48, 0.09, 0.15)
    armR.rotation.y = -0.55

    const head = new THREE.Mesh(headGeo, skinMat)
    head.position.set(0.04, 0.14, -0.52)
    head.rotation.y = 0.35

    body.add(blood, torso, legL, legR, armL, armR, head)
    root.add(body)
    } else if (style === 'alien-mold') {
    // Ветвистая инопланетная биоплесень: ползучий мицелий по полу и заползающие отростки на соседние стены/колонны
    const world = engine.inject(WorldService)
    const w = entity.size.x || 1.8
    const h = entity.size.y || 1.4
    const spreadR = Math.max(1.25, w * 0.68)

    const branchVeinMat = new THREE.MeshLambertMaterial({
      color: entity.color || 0x4d7c0f,
      emissive: entity.color || 0x3f6212,
      emissiveIntensity: 0.32,
    })
    const podGlowMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 })
    const radDiscMat = new THREE.MeshBasicMaterial({
      color: 0x365314,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
    const radRingMat = new THREE.MeshBasicMaterial({
      color: 0x84cc16,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })

    const radDiscGeo = new THREE.CircleGeometry(spreadR * 1.08, 28)
    radDiscGeo.rotateX(-Math.PI / 2)
    const radRingGeo = new THREE.RingGeometry(spreadR * 0.96, spreadR * 1.08, 28)
    radRingGeo.rotateX(-Math.PI / 2)

    const nodeGeo = new THREE.DodecahedronGeometry(0.32, 0)
    const sporeGeo = new THREE.SphereGeometry(0.085, 7, 7)
    const mainTendrilGeo = new THREE.CylinderGeometry(0.032, 0.085, 1.0, 6)
    mainTendrilGeo.translate(0, 0.5, 0)
    mainTendrilGeo.rotateX(Math.PI / 2)

    const subTendrilGeo = new THREE.CylinderGeometry(0.016, 0.045, 1.0, 5)
    subTendrilGeo.translate(0, 0.5, 0)
    subTendrilGeo.rotateX(Math.PI / 2)

    disposables.push(
      branchVeinMat,
      podGlowMat,
      radDiscMat,
      radRingMat,
      radDiscGeo,
      radRingGeo,
      nodeGeo,
      sporeGeo,
      mainTendrilGeo,
      subTendrilGeo
    )

    const radDisc = new THREE.Mesh(radDiscGeo, radDiscMat)
    radDisc.position.y = 0.03
    const radRing = new THREE.Mesh(radRingGeo, radRingMat)
    radRing.position.y = 0.036
    root.add(radDisc, radRing)

    const animNodes: Array<{ mesh: THREE.Mesh; baseScale: number; offset: number }> = []
    const animSpores: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; offset: number }> = []

    // 1. Центральный споровый узел и купол плодовых тел
    for (let c = 0; 5 > c; c++) {
      const ang = (c * Math.PI * 2) / 5 + phase
      const dist = c === 0 ? 0 : 0.28 + (c % 2) * 0.16
      const sc = c === 0 ? 1.35 : 0.72 + (c % 3) * 0.18
      const bulb = new THREE.Mesh(nodeGeo, c % 2 === 0 ? moldMat : branchVeinMat)
      bulb.position.set(Math.cos(ang) * dist, 0.16 + (c === 0 ? 0.12 : 0), Math.sin(ang) * dist)
      bulb.scale.set(sc * 1.15, sc * 0.85, sc * 1.15)
      bulb.rotation.set(0.2, ang, 0.15)
      root.add(bulb)
      animNodes.push({ mesh: bulb, baseScale: sc, offset: c * 1.1 })
    }

    // 2. Ветвистый мицелий на полу (8 главных стеблей + боковые ответвления + спорангии на развилках)
    const armCount = 8
    for (let i = 0; armCount > i; i++) {
      const baseYaw = (i * Math.PI * 2) / armCount + Math.sin(i * 1.7 + phase) * 0.25
      const seg1Len = spreadR * (0.48 + ((i * 29) % 10) * 0.032)

      const stem1 = new THREE.Mesh(mainTendrilGeo, branchVeinMat)
      stem1.position.set(0, 0.055, 0)
      stem1.rotation.y = baseYaw
      stem1.scale.set(1, 0.55, seg1Len)
      root.add(stem1)

      const j1X = Math.sin(baseYaw) * seg1Len
      const j1Z = Math.cos(baseYaw) * seg1Len

      // Узел-развилка со светящейся капсулой
      const jointPod = new THREE.Mesh(nodeGeo, podGlowMat)
      jointPod.position.set(j1X, 0.08, j1Z)
      jointPod.scale.set(0.42, 0.28, 0.42)
      root.add(jointPod)
      animNodes.push({ mesh: jointPod, baseScale: 0.42, offset: i * 0.9 })

      // Продолжение основного побега с изгибом
      const yaw2 = baseYaw + (i % 2 === 0 ? 0.34 : -0.34)
      const seg2Len = seg1Len * 0.72
      const stem2 = new THREE.Mesh(subTendrilGeo, branchVeinMat)
      stem2.position.set(j1X, 0.048, j1Z)
      stem2.rotation.y = yaw2
      stem2.scale.set(1, 0.5, seg2Len)
      root.add(stem2)

      // Боковой ветвистый отросток в сторону
      const branchYaw = baseYaw + (i % 2 === 0 ? -0.62 : 0.62)
      const branchLen = seg1Len * 0.64
      const subStem = new THREE.Mesh(subTendrilGeo, moldMat)
      subStem.position.set(j1X * 0.72, 0.045, j1Z * 0.72)
      subStem.rotation.y = branchYaw
      subStem.scale.set(0.95, 0.48, branchLen)
      root.add(subStem)

      // Парящая спора над ветвью
      if (i % 2 === 0) {
        const sp = new THREE.Mesh(sporeGeo, podGlowMat)
        const sx = j1X + Math.sin(yaw2) * (seg2Len * 0.5)
        const sz = j1Z + Math.cos(yaw2) * (seg2Len * 0.5)
        const sy = 0.36 + (i % 3) * 0.18
        sp.position.set(sx, sy, sz)
        root.add(sp)
        animSpores.push({ mesh: sp, baseX: sx, baseY: sy, baseZ: sz, offset: i * 1.3 })
      }
    }

        // 3. Поиск ближайших стен, колонн и установок (в радиусе 3.4 м) — пускаем туда ползучие вертикальные ветви!
    for (const other of world.getAllEntities()) {
      if (other.id === entity.id || other.kind !== 'prop' || other.collisionMode.value !== 'solid') continue
      if (!other.isActive.value || other.meta.hidden || 1.1 > (other.size.y || 0)) continue

      const halfX = (other.size.x || 1) * 0.5
      const halfZ = (other.size.z || 1) * 0.5
      const minX = other.pos.x - halfX
      const maxX = other.pos.x + halfX
      const minZ = other.pos.z - halfZ
      const maxZ = other.pos.z + halfZ

      const closestX = Math.max(minX, Math.min(maxX, entity.pos.x))
      const closestZ = Math.max(minZ, Math.min(maxZ, entity.pos.z))
      const dx = closestX - entity.pos.x
      const dz = closestZ - entity.pos.z
      const dist = Math.hypot(dx, dz)

      if (dist > 0.15 && 3.4 >= dist) {
        // Тянем корневой стебель по полу до точки касания со стеной/колонной
        const bridgeYaw = Math.atan2(dx, dz)
        const bridge = new THREE.Mesh(mainTendrilGeo, branchVeinMat)
        bridge.position.set(0, 0.055, 0)
        bridge.rotation.y = bridgeYaw
        bridge.scale.set(1.15, 0.55, dist + 0.06)
        root.add(bridge)

        // Нормаль от стены к очагу плесени, чтобы ветви не утопали внутри геометрии стены
        const invD = 1 / dist
        const nx = -dx * invD
        const nz = -dz * invD
        const wallX = dx + nx * 0.06
        const wallZ = dz + nz * 0.06
        const wallFacingYaw = Math.atan2(nx, nz)

        const climbGroup = new THREE.Group()
        climbGroup.position.set(wallX, 0.05, wallZ)
        climbGroup.rotation.y = wallFacingYaw
        root.add(climbGroup)

        const climbH = Math.min(other.size.y - 0.25, Math.max(1.4, h * 1.35))
        for (let v = 0; 4 > v; v++) {
          const spreadAngle = (v - 1.5) * 0.36
          const vLen = climbH * (0.65 + (v % 2) * 0.28)
          const climber = new THREE.Mesh(mainTendrilGeo, v % 2 === 0 ? branchVeinMat : moldMat)
          // Направляем цилиндр вверх (+Y) с расхождением веером вдоль плоскости стены
          climber.rotation.x = -Math.PI / 2
          climber.rotation.z = spreadAngle
          climber.scale.set(0.95, 0.5, vLen)
          climbGroup.add(climber)

          // Боковой усик на стене и споровая капсула на кончике
          const tipX = -Math.sin(spreadAngle) * vLen
          const tipY = Math.cos(spreadAngle) * vLen
          const wallPod = new THREE.Mesh(nodeGeo, podGlowMat)
          wallPod.position.set(tipX, tipY, 0.04)
          wallPod.scale.set(0.32, 0.32, 0.22)
          climbGroup.add(wallPod)
          animNodes.push({ mesh: wallPod, baseScale: 0.32, offset: v * 1.4 + dist })
        }
      }
    }

    moldAnimRef = { spores: animSpores, nodes: animNodes, ring: radRing }
  } else if (style === 'security-camera') {

    // Настенная камера видеонаблюдения с поворачивающимся объективом и красным индикатором
    const rotY = Number(entity.meta.rotY ?? 0)
    const baseGroup = new THREE.Group()
    baseGroup.rotation.y = rotY
    root.add(baseGroup)

    const bracketGeo = new THREE.BoxGeometry(0.14, 0.14, 0.36)
    const camBodyGeo = new THREE.BoxGeometry(0.24, 0.22, 0.46)
    const lensGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12)
    lensGeo.rotateX(Math.PI / 2)
    const ledGeo = new THREE.SphereGeometry(0.035, 8, 8)
    disposables.push(bracketGeo, camBodyGeo, lensGeo, ledGeo)

    const bracket = new THREE.Mesh(bracketGeo, metalMat)
    bracket.position.set(0, 2.55, 0)

    cameraHead = new THREE.Group()
    cameraHead.position.set(0, 2.46, 0.18)

    const camBody = new THREE.Mesh(camBodyGeo, coatMat)
    const lens = new THREE.Mesh(lensGeo, metalMat)
    lens.position.set(0, -0.02, 0.24)
    const led = new THREE.Mesh(ledGeo, camLedMat)
    led.position.set(0.08, 0.07, 0.24)

    cameraHead.add(camBody, lens, led)
    baseGroup.add(bracket, cameraHead)
  } else if (style === 'monitor-bank') {
    // Один командный стол и 6 мониторов в 2 горизонтальных ряда (3 снизу + 3 сверху)
    const rotY = Number(entity.meta.rotY ?? 0)
    const bankGroup = new THREE.Group()
    bankGroup.rotation.y = rotY
    root.add(bankGroup)

    const deskGeo = new THREE.BoxGeometry(3.6, 0.92, 1.05)
    const standGeo = new THREE.BoxGeometry(0.18, 1.25, 0.18)
    const frameGeo = new THREE.BoxGeometry(0.98, 0.56, 0.08)
    const screenGeo = new THREE.BoxGeometry(0.88, 0.46, 0.03)
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    disposables.push(deskGeo, standGeo, frameGeo, screenGeo, screenMat)

    const desk = new THREE.Mesh(deskGeo, metalMat)
    desk.position.y = 0.46
    bankGroup.add(desk)

    for (const sx of [-1.1, 0, 1.1]) {
      const stand = new THREE.Mesh(standGeo, metalMat)
      stand.position.set(sx, 1.48, -0.15)
      bankGroup.add(stand)
    }

    const rowsY = [1.22, 1.84]
    for (const ry of rowsY) {
      for (let m = -1; 1 >= m; m++) {
        const frame = new THREE.Mesh(frameGeo, metalMat)
        frame.position.set(m * 1.1, ry, -0.08)
        frame.rotation.y = -m * 0.14

        const screen = new THREE.Mesh(screenGeo, screenMat)
        screen.position.set(m * 1.1, ry, -0.03)
        screen.rotation.y = -m * 0.14

        bankGroup.add(frame, screen)
      }
    }

    disposeBindings.push(
      engine.effect(() => {
        const isOff = entity.state.value === 'off'
        screenMat.color.setHex(isOff ? 0x0f172a : 0x38bdf8)
      })
    )
  } else if (style === 'halogen-lamp') {
    // Галогеновая лампа (обычная холодная или мигающая, при тревоге переключается в оранжевый)
    const flicker = Boolean(entity.meta.flicker)
    const fixtureGeo = new THREE.BoxGeometry(1.5, 0.12, 0.34)
    const tubeGeo = new THREE.BoxGeometry(1.36, 0.07, 0.2)
    const glowPoolGeo = new THREE.CircleGeometry(2.4, 20)
    glowPoolGeo.rotateX(-Math.PI / 2)

    const tubeMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })
    disposables.push(fixtureGeo, tubeGeo, glowPoolGeo, tubeMat, poolMat)

    const fixture = new THREE.Mesh(fixtureGeo, metalMat)
    fixture.position.y = 2.85
    const tube = new THREE.Mesh(tubeGeo, tubeMat)
    tube.position.y = 2.78
    const floorPool = new THREE.Mesh(glowPoolGeo, poolMat)
    floorPool.position.y = 0.015

        root.add(fixture, tube, floorPool)

    lampRef = { tubeMat, poolMat, flicker }
  } else if (style === 'egg-sac') {
    // Пульсирующий био-кокон с полупрозрачной оболочкой, прожилками, гнездовым основанием и эмбрионом внутри
    const w = entity.size.x || 1.4
    const h = entity.size.y || 1.85
    const baseR = Math.max(0.55, w * 0.44)
    const accent = entity.color || 0xf97316

    const nestMat = new THREE.MeshLambertMaterial({
      color: 0x1c1412,
      emissive: 0x451a03,
      emissiveIntensity: 0.25,
    })
    const veinMat = new THREE.MeshLambertMaterial({
      color: 0x431407,
      emissive: accent,
      emissiveIntensity: 0.35,
    })
    const membraneMat = new THREE.MeshLambertMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.68,
    })
    const embryoMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })
    const slimePoolMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })

    const poolGeo = new THREE.CircleGeometry(baseR * 1.45, 22)
    poolGeo.rotateX(-Math.PI / 2)
    const nestGeo = new THREE.CylinderGeometry(baseR * 0.92, baseR * 1.18, 0.28, 14)
    const sacGeo = new THREE.SphereGeometry(baseR * 0.88, 16, 14)
    const embryoGeo = new THREE.OctahedronGeometry(baseR * 0.36, 1)
    const veinGeo = new THREE.TorusGeometry(baseR * 0.86, 0.032, 6, 16, Math.PI * 1.05)
    const rootTendrilGeo = new THREE.CylinderGeometry(0.025, 0.065, baseR * 0.9, 5)
    rootTendrilGeo.translate(0, baseR * 0.45, 0)
    rootTendrilGeo.rotateX(Math.PI / 2)

    disposables.push(
      nestMat,
      veinMat,
      membraneMat,
      embryoMat,
      slimePoolMat,
      poolGeo,
      nestGeo,
      sacGeo,
      embryoGeo,
      veinGeo,
      rootTendrilGeo
    )

    // 1. Лужа биослизи и хитиновое гнездо-чаша в основании
    const slimePool = new THREE.Mesh(poolGeo, slimePoolMat)
    slimePool.position.y = 0.03
    const nestBase = new THREE.Mesh(nestGeo, nestMat)
    nestBase.position.y = 0.14
    root.add(slimePool, nestBase)

    // Корневые отростки, прикрепляющие кокон к полу
    for (let r = 0; 6 > r; r++) {
      const yaw = (r * Math.PI * 2) / 6 + phase
      const rootTendril = new THREE.Mesh(rootTendrilGeo, nestMat)
      rootTendril.position.set(Math.cos(yaw) * (baseR * 0.72), 0.06, Math.sin(yaw) * (baseR * 0.72))
      rootTendril.rotation.y = yaw + Math.PI * 0.5
      root.add(rootTendril)
    }

    // 2. Полупрозрачная вытянутая яйцевидная оболочка кокона и светящийся эмбрион внутри
    const sacHeightScale = Math.max(1.15, (h * 0.86) / (baseR * 1.76))
    const sacMesh = new THREE.Mesh(sacGeo, membraneMat)
    sacMesh.position.y = h * 0.5
    sacMesh.scale.set(1, sacHeightScale, 1)

    const embryoMesh = new THREE.Mesh(embryoGeo, embryoMat)
    embryoMesh.position.y = h * 0.48
    embryoMesh.scale.set(0.85, 1.35, 0.85)

    root.add(sacMesh, embryoMesh)

    // 3. Органические прожилки-рёбра, оплетающие оболочку снаружи
    const intactVeins: THREE.Mesh[] = []
    for (let v = 0; 5 > v; v++) {
      const vein = new THREE.Mesh(veinGeo, veinMat)
      vein.position.y = h * 0.5
      vein.rotation.y = (v * Math.PI * 2) / 5 + phase
      vein.rotation.z = Math.PI * 0.48
      vein.scale.set(sacHeightScale * 0.96, 1.02, 1.02)
      root.add(vein)
      intactVeins.push(vein)
    }

    // 4. Разорванные лоскуты оболочки (появляются, когда кокон выпустил 3 пауков -> state === 'ruptured')
    const rupturedGroup = new THREE.Group()
    rupturedGroup.visible = false
    root.add(rupturedGroup)

    const flapGeo = new THREE.ConeGeometry(baseR * 0.46, h * 0.58, 4)
    flapGeo.translate(0, h * 0.29, 0)
    disposables.push(flapGeo)

    for (let f = 0; 6 > f; f++) {
      const ang = (f * Math.PI * 2) / 6 + phase
      const flapPivot = new THREE.Group()
      flapPivot.position.set(Math.cos(ang) * (baseR * 0.62), 0.22, Math.sin(ang) * (baseR * 0.62))
      flapPivot.rotation.y = -ang + Math.PI * 0.5
      flapPivot.rotation.x = 0.78 + (f % 2) * 0.22

      const flap = new THREE.Mesh(flapGeo, f % 2 === 0 ? veinMat : nestMat)
      flap.scale.set(1.15, 0.85 + (f % 3) * 0.12, 0.35)
      flapPivot.add(flap)
      rupturedGroup.add(flapPivot)
    }

        // 5. Фонтан брызг биослизи при разрыве кокона
    const world = engine.inject(WorldService)
    const DROP_COUNT = 24
    const dropGeo = new THREE.SphereGeometry(0.085, 6, 6)
    disposables.push(dropGeo)

    const burstDrops: Array<{
      mesh: THREE.Mesh
      active: boolean
      vx: number
      vy: number
      vz: number
      life: number
      maxLife: number
    }> = []

    for (let i = 0; DROP_COUNT > i; i++) {
      const m = new THREE.Mesh(dropGeo, i % 2 === 0 ? embryoMat : membraneMat)
      m.visible = false
      root.add(m)
      burstDrops.push({ mesh: m, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.7 })
    }

    let wasRuptured = false
    disposeBindings.push(
      engine.effect(() => {
        const isRuptured = entity.state.value === 'ruptured'
        sacMesh.visible = !isRuptured
        embryoMesh.visible = !isRuptured
        for (const v of intactVeins) v.visible = !isRuptured
        rupturedGroup.visible = isRuptured
        slimePoolMat.opacity = isRuptured ? 0.52 : 0.28

        if (isRuptured && !wasRuptured) {
          wasRuptured = true
          for (let i = 0; burstDrops.length > i; i++) {
            const slot = burstDrops[i]
            const ang = (i * Math.PI * 2) / burstDrops.length + (Math.random() - 0.5) * 0.35
            const speed = 1.8 + Math.random() * 3.4
            slot.active = true
            slot.life = 0
            slot.maxLife = 0.55 + Math.random() * 0.35
            slot.mesh.visible = true
            slot.mesh.scale.setScalar(0.8 + Math.random() * 0.6)
            slot.mesh.position.set(
              Math.cos(ang) * (baseR * 0.35),
              h * 0.45 + (Math.random() - 0.5) * 0.3,
              Math.sin(ang) * (baseR * 0.35)
            )
            slot.vx = Math.cos(ang) * speed
            slot.vz = Math.sin(ang) * speed
            slot.vy = 2.8 + Math.random() * 3.2
          }
        } else if (!isRuptured && wasRuptured) {
          wasRuptured = false
          for (const slot of burstDrops) {
            slot.active = false
            slot.mesh.visible = false
          }
        }
      })
    )

    slimeBurstRef = { drops: burstDrops, world }

    eggSacRef = {
      sacMesh,
      embryoMesh,
      baseScaleX: 1,
      baseScaleY: sacHeightScale,
      baseScaleZ: 1,
    }
  }

  disposeBindings.push(

    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    }
  )

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      if (specimenMesh) {
        specimenMesh.rotation.y += dt * 0.75
        specimenMesh.position.y = 1.45 + Math.sin(elapsed * 2.2 + phase) * 0.12
      }
      if (moldAnimRef) {
        moldAnimRef.ring.scale.setScalar(0.97 + Math.sin(elapsed * 2.6 + phase) * 0.04)
        for (const n of moldAnimRef.nodes) {
          const p = n.baseScale * (1 + Math.sin(elapsed * 3.8 + n.offset) * 0.14)
          n.mesh.scale.set(p * 1.1, p * 0.85, p * 1.1)
        }
        for (const sp of moldAnimRef.spores) {
          sp.mesh.position.y = sp.baseY + Math.sin(elapsed * 2.1 + sp.offset) * 0.14
          sp.mesh.position.x = sp.baseX + Math.cos(elapsed * 1.6 + sp.offset) * 0.08
        }
      }
      if (eggSacRef && eggSacRef.sacMesh.visible) {
        const pulse = Math.sin(elapsed * 3.4 + phase)
        eggSacRef.sacMesh.scale.set(
          eggSacRef.baseScaleX * (1 + pulse * 0.065),
          eggSacRef.baseScaleY * (1 - pulse * 0.04),
          eggSacRef.baseScaleZ * (1 + pulse * 0.065)
        )
        eggSacRef.embryoMesh.rotation.y = elapsed * 1.4 + phase
        eggSacRef.embryoMesh.rotation.z = Math.sin(elapsed * 2.8 + phase) * 0.25
        eggSacRef.embryoMesh.scale.setScalar(0.92 + Math.cos(elapsed * 4.2 + phase) * 0.12)
      }

            if (slimeBurstRef) {
        for (const d of slimeBurstRef.drops) {
          if (!d.active) continue
          d.life += dt
          if (d.life >= d.maxLife) {
            d.active = false
            d.mesh.visible = false
            continue
          }
          d.vy -= 14.5 * dt
          d.mesh.position.x += d.vx * dt
          d.mesh.position.y += d.vy * dt
          d.mesh.position.z += d.vz * dt

          const wx = entity.pos.x + d.mesh.position.x
          const wz = entity.pos.z + d.mesh.position.z
          const groundY = slimeBurstRef.world.getElevationAt(wx, wz)
          const floorY = groundY - entity.pos.y + 0.04
          if (floorY >= d.mesh.position.y) {
            d.mesh.position.y = floorY
            d.vy = Math.abs(d.vy) * 0.32
            d.vx *= 0.62
            d.vz *= 0.62
          }
          d.mesh.scale.setScalar(Math.max(0.2, 1 - d.life / d.maxLife))
        }
      }

      if (slimeBurstRef) {
        for (const d of slimeBurstRef.drops) {
          if (!d.active) continue
          d.life += dt
          if (d.life >= d.maxLife) {
            d.active = false
            d.mesh.visible = false
            continue
          }
          d.vy -= 14.5 * dt
          d.mesh.position.x += d.vx * dt
          d.mesh.position.y += d.vy * dt
          d.mesh.position.z += d.vz * dt

          const wx = entity.pos.x + d.mesh.position.x
          const wz = entity.pos.z + d.mesh.position.z
          const groundY = slimeBurstRef.world.getElevationAt(wx, wz)
          const floorY = groundY - entity.pos.y + 0.04
          if (floorY >= d.mesh.position.y) {
            d.mesh.position.y = floorY
            d.vy = Math.abs(d.vy) * 0.32
            d.vx *= 0.62
            d.vz *= 0.62
          }
          d.mesh.scale.setScalar(Math.max(0.2, 1 - d.life / d.maxLife))
        }
      }

      if (cameraHead) {
        if (style === 'scientist') {
          const world = engine.inject(WorldService)
          const player = world.getEntity('player')
          const rotY = Number(entity.meta.rotY ?? 0)
          let targetYaw = Math.sin(elapsed * 0.9 + phase) * 0.35

          if (player && player.isAlive.value) {
            const dx = player.pos.x - entity.pos.x
            const dz = player.pos.z - entity.pos.z
            const dist = Math.hypot(dx, dz)
            if (dist < 18 && dist > 0.1) {
              // Локальный угол на игрока относительно корпуса учёного, ограниченный анатомией шеи (±1.35 рад)
              const worldAngle = Math.atan2(dx, dz)
              let relAngle = worldAngle - rotY
              while (relAngle > Math.PI) relAngle -= Math.PI * 2
              while (relAngle < -Math.PI) relAngle += Math.PI * 2
              targetYaw = Math.max(-1.35, Math.min(1.35, relAngle))
            }
          }

          cameraHead.rotation.y += (targetYaw - cameraHead.rotation.y) * Math.min(1, dt * 6)
        } else {
          cameraHead.rotation.y = Math.sin(elapsed * 1.3 + phase) * 0.65
        }
      }
      if (lampRef) {
        const isAlarm = entity.state.value === 'alarm'
        const baseColor = isAlarm ? 0xf97316 : 0xe0f2fe
        const blink = lampRef.flicker
          ? Math.sin(elapsed * 23 + phase) * Math.sin(elapsed * 7.3 + phase) > -0.25
          : true
        const alarmPulse = isAlarm ? 0.55 + Math.sin(elapsed * 8) * 0.45 : 1
        lampRef.tubeMat.color.setHex(blink ? baseColor : 0x1e293b)
        lampRef.poolMat.color.setHex(baseColor)
        lampRef.poolMat.opacity = blink ? (isAlarm ? 0.24 * alarmPulse : 0.13) : 0.02
      }
    },
  }
}
