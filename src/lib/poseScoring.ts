import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import type { StrokeId } from './strokes'

type Point = Pick<NormalizedLandmark, 'x' | 'y' | 'z' | 'visibility'>

export type PoseFrame = Point[]

export type PoseScore = {
  score: number
  cue: string
  detected: string
  metrics: [number, number, number]
}

const L = {
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const pct = (value: number) => Math.round(clamp(value) * 100)
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export const angle = (a: Point, b: Point, c: Point) => {
  const ab = { x: a.x - b.x, y: a.y - b.y }
  const cb = { x: c.x - b.x, y: c.y - b.y }
  const denominator = Math.hypot(ab.x, ab.y) * Math.hypot(cb.x, cb.y)
  if (!denominator) return 0
  const cosine = clamp((ab.x * cb.x + ab.y * cb.y) / denominator, -1, 1)
  return (Math.acos(cosine) * 180) / Math.PI
}

const visibility = (frame: PoseFrame) => {
  const keys = Object.values(L)
  return keys.reduce((sum, index) => sum + (frame[index]?.visibility ?? 0), 0) / keys.length
}

export const RACE_METERS = 25
export const METERS_PER_PERFECT_STROKE = 2.5

export const metersFromScore = (score: number) =>
  Math.round((Math.min(100, Math.max(0, score)) / 100) * METERS_PER_PERFECT_STROKE * 100) / 100

export const progressFromMeters = (meters: number) => Math.min(1, Math.max(0, meters / RACE_METERS))

export const features = (frame: PoseFrame, previous?: PoseFrame) => {
  const ls = frame[L.leftShoulder]
  const rs = frame[L.rightShoulder]
  const le = frame[L.leftElbow]
  const re = frame[L.rightElbow]
  const lw = frame[L.leftWrist]
  const rw = frame[L.rightWrist]
  const lh = frame[L.leftHip]
  const rh = frame[L.rightHip]
  const lk = frame[L.leftKnee]
  const rk = frame[L.rightKnee]
  const la = frame[L.leftAnkle]
  const ra = frame[L.rightAnkle]
  const shoulderY = (ls.y + rs.y) / 2
  const hipY = (lh.y + rh.y) / 2
  const torso = Math.max(0.12, Math.abs(hipY - shoulderY))
  const shoulderWidth = Math.max(0.12, distance(ls, rs))
  const leftReach = clamp((shoulderY - lw.y) / (torso * 1.8) + 0.5)
  const rightReach = clamp((shoulderY - rw.y) / (torso * 1.8) + 0.5)
  const reachDifference = clamp(Math.abs(lw.y - rw.y) / (torso * 2))
  const symmetry = 1 - clamp((Math.abs(lw.y - rw.y) + Math.abs(le.y - re.y)) / (torso * 2.2))
  const handGap = distance(lw, rw) / shoulderWidth
  const elbowWidth = distance(le, re) / shoulderWidth
  const leftElbowStraight = clamp((angle(ls, le, lw) - 90) / 80)
  const rightElbowStraight = clamp((angle(rs, re, rw) - 90) / 80)
  const leftKneeBent = clamp((165 - angle(lh, lk, la)) / 85)
  const rightKneeBent = clamp((165 - angle(rh, rk, ra)) / 85)
  const shoulderHipOffset = Math.abs((ls.x + rs.x) / 2 - (lh.x + rh.x) / 2) / torso
  let wristMotion = 0
  if (previous?.[L.leftWrist] && previous?.[L.rightWrist]) {
    wristMotion = clamp(
      (distance(lw, previous[L.leftWrist]) + distance(rw, previous[L.rightWrist])) / (torso * 0.8),
    )
  }

  return {
    leftReach,
    rightReach,
    reachDifference,
    symmetry,
    handGap,
    elbowWidth,
    armLength: (leftElbowStraight + rightElbowStraight) / 2,
    kneeBend: (leftKneeBent + rightKneeBent) / 2,
    bodyCenter: 1 - clamp(shoulderHipOffset),
    wristMotion,
    handsForward: clamp(1.3 - handGap),
    bothReach: (leftReach + rightReach) / 2,
  }
}

export const readMotion = (frame: PoseFrame, previous?: PoseFrame) => {
  const f = features(frame, previous)
  return {
    wristMotion: f.wristMotion,
    reachSpread: f.reachDifference,
    bothReach: f.bothReach,
    leftReach: f.leftReach,
    rightReach: f.rightReach,
    kneeBend: f.kneeBend,
  }
}

export const scorePose = (stroke: StrokeId, frame?: PoseFrame, previous?: PoseFrame): PoseScore => {
  if (!frame || frame.length < 29 || visibility(frame) < 0.45) {
    return { score: 0, cue: '전신이 보이게 두 걸음 뒤로 가세요', detected: '대기 중', metrics: [0, 0, 0] }
  }

  const f = features(frame, previous)
  let values: [number, number, number]
  let cue: string
  let detected: string

  if (stroke === 'butterfly') {
    values = [f.symmetry, f.bothReach, clamp(f.wristMotion * 0.7 + f.armLength * 0.3)]
    cue = f.symmetry < 0.58 ? '양손 높이를 맞춰보세요' : f.bothReach < 0.55 ? '손끝을 귀 옆까지 올리세요' : '좋아요, 가슴부터 부드럽게 눌러보세요'
    detected = f.symmetry > 0.68 && f.bothReach > 0.55 ? '접영' : '대칭 팔 동작'
  } else if (stroke === 'breaststroke') {
    const elbowSet = clamp(1 - Math.abs(f.elbowWidth - 1.45) / 1.2)
    values = [f.handsForward, elbowSet, clamp(f.symmetry * 0.65 + f.wristMotion * 0.35)]
    cue = f.handsForward < 0.55 ? '두 손을 가슴 앞에서 모으세요' : elbowSet < 0.55 ? '팔꿈치를 어깨보다 살짝 넓게 여세요' : '좋아요, 모은 손을 앞으로 길게 보내세요'
    detected = f.symmetry > 0.62 && f.elbowWidth > 1.05 ? '평영' : '동시 팔 동작'
  } else {
    const alternate = clamp(f.reachDifference * 1.45)
    const rhythm = clamp(alternate * 0.72 + f.wristMotion * 0.28)
    values = [rhythm, f.armLength, f.bodyCenter]
    cue = alternate < 0.44 ? '두 팔을 같은 높이에 두지 말고 번갈아 움직이세요' : f.armLength < 0.55 ? '앞으로 가는 팔꿈치를 더 길게 펴세요' : stroke === 'backstroke' ? '좋아요, 어깨를 작게 번갈아 회전하세요' : '좋아요, 뻗은 팔을 귀 가까이 붙이세요'
    detected = alternate > 0.55 ? (stroke === 'backstroke' ? '배영' : '자유형') : '교차 팔 동작'
  }

  const rawScore = values[0] * 0.4 + values[1] * 0.35 + values[2] * 0.25
  return {
    score: Math.round(25 + rawScore * 75),
    cue,
    detected,
    metrics: values.map(pct) as [number, number, number],
  }
}


