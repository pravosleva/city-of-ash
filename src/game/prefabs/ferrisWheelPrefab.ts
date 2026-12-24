import * as THREE from 'three'
import type { PrefabBuilder } from '../../engine/render/prefabs/types'

export const buildFerrisWheelPrefab: PrefabBuilder = (entity, engine) => {
  const root = new THREE.Group()
  const neonColor = entity.color || 0x38bdf8

  const steelMat = new THREE.MeshLambertMaterial({ color: 0x1e293b })
  const darkBaseMat = new THREE.MeshLambertMaterial({ color: 0x0f172a })
  const rimNeonMat = new THREE.MeshBasicMaterial({ color: neonColor })
  const hubAccentMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  const cabinHullMat = new THREE.MeshLambertMaterial({ color: 0x334155 })
  const cabinWindowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a })

  const disposables: Array<{ dispose: () => void }> = [
    steelMat,
    darkBaseMat,
    rimNeonMat,
    hubAccentMat,
    cabinHullMat,
    cabinWindowMat,
  ]

  const rig = new THREE.Group()
  rig.rotation.y = Number(entity.meta.rotY ?? 0)
  root.add(rig)

  const radius = Number(entity.meta.wheelRadius ?? 8.5)
  const hubHeight = radius + 2.4
  const wheelHalfDepth = 0.72
  const cabinCount = 12

  // 1. Бетонный подиум-основание и посадочная платформа
  const baseGeo = new THREE.BoxGeometry(radius * 1.35, 0.45, 4.4)
  const baseMesh = new THREE.Mesh(baseGeo, darkBaseMat)
  baseMesh.position.y = 0.225
  rig.add(baseMesh)
  disposables.push(baseGeo)

  // 2. Четыре мощные А-образные опоры (спереди и сзади колеса)
  const legLength = Math.hypot(hubHeight - 0.3, radius * 0.52)
  const legAngle = Math.atan2(radius * 0.52, hubHeight - 0.3)
  const legGeo = new THREE.BoxGeometry(0.34, legLength, 0.34)
  disposables.push(legGeo)

  for (const zSide of [-1.25, 1.25]) {
    for (const xSign of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, steelMat)
      leg.position.set(xSign * radius * 0.26, hubHeight * 0.5 + 0.15, zSide)
      leg.rotation.z = xSign * legAngle
      rig.add(leg)
    }
  }

  // Центральная ось колеса
  const axleGeo = new THREE.CylinderGeometry(0.32, 0.32, 3.1, 16)
  axleGeo.rotateX(Math.PI / 2)
  const axle = new THREE.Mesh(axleGeo, steelMat)
  axle.position.y = hubHeight
  rig.add(axle)
  disposables.push(axleGeo)

  // 3. Вращающееся колесо: два неоновых обода, центральные диски, спицы и 12 кабинок
  const wheelGroup = new THREE.Group()
  wheelGroup.position.y = hubHeight
  rig.add(wheelGroup)

  const outerRimGeo = new THREE.TorusGeometry(radius, 0.14, 10, 48)
  const innerRimGeo = new THREE.TorusGeometry(radius * 0.62, 0.09, 8, 36)
  const hubDiscGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.22, 20)
  hubDiscGeo.rotateX(Math.PI / 2)
  const spokeGeo = new THREE.CylinderGeometry(0.055, 0.055, radius * 2, 6)
  const crossBarGeo = new THREE.CylinderGeometry(0.06, 0.06, wheelHalfDepth * 2, 8)
  crossBarGeo.rotateX(Math.PI / 2)
  disposables.push(outerRimGeo, innerRimGeo, hubDiscGeo, spokeGeo, crossBarGeo)

  for (const zOffset of [-wheelHalfDepth, wheelHalfDepth]) {
    const outerRim = new THREE.Mesh(outerRimGeo, rimNeonMat)
    outerRim.position.z = zOffset

    const innerRim = new THREE.Mesh(innerRimGeo, hubAccentMat)
    innerRim.position.z = zOffset

    const hubDisc = new THREE.Mesh(hubDiscGeo, hubAccentMat)
    hubDisc.position.z = zOffset

    wheelGroup.add(outerRim, innerRim, hubDisc)

    for (let i = 0; 6 > i; i++) {
      const spoke = new THREE.Mesh(spokeGeo, steelMat)
      spoke.position.z = zOffset
      spoke.rotation.z = (i * Math.PI) / 6
      wheelGroup.add(spoke)
    }
  }

  // 4. 12 пассажирских кабинок со светящимися окнами (всегда висят вертикально вниз)
  const cabinRoofGeo = new THREE.BoxGeometry(1.18, 0.16, 1.05)
  const cabinBodyGeo = new THREE.BoxGeometry(1.06, 0.85, 0.92)
  const cabinWinGeo = new THREE.BoxGeometry(1.1, 0.42, 0.96)
  const hangerGeo = new THREE.BoxGeometry(0.08, 0.45, 0.08)
  disposables.push(cabinRoofGeo, cabinBodyGeo, cabinWinGeo, hangerGeo)

  const cabinPivots: THREE.Group[] = []

  for (let i = 0; cabinCount > i; i++) {
    const angle = (i / cabinCount) * Math.PI * 2
    const cx = Math.cos(angle) * radius
    const cy = Math.sin(angle) * radius

    const crossBar = new THREE.Mesh(crossBarGeo, steelMat)
    crossBar.position.set(cx, cy, 0)
    wheelGroup.add(crossBar)

    const pivot = new THREE.Group()
    pivot.position.set(cx, cy, 0)

    const hanger = new THREE.Mesh(hangerGeo, steelMat)
    hanger.position.y = -0.22

    const cabinBody = new THREE.Mesh(cabinBodyGeo, cabinHullMat)
    cabinBody.position.y = -0.78

    const cabinWin = new THREE.Mesh(cabinWinGeo, cabinWindowMat)
    cabinWin.position.y = -0.72

    const cabinRoof = new THREE.Mesh(cabinRoofGeo, rimNeonMat)
    cabinRoof.position.y = -0.36

    pivot.add(hanger, cabinBody, cabinWin, cabinRoof)
    wheelGroup.add(pivot)
    cabinPivots.push(pivot)
  }

  const spinSpeed = Number(entity.meta.spinSpeed ?? 0.24)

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
      wheelGroup.rotation.z += dt * spinSpeed

      // Компенсируем вращение колеса, чтобы все 12 кабинок оставались строго горизонтальными
      for (const pivot of cabinPivots) {
        pivot.rotation.z = -wheelGroup.rotation.z + Math.sin(elapsed * 2.2) * 0.03
      }
    },
  }
}
