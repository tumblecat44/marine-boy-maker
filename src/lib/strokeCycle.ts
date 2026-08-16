import { readMotion, scorePose, type PoseFrame, type PoseScore } from './poseScoring'
import type { StrokeId } from './strokes'

export type StrokeGrade = 'S' | 'A' | 'B' | 'C'

export type StrokeBurst = {
  id: number
  score: number
  grade: StrokeGrade
  title: string
  cue: string
  detected: string
  metrics: [number, number, number]
}

export const gradeFor = (score: number): StrokeGrade => {
  if (score >= 88) return 'S'
  if (score >= 76) return 'A'
  if (score >= 62) return 'B'
  return 'C'
}

export const titleFor = (grade: StrokeGrade) => {
  if (grade === 'S') return '완벽한 한 획'
  if (grade === 'A') return '좋은 스트로크'
  if (grade === 'B') return '거의 됐어요'
  return '다시 한 번'
}

const energyOf = (stroke: StrokeId, frame: PoseFrame, previous?: PoseFrame) => {
  const motion = readMotion(frame, previous)
  if (stroke === 'butterfly' || stroke === 'breaststroke') {
    return motion.wristMotion * 0.7 + motion.bothReach * 0.3
  }
  return motion.wristMotion * 0.75 + motion.reachSpread * 0.25
}

export function createStrokeCycle() {
  let phase: 'idle' | 'charging' = 'idle'
  let frames = 0
  let travel = 0
  let peakEnergy = 0
  let peak: PoseScore | null = null
  let cooldown = 0
  let id = 0
  let previous: PoseFrame | undefined

  const abort = () => {
    phase = 'idle'
    frames = 0
    travel = 0
    peakEnergy = 0
    peak = null
  }

  const reset = () => {
    abort()
    previous = undefined
    cooldown = 0
  }

  const toBurst = (result: PoseScore): StrokeBurst => {
    const grade = gradeFor(result.score)
    return {
      id: ++id,
      score: result.score,
      grade,
      title: titleFor(grade),
      cue: result.cue,
      detected: result.detected,
      metrics: result.metrics,
    }
  }

  return {
    reset,
    charging: () => phase === 'charging',
    step(stroke: StrokeId, frame?: PoseFrame): StrokeBurst | null {
      if (cooldown > 0) cooldown -= 1
      const scored = scorePose(stroke, frame, previous)
      const last = previous
      previous = frame
      if (!frame || scored.score === 0) {
        abort()
        return null
      }

      const energy = energyOf(stroke, frame, last)

      if (phase === 'idle') {
        if (energy > 0.12 && cooldown === 0) {
          phase = 'charging'
          frames = 1
          travel = energy
          peakEnergy = energy
          peak = scored
        }
        return null
      }

      frames += 1
      travel += energy
      if (energy > peakEnergy) peakEnergy = energy
      if (!peak || scored.score >= peak.score) peak = scored

      const settled = energy < 0.12
      const declining = peakEnergy >= 0.24 && energy < Math.max(0.11, peakEnergy * 0.42)
      const enough = frames >= 5 && travel >= 0.7

      if ((declining || settled) && enough && peak) {
        const burst = toBurst(peak)
        abort()
        cooldown = 5
        return burst
      }

      if (frames > 36 && peak && travel >= 0.7) {
        const burst = toBurst(peak)
        abort()
        cooldown = 5
        return burst
      }

      if ((settled && frames >= 10 && !enough) || frames > 48) {
        abort()
      }

      return null
    },
  }
}
