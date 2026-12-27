import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildIncubatorPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const style = String(entity.meta.propStyle ?? 'brood-cocoon')
  const bioColor = entity.color || 0x84cc16

  const darkSteelMat = new THREE.MeshLambertMaterial({ color: 0x0d1512 })
  const chitinMat = new THREE.MeshLambertMaterial({
    color: 0x1b2b1e,
    emissive: 0x365314,
    emissiveIntensity: 0.16,
  })
  const veinMat = new THREE.MeshLambertMaterial({
    color: 0x65a30d,
    emissive: 0x84cc16,
    emissiveIntensity: 0.42,
  })
  const glowMat = new THREE.MeshBasicMaterial({ color: bioColor })
  const amberGlowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  const membraneMat = new THREE.MeshBasicMaterial({
    color: bioColor,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  const disposables: Array<{ dispose: () => void }> = [
    darkSteelMat,
    chitinMat,
    veinMat,
    glowMat,
    amberGlowMat,
    membraneMat,
  ]

  let pulseTarget: THREE.Object3D | null = null
  let rotorTarget: THREE.Group | null = null
  let hitFlashTimer = 0
  let prevHp = entity.hp.value

  if (style === 'bio-ceiling') {
    // Потолок Инкубатора: тёмные фермы, светящиеся споровые жилы-магистрали и свисающие био-коконы
    const len = entity.size.x || 56
    const h = entity.size.y || 7.6
    const w = entity.size.z || 38

    const slabGeo = new THREE.BoxGeometry(len, 0.28, w)
    const slab = new THREE.Mesh(slabGeo, darkSteelMat)
    slab.position.set(0, h, 0)
    rig.add(slab)

    const beamGeo = new THREE.BoxGeometry(0.38, 0.56, w)
    const veinPipeGeo = new THREE.CylinderGeometry(0.16, 0.2, len - 1, 8)
    veinPipeGeo.rotateZ(Math.PI / 2)
    const lampGeo = new THREE.BoxGeometry(2.4, 0.14, 0.36)
    const sacGeo = new THREE.SphereGeometry(0.38, 10, 8)
    sacGeo.scale(0.85, 1.45, 0.85)

    disposables.push(slabGeo, beamGeo, veinPipeGeo, lampGeo, sacGeo)

    const step = 6.8
    const count = Math.max(2, Math.floor(len / step))
    const startX = -((count - 1) * step) * 0.5

    for (let i = 0; count > i; i++) {
      const bx = startX + i * step
      const beam = new THREE.Mesh(beamGeo, chitinMat)
      beam.position.set(bx, h - 0.36, 0)
      rig.add(beam)

      for (const lz of [-w * 0.25, w * 0.25]) {
        const lamp = new THREE.Mesh(lampGeo, glowMat)
        lamp.position.set(bx + step * 0.32, h - 0.58, lz)
        rig.add(lamp)
      }

      // Свисающие с балок светящиеся споровые мешки
      for (const sz of [-w * 0.35, 0, w * 0.35]) {
        const sac = new THREE.Mesh(sacGeo, veinMat)
        sac.position.set(bx + (sz >= 0 ? 0.3 : -0.3), h - 0.95, sz)
        sac.scale.setScalar(0.8 + ((i + Math.abs(Math.round(sz))) % 3) * 0.22)
        rig.add(sac)
      }
    }

    for (const pz of [-w * 0.3, -w * 0.1, w * 0.1, w * 0.3]) {
      const pipe = new THREE.Mesh(veinPipeGeo, veinMat)
      pipe.position.set(0, h - 0.52, pz)
      rig.add(pipe)
    }
  } else if (style === 'brood-cocoon') {
    // Пульсирующий био-кокон с хитиновым основанием и светящимся зародышем внутри
    const h = entity.size.y || 3.2
    const r = Math.min(entity.size.x || 1.9, entity.size.z || 1.9) * 0.5

    const baseGeo = new THREE.CylinderGeometry(r * 1.05, r * 1.25, 0.5, 12)
    const base = new THREE.Mesh(baseGeo, chitinMat)
    base.position.y = 0.25

    const shellGeo = new THREE.SphereGeometry(r * 0.95, 14, 12)
    shellGeo.scale(1, (h - 0.4) / (r * 1.9), 1)
    const shell = new THREE.Mesh(shellGeo, membraneMat)
    shell.position.y = h * 0.52

    const coreGeo = new THREE.DodecahedronGeometry(r * 0.48, 1)
    const core = new THREE.Mesh(coreGeo, veinMat)
    core.scale.set(0.85, 1.55, 0.85)
    core.position.y = h * 0.5
    pulseTarget = core

    const ribGeo = new THREE.TorusGeometry(r * 0.92, 0.055, 7, 16)
    ribGeo.rotateX(Math.PI / 2)
    disposables.push(baseGeo, shellGeo, coreGeo, ribGeo)

    for (const ry of [h * 0.26, h * 0.52, h * 0.78]) {
      const rib = new THREE.Mesh(ribGeo, chitinMat)
      rib.position.y = ry
      rib.scale.setScalar(ry === h * 0.52 ? 1.02 : 0.84)
      rig.add(rib)
    }

    rig.add(base, shell, core)
  } else if (style === 'mutagen-pump') {
    // Разрушаемый питающий био-насос мутагена с колбой, турбиной и маяком
    const h = entity.size.y || 3.5

    const plinthGeo = new THREE.BoxGeometry(2.1, 0.55, 2.1)
    const plinth = new THREE.Mesh(plinthGeo, darkSteelMat)
    plinth.position.y = 0.275

    const tankGeo = new THREE.CylinderGeometry(0.68, 0.74, h - 1.1, 14)
    const tank = new THREE.Mesh(tankGeo, membraneMat)
    tank.position.y = h * 0.5

    const coreGeo = new THREE.CylinderGeometry(0.34, 0.38, h - 1.2, 12)
    const core = new THREE.Mesh(coreGeo, glowMat)
    core.position.y = h * 0.5
    pulseTarget = core

    const capGeo = new THREE.CylinderGeometry(0.92, 1.05, 0.5, 12)
    const cap = new THREE.Mesh(capGeo, chitinMat)
    cap.position.y = h - 0.25

    const beaconGeo = new THREE.SphereGeometry(0.24, 10, 10)
    const beacon = new THREE.Mesh(beaconGeo, amberGlowMat)
    beacon.position.y = h + 0.14

    rotorTarget = new THREE.Group()
    rotorTarget.position.y = h * 0.5
    const bladeGeo = new THREE.BoxGeometry(1.72, 0.14, 0.22)
    const b1 = new THREE.Mesh(bladeGeo, chitinMat)
    const b2 = new THREE.Mesh(bladeGeo, chitinMat)
    b2.rotation.y = Math.PI / 2
    rotorTarget.add(b1, b2)

    disposables.push(plinthGeo, tankGeo, coreGeo, capGeo, beaconGeo, bladeGeo)
    rig.add(plinth, tank, core, cap, beacon, rotorTarget)
  }

  const disposeBindings = [
    engine.effect(() => {
      const hp = entity.hp.value
      if (prevHp > hp && entity.isActive.value) {
        hitFlashTimer = 0.09
      }
      prevHp = hp
    }),
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      for (const item of disposables) item.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame:
      pulseTarget || rotorTarget
        ? (dt, elapsed) => {
            if (hitFlashTimer > 0) {
              hitFlashTimer = Math.max(0, hitFlashTimer - dt)
              veinMat.emissiveIntensity = 0.42 + (hitFlashTimer / 0.09) * 0.85
            } else {
              veinMat.emissiveIntensity = 0.42
            }
            if (rotorTarget) {
              rotorTarget.rotation.y = elapsed * 3.1
            }
            if (pulseTarget) {
              const s = 1 + Math.sin(elapsed * 4.2) * 0.09
              pulseTarget.scale.set(s, 1, s)
            }
          }
        : undefined,
  }
}
