export interface WallBounds {
  posX: number
  posY: number
  posZ: number
  sizeX: number
  sizeY: number
  sizeZ: number
}

export interface ClampedWallSplatter {
  x: number
  y: number
  z: number
  scaleX: number
  scaleY: number
  visible: boolean
}

const BASE_PUDDLE_RADIUS = 0.19

/**
 * Поджимает позицию и масштаб настенного пятна крови так,
 * чтобы оно не свисало над крышей, под полом и за боковыми углами стены.
 */
export function clampWallSplatter(
  hitX: number,
  hitY: number,
  hitZ: number,
  normalX: number,
  normalZ: number,
  scaleX: number,
  scaleY: number,
  wall: WallBounds,
  baseRadius = BASE_PUDDLE_RADIUS
): ClampedWallSplatter {
  const halfX = (wall.sizeX || 1) * 0.5
  const halfZ = (wall.sizeZ || 1) * 0.5
  const minY = wall.posY
  const maxY = wall.posY + (wall.sizeY || 2)

  // Ширина стены вдоль горизонтальной касательной к нормали
  const isNormalX = Math.abs(normalX) >= Math.abs(normalZ)
  const wallCenterH = isNormalX ? wall.posZ : wall.posX
  const wallHalfH = isNormalX ? halfZ : halfX
  const wallMinH = wallCenterH - wallHalfH
  const wallMaxH = wallCenterH + wallHalfH
  const wallSpanH = wallMaxH - wallMinH
  const wallSpanY = maxY - minY

  if (0.08 >= wallSpanH || 0.08 >= wallSpanY) {
    return { x: hitX, y: hitY, z: hitZ, scaleX: 0, scaleY: 0, visible: false }
  }

  let finalScaleX = scaleX
  let finalScaleY = scaleY

  // 1. Ограничиваем диаметр пятна, если оно шире самой стены по горизонтали или высоте
  const maxAllowedRadiusH = wallSpanH * 0.48
  const maxAllowedRadiusY = wallSpanY * 0.48
  if (baseRadius * finalScaleX > maxAllowedRadiusH) {
    finalScaleX = maxAllowedRadiusH / baseRadius
  }
  if (baseRadius * finalScaleY > maxAllowedRadiusY) {
    finalScaleY = maxAllowedRadiusY / baseRadius
  }

  const rH = baseRadius * finalScaleX
  const rY = baseRadius * finalScaleY

  // 2. Сдвигаем центр пятна внутрь границ стены, чтобы края круга не выходили в пустоту
  let posH = isNormalX ? hitZ : hitX
  if (wallMinH + rH > posH) {
    posH = wallMinH + rH
  } else if (posH > wallMaxH - rH) {
    posH = wallMaxH - rH
  }

  let posY = hitY
  if (minY + rY > posY) {
    posY = minY + rY
  } else if (posY > maxY - rY) {
    posY = maxY - rY
  }

  return {
    x: isNormalX ? hitX : posH,
    y: posY,
    z: isNormalX ? posH : hitZ,
    scaleX: finalScaleX,
    scaleY: finalScaleY,
    visible: true,
  }
}
