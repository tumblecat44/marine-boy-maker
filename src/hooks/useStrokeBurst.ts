import { useEffect, useRef, useState } from 'react'
import { createStrokeCycle, type StrokeBurst } from '../lib/strokeCycle'
import type { StrokeId } from '../lib/strokes'
import type { LivePose } from './useCameraPose'

const DEMO_BURST: StrokeBurst = {
  id: 1,
  score: 87,
  grade: 'A',
  title: '좋은 스트로크',
  cue: '오른팔을 귀 옆까지 더 길게 뻗어보세요',
  detected: '자유형 캐치',
  metrics: [78, 84, 71],
}

export function useStrokeBurst(stroke: StrokeId, pose: LivePose, preview = false) {
  const cycleRef = useRef(createStrokeCycle())
  const [burst, setBurst] = useState<StrokeBurst | null>(null)
  const [lastBurst, setLastBurst] = useState<StrokeBurst | null>(null)
  const [charging, setCharging] = useState(false)

  useEffect(() => {
    cycleRef.current.reset()
  }, [stroke])

  useEffect(() => {
    if (preview) {
      const timeout = window.setTimeout(() => {
        setBurst(DEMO_BURST)
        setLastBurst(DEMO_BURST)
      }, 480)
      return () => window.clearTimeout(timeout)
    }

    const next = cycleRef.current.step(stroke, pose.landmarks)
    setCharging(cycleRef.current.charging())
    if (!next) return
    setBurst(next)
    setLastBurst(next)
  }, [pose, preview, stroke])

  return { burst, lastBurst, charging }
}
