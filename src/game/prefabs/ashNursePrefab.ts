import * as THREE from 'three'
import { WorldService } from '~/engine/core/WorldService'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

interface DropletState {
  mesh: THREE.Mesh
  active: boolean
  vx: number
  vy: number
  vz: number
}

export const buildAshNursePrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()
  const bodyGroup = new THREE.Group()
  root.add(bodyGroup)

  const coatMat = new THREE.MeshLambertMaterial({
    color: entity.color || 0xd6d3d1,
    emissive: 0xfef2f2,
    emissiveIntensity: 0,
  })
  const skinMat = new THREE.MeshLambertMaterial({
    color: 0xa8a29e,
    emissive: 0xfecaca,
    emissiveIntensity: 0,
  })
  const stainMat = new THREE.MeshLambertMaterial({ color: 0x7f1d1d })
  const weaponMat = new THREE.MeshLambertMaterial({ color: 0x475569 })
  const capBandMat = new THREE.MeshBasicMaterial({ color: 0x991b1b })

  const disposables: Array<{ dispose: () => void }> = [
    coatMat,
    skinMat,
    stainMat,
    weaponMat,
    capBandMat,
  ]

  // 1. Ноги
  const legGeo = new THREE.BoxGeometry(0.14, 0.62, 0.16)
  disposables.push(legGeo)

  const leftLeg = new THREE.Mesh(legGeo, skinMat)
  leftLeg.position.set(-0.12, 0.31, 0)
  const rightLeg = new THREE.Mesh(legGeo, skinMat)
  rightLeg.position.set(0.12, 0.31, 0)
  bodyGroup.add(leftLeg, rightLeg)

  // 2. Приталенный грязно-белый медицинский халат со следами крови
  const skirtGeo = new THREE.BoxGeometry(0.46, 0.56, 0.3)
  const torsoGeo = new THREE.BoxGeometry(0.42, 0.54, 0.26)
  const stainGeo = new THREE.BoxGeometry(0.24, 0.28, 0.28)
  disposables.push(skirtGeo, torsoGeo, stainGeo)

  const skirt = new THREE.Mesh(skirtGeo, coatMat)
  skirt.position.y = 0.72

  const torso = new THREE.Mesh(torsoGeo, coatMat)
  torso.position.y = 1.18

  const stain = new THREE.Mesh(stainGeo, stainMat)
  stain.position.set(0.06, 0.96, 0.01)

  bodyGroup.add(skirt, torso, stain)

  // 3. Безликая голова в медсестринском чепце, наклоненная набок
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 1.62, 0.04)
  headGroup.rotation.z = 0.38 // Характерный жуткий наклон головы

  const headGeo = new THREE.BoxGeometry(0.28, 0.3, 0.28)
  const capGeo = new THREE.BoxGeometry(0.3, 0.12, 0.22)
  const crossGeo = new THREE.BoxGeometry(0.1, 0.06, 0.03)
  disposables.push(headGeo, capGeo, crossGeo)

  const headMesh = new THREE.Mesh(headGeo, skinMat)
  const capMesh = new THREE.Mesh(capGeo, coatMat)
  capMesh.position.set(0, 0.19, -0.02)
  const capCross = new THREE.Mesh(crossGeo, capBandMat)
  capCross.position.set(0, 0.19, 0.1)

  headGroup.add(headMesh, capMesh, capCross)
  bodyGroup.add(headGroup)

  // 4. Руки и ржавая труба / скальпель (вдоль +Z)
  const armGeo = new THREE.BoxGeometry(0.12, 0.48, 0.12)
  const pipeGeo = new THREE.CylinderGeometry(0.025, 0.03, 0.72, 6)
  pipeGeo.rotateX(Math.PI / 2)
  disposables.push(armGeo, pipeGeo)

  const leftArm = new THREE.Mesh(armGeo, skinMat)
  leftArm.position.set(-0.28, 1.16, 0.12)
  leftArm.rotation.x = -0.45

  const rightArmGroup = new THREE.Group()
  rightArmGroup.position.set(0.28, 1.28, 0.06)

  const rightArm = new THREE.Mesh(armGeo, skinMat)
  rightArm.position.set(0, -0.2, 0.1)
  rightArm.rotation.x = -0.65

  const weapon = new THREE.Mesh(pipeGeo, weaponMat)
  weapon.position.set(0, -0.34, 0.45)

  rightArmGroup.add(rightArm, weapon)
  bodyGroup.add(leftArm, rightArmGroup)

  // 5. Пул брызг и луж крови на асфальте
  const DROPLET_POOL = 16
  const PUDDLE_POOL = 24
  const splashGeo = new THREE.SphereGeometry(0.055, 6, 6)
  const puddleGeo = new THREE.CircleGeometry(0.18, 10)
  puddleGeo.rotateX(-Math.PI / 2)
  const splashMat = new THREE.MeshBasicMaterial({ color: 0x991b1b })
  // const puddleMat = new THREE.MeshBasicMaterial({
  //   color: 0x7f1d1d,
  //   transparent: true,
  //   opacity: 0.85,
  //   depthWrite: false,
  // })
  const puddleMat = new THREE.MeshBasicMaterial({
    color: 0x7f1d1d, // (или 0x84cc16 для Хаундая)
    transparent: false,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  disposables.push(splashGeo, puddleGeo, splashMat, puddleMat)

  const droplets: DropletState[] = []
  for (let i = 0; DROPLET_POOL > i; i++) {
    const mesh = new THREE.Mesh(splashGeo, splashMat)
    mesh.visible = false
    root.add(mesh)
    droplets.push({ mesh, active: false, vx: 0, vy: 0, vz: 0 })
  }

  const puddles: THREE.Mesh[] = []
  for (let i = 0; PUDDLE_POOL > i; i++) {
    const mesh = new THREE.Mesh(puddleGeo, puddleMat)
    mesh.visible = false
    puddles.push(mesh)
  }

  let dropCursor = 0
  let puddleCursor = 0

  const spawnSplash = (count: number, power: number) => {
    for (let i = 0; count > i; i++) {
      const slot = droplets[dropCursor]
      dropCursor = (dropCursor + 1) % DROPLET_POOL
      slot.active = true
      slot.mesh.visible = true
      slot.mesh.position.set((Math.random() - 0.5) * 0.25, 1.05, (Math.random() - 0.5) * 0.25)
      const spread = (Math.random() - 0.5) * 1.5
      slot.vx = (entity.lastHitDir.x - entity.lastHitDir.z * spread) * power
      slot.vz = (entity.lastHitDir.z + entity.lastHitDir.x * spread) * power
      slot.vy = 2.1 + Math.random() * power
    }
  }

  let prevHp = entity.hp.value
  let hasDied = false
  let hitFlashTimer = 0
  const phaseOffset = (entity.pos.x + entity.pos.z) * 0.8
  const aggroRange = Number(entity.meta.aggroRange ?? 18)

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        const isFatal = 0 >= hp
        hitFlashTimer = 0.085
        spawnSplash(isFatal ? 14 : 5, isFatal ? 4.4 : 3.0)
        if (isFatal) hasDied = true
      }
      prevHp = hp
    }),
    engine.effect(() => {
      const alive = entity.isAlive.value
      const active = entity.isActive.value
      if (alive && hasDied) {
        hasDied = false
        for (const p of puddles) p.visible = false
      }
      bodyGroup.visible = alive
      const hasActive = droplets.some((d) => d.active) || puddles.some((p) => p.visible)
      root.visible = active && (alive || hasDied || hasActive)
    }),
    () => {
      for (const p of puddles) {
        p.parent?.remove(p)
      }
      for (const item of disposables) item.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: (dt, elapsed) => {
      for (const d of droplets) {
        if (!d.active) continue
        d.vy -= 15 * dt
        d.mesh.position.x += d.vx * dt
        d.mesh.position.y += d.vy * dt
        d.mesh.position.z += d.vz * dt
        if (0.02 >= d.mesh.position.y) {
          const p = puddles[puddleCursor]
          puddleCursor = (puddleCursor + 1) % PUDDLE_POOL
          const host = root.parent ?? root
          if (p.parent !== host) host.add(p)
          const isWorldHost = host !== root

          p.visible = true
          p.position.set(
            isWorldHost ? root.position.x + d.mesh.position.x : d.mesh.position.x,
            0.015 + (puddleCursor % 5) * 0.001,
            isWorldHost ? root.position.z + d.mesh.position.z : d.mesh.position.z
          )
          p.scale.setScalar(0.8 + Math.random() * 1.1)
          d.active = false
          d.mesh.visible = false
        }
      }

      if (!entity.isAlive.value) return

      if (hitFlashTimer > 0) {
        hitFlashTimer = Math.max(0, hitFlashTimer - dt)
        coatMat.emissiveIntensity = (hitFlashTimer / 0.085) * 0.75
      } else {
        coatMat.emissiveIntensity = 0
      }

      // Судорожные подёргивания головы в стиле Сайлент-Хилл
      const twitch = Math.sin(elapsed * 26 + phaseOffset) > 0.85 ? (Math.random() - 0.5) * 0.45 : 0
      headGroup.rotation.z = 0.38 + twitch
      headGroup.rotation.y = twitch * 0.8

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - entity.pos.x
        const dz = player.pos.z - entity.pos.z
        const dist = Math.hypot(dx, dz)

        if (aggroRange >= dist && dist > 0.1) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bodyGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          bodyGroup.rotation.y += diff * Math.min(1, dt * 9)

          // Дёрганый шаг и замах трубой вблизи
          const t = elapsed * 14 + phaseOffset
          leftLeg.rotation.x = Math.sin(t) * 0.65
          rightLeg.rotation.x = -Math.sin(t) * 0.65
          rightArmGroup.rotation.x = 1.8 >= dist ? Math.sin(elapsed * 18) * 0.75 : -0.2
          return
        }
      }

      // В покое — стоит неподвижно и только мелко подрагивает головой
      leftLeg.rotation.x = 0
      rightLeg.rotation.x = 0
      rightArmGroup.rotation.x = 0
    },
  }
}
