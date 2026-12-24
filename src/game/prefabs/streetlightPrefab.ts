import * as THREE from 'three'
import type { PrefabBuilder } from '~/engine/render/prefabs/types'

export const buildStreetlightPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const lampColor = entity.color || 0x38bdf8
  const isFlickeringLamp = Boolean(entity.meta.flicker)

  const poleMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const bulbMat = new THREE.MeshBasicMaterial({ color: lampColor })
  const beamMat = new THREE.MeshBasicMaterial({
    color: lampColor,
    transparent: true,
    opacity: isFlickeringLamp ? 0.09 : 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const poolMat = new THREE.MeshBasicMaterial({
    color: lampColor,
    transparent: true,
    opacity: isFlickeringLamp ? 0.14 : 0.22,
    depthWrite: false,
  })

  // 1. Основание и вертикальная опора фонаря
  const baseGeo = new THREE.CylinderGeometry(0.16, 0.24, 0.35, 8)
  const base = new THREE.Mesh(baseGeo, poleMat)
  base.position.y = 0.175

  const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 3.8, 8)
  const pole = new THREE.Mesh(poleGeo, poleMat)
  pole.position.y = 1.9

  // 2. Выносная консоль над дорогой
  const armGeo = new THREE.BoxGeometry(1.15, 0.08, 0.12)
  const arm = new THREE.Mesh(armGeo, poleMat)
  arm.position.set(0.5, 3.76, 0)

  const bulbGeo = new THREE.BoxGeometry(0.46, 0.05, 0.16)
  const bulb = new THREE.Mesh(bulbGeo, bulbMat)
  bulb.position.set(0.85, 3.71, 0)

  // 3. Объёмный конус света и световое пятно на асфальте
  const coneGeo = new THREE.ConeGeometry(1.45, 3.68, 16, 1, true)
  const cone = new THREE.Mesh(coneGeo, beamMat)
  cone.position.set(0.85, 1.85, 0)

  const poolGeo = new THREE.CircleGeometry(1.45, 20)
  poolGeo.rotateX(-Math.PI / 2)
  const pool = new THREE.Mesh(poolGeo, poolMat)
  pool.position.set(0.85, 0.015, 0)

  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  rig.add(base, pole, arm, bulb, cone, pool)
  root.add(rig)

  const phaseOffset = Math.abs(entity.pos.x * 1.7 + entity.pos.z * 2.3)

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
    }),
    () => {
      baseGeo.dispose()
      poleGeo.dispose()
      armGeo.dispose()
      bulbGeo.dispose()
      coneGeo.dispose()
      poolGeo.dispose()
      poleMat.dispose()
      bulbMat.dispose()
      beamMat.dispose()
      poolMat.dispose()
    },
  ]

  return {
    root,
    disposeBindings,
    onFrame: isFlickeringLamp
      ? (_dt, elapsed) => {
          // Раз в ~5.5 сек фонарь коротко мигает неисправной лампой
          const cycle = (elapsed + phaseOffset) % 5.5
          const isGlitching = cycle > 4.85 && Math.sin(elapsed * 48) > 0.1
          bulb.visible = !isGlitching
          cone.visible = !isGlitching
          pool.visible = !isGlitching
        }
      : undefined,
  }
}
