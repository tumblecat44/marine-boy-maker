import { describe, expect, it } from 'vitest'
import { applyPersonAlpha, coverFit, featherMask } from './poolBackdrop'

describe('pool backdrop math', () => {
  it('covers a wide destination without letterboxing', () => {
    const fit = coverFit(16, 9, 100, 100)
    expect(fit.drawW).toBeGreaterThanOrEqual(100)
    expect(fit.drawH).toBeGreaterThanOrEqual(100)
  })

  it('feathers the person mask at the edges', () => {
    expect(featherMask(0.1)).toBe(0)
    expect(featherMask(0.9)).toBe(1)
    expect(featherMask(0.48)).toBeGreaterThan(0.4)
    expect(featherMask(0.48)).toBeLessThan(0.6)
  })

  it('cuts background pixels and keeps person color', () => {
    const pixels = new Uint8ClampedArray([
      10, 20, 30, 255,
      200, 180, 160, 255,
      40, 50, 60, 255,
    ])
    applyPersonAlpha(pixels, [0.05, 0.95, 0.48])
    expect(pixels[3]).toBe(0)
    expect(pixels[4]).toBe(200)
    expect(pixels[5]).toBe(180)
    expect(pixels[6]).toBe(160)
    expect(pixels[7]).toBe(255)
    expect(pixels[11]).toBeGreaterThan(80)
    expect(pixels[11]).toBeLessThan(180)
  })
})
