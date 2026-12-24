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
    // Наросты инопланетной биоплесени на стенах и полу со светящимися спорами
    const w = entity.size.x || 1.6
    const h = entity.size.y || 1.4
    const nodeGeo = new THREE.DodecahedronGeometry(0.45, 0)
    const sporeGeo = new THREE.SphereGeometry(0.11, 8, 8)
    disposables.push(nodeGeo, sporeGeo)

    const count = Math.max(4, Math.round((w + h) * 2.5))
    for (let i = 0; count > i; i++) {
      const k = i / count
      const node = new THREE.Mesh(nodeGeo, moldMat)
      const scale = 0.55 + ((i * 37) % 10) * 0.09
      node.scale.set(scale * 1.2, scale, scale)
      node.position.set(
        Math.sin(i * 2.4 + phase) * (w * 0.42),
        0.2 + k * Math.max(0.3, h - 0.3),
        Math.cos(i * 1.9 + phase) * 0.32
      )
      root.add(node)

      if (i % 2 === 0) {
        const spore = new THREE.Mesh(sporeGeo, sporeMat)
        spore.position.set(
          node.position.x + 0.18,
          node.position.y + 0.15,
          node.position.z + 0.22
        )
        root.add(spore)
      }
    }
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
  } else if (style === 'alien-mold') {
    // Ярко-зелёная радиоактивная аура вокруг плесени
    const radRadius = Math.max(1.8, (entity.size.x || 1.6) * 0.65)
    const radDiscGeo = new THREE.CircleGeometry(radRadius, 28)
    radDiscGeo.rotateX(-Math.PI / 2)
    const radRingGeo = new THREE.RingGeometry(radRadius - 0.1, radRadius, 28)
    radRingGeo.rotateX(-Math.PI / 2)

    const radDiscMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
    const radRingMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    })
    disposables.push(radDiscGeo, radRingGeo, radDiscMat, radRingMat)

    const radDisc = new THREE.Mesh(radDiscGeo, radDiscMat)
    radDisc.position.y = 0.018
    const radRing = new THREE.Mesh(radRingGeo, radRingMat)
    radRing.position.y = 0.024
    root.add(radDisc, radRing)

    } else if (style === 'scientist') {
    // Учёный в белом халате и очках сидит в командном кресле перед пультом и поворачивает голову к игроку
    const world = engine.inject(WorldService)
    const rotY = Number(entity.meta.rotY ?? 0)
    const sciGroup = new THREE.Group()
    sciGroup.rotation.y = rotY
    root.add(sciGroup)

    // --- 1. Командное кресло (крестовина, газлифт, сиденье, спинка, подлокотники) ---
    const chairBaseGeo = new THREE.CylinderGeometry(0.36, 0.42, 0.08, 12)
    const chairStemGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8)
    const seatGeo = new THREE.BoxGeometry(0.66, 0.1, 0.62)
    const backrestGeo = new THREE.BoxGeometry(0.62, 0.86, 0.12)
    const armrestGeo = new THREE.BoxGeometry(0.08, 0.06, 0.48)
    const armrestPostGeo = new THREE.BoxGeometry(0.06, 0.24, 0.06)

    const chairDarkMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
    const chairTrimMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
    disposables.push(
      chairBaseGeo,
      chairStemGeo,
      seatGeo,
      backrestGeo,
      armrestGeo,
      armrestPostGeo,
      chairDarkMat,
      chairTrimMat
    )

    const chairBase = new THREE.Mesh(chairBaseGeo, metalMat)
    chairBase.position.set(0, 0.04, -0.06)
    const chairStem = new THREE.Mesh(chairStemGeo, metalMat)
    chairStem.position.set(0, 0.26, -0.06)
    const seat = new THREE.Mesh(seatGeo, chairDarkMat)
    seat.position.set(0, 0.5, -0.04)

    const backrest = new THREE.Mesh(backrestGeo, chairDarkMat)
    backrest.position.set(0, 0.96, -0.32)
    backrest.rotation.x = -0.12

    // Неоновая окантовка спинки кресла
    const backrestTrim = new THREE.Mesh(backrestGeo, chairTrimMat)
    backrestTrim.scale.set(1.03, 1.02, 0.4)
    backrestTrim.position.set(0, 0.96, -0.35)
    backrestTrim.rotation.x = -0.12

    for (const side of [-0.34, 0.34]) {
      const post = new THREE.Mesh(armrestPostGeo, metalMat)
      post.position.set(side, 0.64, -0.06)
      const pad = new THREE.Mesh(armrestGeo, chairDarkMat)
      pad.position.set(side, 0.77, -0.02)
      sciGroup.add(post, pad)
    }

    sciGroup.add(chairBase, chairStem, seat, backrest, backrestTrim)

    // --- 2. Сидящий учёный ---
    const thighGeo = new THREE.BoxGeometry(0.18, 0.16, 0.44)
    const shinGeo = new THREE.BoxGeometry(0.17, 0.48, 0.18)
    const shoeGeo = new THREE.BoxGeometry(0.18, 0.1, 0.26)
    const coatBodyGeo = new THREE.BoxGeometry(0.5, 0.76, 0.28)
    const headGeo = new THREE.BoxGeometry(0.28, 0.3, 0.28)
    const hairGeo = new THREE.BoxGeometry(0.3, 0.09, 0.3)
    const glassesGeo = new THREE.BoxGeometry(0.26, 0.065, 0.04)
    const upperArmGeo = new THREE.BoxGeometry(0.13, 0.34, 0.14)
    const forearmGeo = new THREE.BoxGeometry(0.12, 0.12, 0.34)
    const tabletGeo = new THREE.BoxGeometry(0.28, 0.025, 0.2)
    const tabletScreenGeo = new THREE.BoxGeometry(0.22, 0.01, 0.14)

    const hairMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
    const glassesMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    disposables.push(
      thighGeo,
      shinGeo,
      shoeGeo,
      coatBodyGeo,
      headGeo,
      hairGeo,
      glassesGeo,
      upperArmGeo,
      forearmGeo,
      tabletGeo,
      tabletScreenGeo,
      hairMat,
      glassesMat
    )

    // Согнутые в коленях ноги и ботинки на полу
    for (const lx of [-0.13, 0.13]) {
      const thigh = new THREE.Mesh(thighGeo, metalMat)
      thigh.position.set(lx, 0.6, 0.16)
      const shin = new THREE.Mesh(shinGeo, metalMat)
      shin.position.set(lx, 0.28, 0.34)
      const shoe = new THREE.Mesh(shoeGeo, chairDarkMat)
      shoe.position.set(lx, 0.05, 0.38)
      sciGroup.add(thigh, shin, shoe)
    }

    // Торс в белом халате (сидит на сиденье на высоте y = 0.55..1.31)
    const torso = new THREE.Mesh(coatBodyGeo, coatMat)
    torso.position.set(0, 0.93, -0.08)
    torso.rotation.x = 0.06

    const badge = new THREE.Mesh(tabletScreenGeo, glassesMat)
    badge.rotation.x = Math.PI / 2
    badge.scale.set(0.45, 1, 0.55)
    badge.position.set(0.14, 1.12, 0.07)

    // Плечи и предплечья с планшетом перед собой
    for (const ax of [-0.31, 0.31]) {
      const upperArm = new THREE.Mesh(upperArmGeo, coatMat)
      upperArm.position.set(ax, 1.04, -0.02)
      upperArm.rotation.x = -0.35
      const forearm = new THREE.Mesh(forearmGeo, coatMat)
      forearm.position.set(ax * 0.85, 0.88, 0.2)
      forearm.rotation.y = ax > 0 ? -0.25 : 0.25
      sciGroup.add(upperArm, forearm)
    }

    const tablet = new THREE.Mesh(tabletGeo, metalMat)
    tablet.position.set(0, 0.89, 0.36)
    tablet.rotation.x = 0.32
    const tabletScreen = new THREE.Mesh(tabletScreenGeo, glassesMat)
    tabletScreen.position.set(0, 0.908, 0.36)
    tabletScreen.rotation.x = 0.32

    // Поворотная голова на уровне шеи (y = 1.32) для живого слежения за игроком
    const headPivot = new THREE.Group()
    headPivot.position.set(0, 1.32, -0.05)

    const head = new THREE.Mesh(headGeo, skinMat)
    head.position.set(0, 0.15, 0)
    const hair = new THREE.Mesh(hairGeo, hairMat)
    hair.position.set(0, 0.3, -0.01)
    const glasses = new THREE.Mesh(glassesGeo, glassesMat)
    glasses.position.set(0, 0.17, 0.145)

    headPivot.add(head, hair, glasses)
    sciGroup.add(torso, badge, tablet, tabletScreen, headPivot)

    // Сохраняем ссылку на шарнир шеи для плавного поворота к игроку в onFrame
    cameraHead = headPivot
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
