import { describe, expect, it } from 'vitest'
import { createStrokeCycle, gradeFor, type StrokeBurst } from './strokeCycle'
import type { PoseFrame } from './poseScoring'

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

const swingFrame = (t: number): PoseFrame => {
  const pose = basePose()
  const up = t < 0.5 ? t * 2 : (1 - t) * 2
  pose[13] = point(0.38, 0.48 - up * 0.32)
  pose[15] = point(0.36, 0.64 - up * 0.62)
  pose[14] = point(0.62, 0.5 + up * 0.1)
  pose[16] = point(0.58, 0.68 + up * 0.08)
  return pose
}

const run = (frames: PoseFrame[]) => {
  const cycle = createStrokeCycle()
  let burst: StrokeBurst | null = null
  for (const frame of frames) {
    burst = cycle.step('freestyle', frame) ?? burst
  }
  return burst
}

describe('stroke cycle', () => {
  it('maps scores to fighting-game grades', () => {
    expect(gradeFor(92)).toBe('S')
    expect(gradeFor(80)).toBe('A')
    expect(gradeFor(65)).toBe('B')
    expect(gradeFor(40)).toBe('C')
  })

  it('stays quiet when the body is still', () => {
    const still = Array.from({ length: 12 }, () => basePose())
    expect(run(still)).toBeNull()
  })

  it('fires one burst after a full arm swing', () => {
    const frames = [
      ...Array.from({ length: 14 }, (_, i) => swingFrame(i / 13)),
      ...Array.from({ length: 4 }, () => basePose()),
    ]
    const burst = run(frames)
    expect(burst).not.toBeNull()
    expect(burst!.score).toBeGreaterThan(50)
    expect(burst!.cue.length).toBeGreaterThan(4)
    expect(['S', 'A', 'B', 'C']).toContain(burst!.grade)
  })

  it('does not double-fire on the same swing', () => {
    const cycle = createStrokeCycle()
    const frames = [
      ...Array.from({ length: 14 }, (_, i) => swingFrame(i / 13)),
      ...Array.from({ length: 4 }, () => basePose()),
    ]
    let hits = 0
    for (const frame of frames) {
      if (cycle.step('freestyle', frame)) hits += 1
    }
    expect(hits).toBe(1)
  })
})
