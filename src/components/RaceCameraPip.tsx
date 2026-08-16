import { useEffect, useRef } from 'react'
import type { LivePose } from '../hooks/useCameraPose'
import { bindStream } from '../hooks/useCameraPose'
import { coverFit } from '../lib/poolBackdrop'

type LastStroke = { score: number; meters: number }

type Props = {
  stream: MediaStream
  pose: LivePose
  lastStroke: LastStroke | null
}

const BONES = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
] as const

export function RaceCameraPip({ stream, pose, lastStroke }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const poseRef = useRef(pose)

  useEffect(() => {
    poseRef.current = pose
  }, [pose])

  useEffect(() => bindStream(videoRef.current, stream), [stream])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0
    const tick = () => {
      const box = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const pixelW = Math.max(1, Math.round(box.width * dpr))
      const pixelH = Math.max(1, Math.round(box.height * dpr))
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW
        canvas.height = pixelH
      }
      const ctx = canvas.getContext('2d')
      const video = videoRef.current
      if (ctx && video && video.readyState >= 2) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        const width = box.width
        const height = box.height
        const fit = coverFit(video.videoWidth || 4, video.videoHeight || 3, width, height)
        ctx.save()
        ctx.translate(width, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(video, fit.ox, fit.oy, fit.drawW, fit.drawH)
        ctx.restore()

        const live = poseRef.current
        if (live.landmarks) {
          const at = (index: number) => ({
            x: fit.ox + (1 - live.landmarks![index].x) * fit.drawW,
            y: fit.oy + live.landmarks![index].y * fit.drawH,
            visible: (live.landmarks![index].visibility ?? 0) > 0.48,
          })
          ctx.lineWidth = 3
          ctx.lineCap = 'round'
          ctx.strokeStyle = live.score > 75 ? '#ffcf33' : '#51dcff'
          for (const [start, end] of BONES) {
            const a = at(start)
            const b = at(end)
            if (!a.visible || !b.visible) continue
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
          ctx.fillStyle = '#effdff'
          for (const index of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
            const point = at(index)
            if (!point.visible) continue
            ctx.beginPath()
            ctx.arc(point.x, point.y, 3.6, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <aside className="race-camera-pip" data-testid="race-camera-pip" aria-label="내 카메라와 몸 인식">
      <video ref={videoRef} className="pip-video" muted playsInline aria-hidden="true" />
      <canvas ref={canvasRef} className="pip-canvas" aria-hidden="true" />
      <span className="pip-live">LIVE · 인식</span>
      {lastStroke ? (
        <strong className="pip-score">{lastStroke.score}<small>{lastStroke.meters.toFixed(1)}m</small></strong>
      ) : (
        <span className="pip-hint">영법을 한 번 저으세요</span>
      )}
    </aside>
  )
}
