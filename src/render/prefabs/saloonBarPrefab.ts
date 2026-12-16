import * as THREE from 'three'
import { WorldService } from '../../core/WorldService'
import type { PrefabBuilder } from './types'

export const buildSaloonBarPrefab: PrefabBuilder = (entity, engine) => {
  const world = engine.inject(WorldService)
  const root = new THREE.Group()

  const woodDarkMat = new THREE.MeshLambertMaterial({ color: 0x451a03 })
  const woodCounterMat = new THREE.MeshLambertMaterial({ color: 0x78350f })
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xd97706 })
  const shirtMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  const vestMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d })
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x292524 })
  const bottleGreenMat = new THREE.MeshBasicMaterial({ color: 0x10b981 })
  const bottleAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b })

  const disposables: Array<{ dispose: () => void }> = [
    woodDarkMat,
    woodCounterMat,
    brassMat,
    shirtMat,
    vestMat,
    skinMat,
    hairMat,
    bottleGreenMat,
    bottleAmberMat,
  ]

  const w = entity.size.x || 5.5
  const d = entity.size.z || 1.2

  // 1. Деревянная барная стойка, столешница и латунная подножка
  const baseGeo = new THREE.BoxGeometry(w, 1.05, d)
  const topGeo = new THREE.BoxGeometry(w + 0.24, 0.12, d + 0.28)
  const railGeo = new THREE.CylinderGeometry(0.035, 0.035, w + 0.1, 8)
  railGeo.rotateZ(Math.PI / 2)
  disposables.push(baseGeo, topGeo, railGeo)

  const baseMesh = new THREE.Mesh(baseGeo, woodDarkMat)
  baseMesh.position.y = 0.525

  const topMesh = new THREE.Mesh(topGeo, woodCounterMat)
  topMesh.position.y = 1.11

  const brassRail = new THREE.Mesh(railGeo, brassMat)
  brassRail.position.set(0, 0.22, d * 0.5 + 0.18)

  root.add(baseMesh, topMesh, brassRail)

  // 2. Бутылки и кружки на стойке
  const bottleGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.34, 8)
  const neckGeo = new THREE.CylinderGeometry(0.025, 0.04, 0.14, 8)
  disposables.push(bottleGeo, neckGeo)

  const bottleOffsets = [-w * 0.32, -w * 0.15, w * 0.18, w * 0.35]
  bottleOffsets.forEach((bx, idx) => {
    const mat = idx % 2 === 0 ? bottleGreenMat : bottleAmberMat
    const bBody = new THREE.Mesh(bottleGeo, mat)
    bBody.position.set(bx, 1.34, 0.15)
    const bNeck = new THREE.Mesh(neckGeo, mat)
    bNeck.position.set(bx, 1.56, 0.15)
    root.add(bBody, bNeck)
  })

  // 3. Бармен за стойкой (в белой рубашке, тёмной жилетке и с усами)
  const bartenderGroup = new THREE.Group()
  bartenderGroup.position.set(0, 0, -d * 0.5 - 0.55)
  root.add(bartenderGroup)

  const torsoGeo = new THREE.BoxGeometry(0.58, 0.68, 0.34)
  const vestGeo = new THREE.BoxGeometry(0.6, 0.52, 0.36)
  const headGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34)
  const hairGeo = new THREE.BoxGeometry(0.36, 0.1, 0.36)
  const mustacheGeo = new THREE.BoxGeometry(0.24, 0.05, 0.05)
  const armGeo = new THREE.BoxGeometry(0.16, 0.44, 0.16)
  disposables.push(torsoGeo, vestGeo, headGeo, hairGeo, mustacheGeo, armGeo)

  const torso = new THREE.Mesh(torsoGeo, shirtMat)
  torso.position.y = 0.95
  const vest = new THREE.Mesh(vestGeo, vestMat)
  vest.position.y = 0.98

  const head = new THREE.Mesh(headGeo, skinMat)
  head.position.y = 1.48
  const hair = new THREE.Mesh(hairGeo, hairMat)
  hair.position.set(0, 1.65, -0.02)
  const mustache = new THREE.Mesh(mustacheGeo, hairMat)
  mustache.position.set(0, 1.41, 0.18)

  const leftArm = new THREE.Mesh(armGeo, shirtMat)
  leftArm.position.set(-0.38, 0.95, 0.12)
  leftArm.rotation.x = -0.5

  const rightArm = new THREE.Mesh(armGeo, shirtMat)
  rightArm.position.set(0.38, 0.95, 0.18)
  rightArm.rotation.x = -0.85

  bartenderGroup.add(torso, vest, head, hair, mustache, leftArm, rightArm)

  // 4. Деревянные бочки по краям стойки и барные табуреты перед ней
  const barrelGeo = new THREE.CylinderGeometry(0.36, 0.34, 0.82, 12)
  const stoolSeatGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12)
  const stoolLegGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.68, 8)
  disposables.push(barrelGeo, stoolSeatGeo, stoolLegGeo)

  for (const bx of [-w * 0.5 - 0.55, w * 0.5 + 0.55]) {
    const barrel = new THREE.Mesh(barrelGeo, woodCounterMat)
    barrel.position.set(bx, 0.41, -0.2)
    root.add(barrel)
  }

  for (const sx of [-w * 0.28, w * 0.28]) {
    const seat = new THREE.Mesh(stoolSeatGeo, woodCounterMat)
    seat.position.set(sx, 0.7, d * 0.5 + 0.65)
    const leg = new THREE.Mesh(stoolLegGeo, woodDarkMat)
    leg.position.set(sx, 0.34, d * 0.5 + 0.65)
    root.add(seat, leg)
  }

  const disposeBindings = [
    engine.effect(() => {
      root.visible = entity.isAlive.value && entity.isActive.value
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
      // Бармен протирает стойку и поворачивается к игроку, когда тот подходит к бару
      rightArm.rotation.z = Math.sin(elapsed * 4.5) * 0.25
      bartenderGroup.position.y = Math.sin(elapsed * 2.5) * 0.02

      const player = world.getEntity('player')
      if (player && player.isAlive.value) {
        const dx = player.pos.x - (entity.pos.x + bartenderGroup.position.x)
        const dz = player.pos.z - (entity.pos.z + bartenderGroup.position.z)
        if (Math.hypot(dx, dz) < 9) {
          const targetYaw = Math.atan2(dx, dz)
          let diff = targetYaw - bartenderGroup.rotation.y
          while (diff > Math.PI) diff -= Math.PI * 2
          while (-Math.PI > diff) diff += Math.PI * 2
          bartenderGroup.rotation.y += diff * Math.min(1, dt * 6)
        }
      }
    },
  }
}
