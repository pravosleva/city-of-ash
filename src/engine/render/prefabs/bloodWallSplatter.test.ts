import { describe, it, expect } from 'vitest'
import { clampWallSplatter, type WallBounds } from './bloodWallSplatter'

describe('clampWallSplatter — защита от выхода настенных пятен за пределы объекта', () => {
  const container: WallBounds = {
    posX: 4.2,
    posY: 0,
    posZ: -3.5,
    sizeX: 1.6,
    sizeY: 2.5,
    sizeZ: 4.8,
  }

  it('не изменяет пятно, попавшее в центр стены контейнера', () => {
    const res = clampWallSplatter(5.015, 1.25, -3.5, 1, 0, 1.2, 1.5, container)
    expect(res.visible).toBe(true)
    expect(res.x).toBeCloseTo(5.015)
    expect(res.y).toBeCloseTo(1.25)
    expect(res.z).toBeCloseTo(-3.5)
    expect(res.scaleX).toBeCloseTo(1.2)
    expect(res.scaleY).toBeCloseTo(1.5)
  })

  it('поджимает пятно вниз, если попадание пришлось у самой крыши контейнера (y = 2.45)', () => {
    // scaleY = 1.5 -> радиус = 0.19 * 1.5 = 0.285; верхняя грань стены y = 2.5 -> центр должен опуститься до 2.215
    const res = clampWallSplatter(5.015, 2.45, -3.5, 1, 0, 1.0, 1.5, container)
    expect(res.visible).toBe(true)
    expect(res.y + 0.19 * res.scaleY).toBeLessThanOrEqual(2.5001)
    expect(res.y).toBeCloseTo(2.215)
  })

  it('поджимает пятно внутрь по горизонтали, если попадание пришлось у торцевого угла контейнера', () => {
    // Границы стены по Z: от -5.9 до -1.1; попадание в z = -1.15 с радиусом 0.19 * 1.4 = 0.266
    const res = clampWallSplatter(5.015, 1.1, -1.15, 1, 0, 1.4, 1.0, container)
    expect(res.visible).toBe(true)
    expect(res.z + 0.19 * res.scaleX).toBeLessThanOrEqual(-1.1 + 0.0001)
    expect(res.z).toBeCloseTo(-1.366)
  })

  it('уменьшает масштаб пятна, если его диаметр превышает высоту или ширину узкой стойки', () => {
    const narrowPillar: WallBounds = {
      posX: 0,
      posY: 0,
      posZ: 0,
      sizeX: 0.4,
      sizeY: 2.0,
      sizeZ: 0.4,
    }
    const res = clampWallSplatter(0.215, 1.0, 0.15, 1, 0, 2.0, 1.0, narrowPillar)
    expect(res.visible).toBe(true)
    expect(0.19 * res.scaleX * 2).toBeLessThanOrEqual(0.4)
  })
})
