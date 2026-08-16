import { describe, expect, it } from 'vitest'
import { angle, metersFromScore, scorePose, type PoseFrame } from './poseScoring'

const point = (x: number, y: number) => ({ x, y, z: 0, visibility: 1 })

const basePose = (): PoseFrame => {
  const pose = Array.from({ length: 33 }, () => point(0.5, 0.5))
  pose[11] = point(0.4, 0.32)
  pose[12] = point(0.6, 0.32)
  pose[13] = point(0.35, 0.48)
  pose[14] = point(0.65, 0.48)
  pose[15] = point(0.32, 0.64)
  pose[16] = point(0.68, 0.64)
  pose[23] = point(0.44, 0.62)
  pose[24] = point(0.56, 0.62)
  pose[25] = point(0.44, 0.78)
  pose[26] = point(0.56, 0.78)
  pose[27] = point(0.44, 0.95)
  pose[28] = point(0.56, 0.95)
  return pose
}

describe('pose scoring', () => {
  it('calculates a right angle', () => {
    expect(angle(point(0, 1), point(0, 0), point(1, 0))).toBeCloseTo(90)
  })

  it('rewards alternating freestyle arms', () => {
    const pose = basePose()
    pose[13] = point(0.39, 0.18)
    pose[15] = point(0.4, 0.02)
    pose[14] = point(0.62, 0.5)
    pose[16] = point(0.58, 0.68)
    const result = scorePose('freestyle', pose)
    expect(result.score).toBeGreaterThan(58)
    expect(result.detected).toBe('자유형')
  })

  it('recognizes symmetric butterfly reach', () => {
    const pose = basePose()
    pose[13] = point(0.38, 0.18)
    pose[14] = point(0.62, 0.18)
    pose[15] = point(0.4, 0.02)
    pose[16] = point(0.6, 0.02)
    const result = scorePose('butterfly', pose)
    expect(result.score).toBeGreaterThan(70)
    expect(result.detected).toBe('접영')
  })

  it('returns a safe empty result when no person is visible', () => {
    expect(scorePose('freestyle')).toMatchObject({ score: 0, detected: '대기 중' })
  })
})

describe('stroke to meters', () => {
  it('gives 2.5m for a perfect stroke and 25m after ten', () => {
    expect(metersFromScore(100)).toBe(2.5)
    expect(metersFromScore(80)).toBe(2)
    expect(metersFromScore(0)).toBe(0)
    expect(10 * metersFromScore(100)).toBe(25)
  })
})
