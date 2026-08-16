import { useEffect, useRef, type RefObject } from 'react'
import { Camera, LoaderCircle, ScanLine } from 'lucide-react'
import type { CameraStatus, LivePose } from '../hooks/useCameraPose'
import { bindStream } from '../hooks/useCameraPose'
import {
  compositePerson,
  coverFit,
  drawDemoAthlete,
  drawPoolBackdrop,
  getPoolImage,
  type SegMask,
} from '../lib/poolBackdrop'
import type { StrokeBurst as Burst } from '../lib/strokeCycle'
import type { Stroke } from '../lib/strokes'
import { StrokeBurst } from './StrokeBurst'

type Props = {
  stream: MediaStream | null
  cameraStatus: CameraStatus
  pose: LivePose
  stroke: Stroke
  onStartCamera: () => void
  maskRef?: RefObject<SegMask | null>
  preview?: boolean
  charging?: boolean
  burst?: Burst | null
}

const CONNECTIONS = [
  [0, 2], [2, 7], [0, 5], [5, 8],
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
] as const

const JOINTS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]
const WRISTS = [15, 16] as const

type Trail = { x: number; y: number }[]

const drawSkeleton = (
  ctx: CanvasRenderingContext2D,
  pose: LivePose,
  video: HTMLVideoElement | null,
  width: number,
  height: number,
  charging: boolean,
  trails: [Trail, Trail],
) => {
  if (!pose.landmarks || pose.landmarks.length < 29) return
  const srcW = video?.videoWidth || 4
  const srcH = video?.videoHeight || 3
  const fit = coverFit(srcW, srcH, width, height)
  const at = (index: number) => ({
    x: fit.ox + (1 - pose.landmarks![index].x) * fit.drawW,
    y: fit.oy + pose.landmarks![index].y * fit.drawH,
    vis: pose.landmarks![index].visibility ?? 0,
  })

  const bone = charging || pose.score > 75 ? '#ffcf33' : '#7af0ff'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  for (const [start, end] of CONNECTIONS) {
    const a = at(start)
    const b = at(end)
    const vis = Math.min(a.vis, b.vis)
    if (vis < 0.16) continue
    ctx.globalAlpha = 0.35 + vis * 0.65
    ctx.lineWidth = 9
    ctx.strokeStyle = bone
    ctx.shadowColor = bone
    ctx.shadowBlur = 18
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }

  const left = at(15)
  const right = at(16)
  if (left.vis > 0.16) {
    trails[0].push({ x: left.x, y: left.y })
    if (trails[0].length > 10) trails[0].shift()
  }
  if (right.vis > 0.16) {
    trails[1].push({ x: right.x, y: right.y })
    if (trails[1].length > 10) trails[1].shift()
  }

  ctx.shadowBlur = 0
  for (const trail of trails) {
    if (trail.length < 2) continue
    ctx.strokeStyle = 'rgba(255, 207, 51, .55)'
    ctx.lineWidth = 5
    ctx.beginPath()
    trail.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y)
      else ctx.lineTo(point.x, point.y)
    })
    ctx.stroke()
  }

  ctx.shadowBlur = 0
  for (const index of JOINTS) {
    const point = at(index)
    if (point.vis < 0.16) continue
    const wrist = index === 15 || index === 16
    ctx.globalAlpha = 0.45 + point.vis * 0.55
    ctx.fillStyle = wrist ? '#ffcf33' : '#effdff'
    ctx.shadowColor = wrist ? '#ffcf33' : '#51dcff'
    ctx.shadowBlur = wrist ? 22 : 10
    ctx.beginPath()
    ctx.arc(point.x, point.y, wrist ? 11 : 7, 0, Math.PI * 2)
    ctx.fill()
  }

  if (charging) {
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(255, 207, 51, .85)'
    ctx.lineWidth = 3
    for (const index of WRISTS) {
      const point = at(index)
      if (point.vis < 0.16) continue
      ctx.globalAlpha = 0.9
      ctx.beginPath()
      ctx.arc(point.x, point.y, 22, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  ctx.globalAlpha = 1
  ctx.shadowBlur = 0
}

export function CameraStage({
  stream,
  cameraStatus,
  pose,
  stroke,
  onStartCamera,
  maskRef,
  preview = false,
  charging = false,
  burst = null,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const poseRef = useRef(pose)
  const chargingRef = useRef(charging)
  const trailsRef = useRef<[Trail, Trail]>([[], []])
  poseRef.current = pose
  chargingRef.current = charging

  useEffect(() => bindStream(videoRef.current, stream), [stream])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    const tick = (now: number) => {
      const box = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      const pixelW = Math.max(1, Math.round(box.width * dpr))
      const pixelH = Math.max(1, Math.round(box.height * dpr))
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW
        canvas.height = pixelH
      }
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        frame = requestAnimationFrame(tick)
        return
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const width = box.width
      const height = box.height
      const time = reduced ? 0 : now / 1000
      drawPoolBackdrop(ctx, width, height, time, getPoolImage())

      const video = videoRef.current
      const mask = maskRef?.current
      const live = poseRef.current
      if (video && video.readyState >= 2 && mask) {
        compositePerson(ctx, video, mask, width, height)
        drawSkeleton(ctx, live, video, width, height, chargingRef.current, trailsRef.current)
      } else if (video && video.readyState >= 2 && stream) {
        drawSkeleton(ctx, live, video, width, height, chargingRef.current, trailsRef.current)
      } else if (preview) {
        drawDemoAthlete(ctx, width, height, time)
      } else {
        trailsRef.current = [[], []]
      }

      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [stream, preview, maskRef])

  const loading = cameraStatus === 'requesting' || pose.aiStatus === 'loading'

  return (
    <div className="camera-stage">
      <video ref={videoRef} className="camera-video" muted playsInline aria-label="내 카메라 화면" />
      <canvas ref={canvasRef} className="pool-canvas" aria-hidden="true" />
      {!stream && !preview && (
        <div className="camera-empty">
          <div className="scan-orb"><ScanLine size={34} /></div>
          <p className="eyebrow">ON-DEVICE POSE COACH</p>
          <h2>카메라가 켜지면<br />이 물 앞에 섭니다</h2>
          <p>줌처럼 방 대신 수영장이 깔립니다. 영상은 이 브라우저 안에서만 처리됩니다.</p>
          <button className="primary-button" onClick={onStartCamera} disabled={loading}>
            {loading ? <LoaderCircle className="spin" size={19} /> : <Camera size={19} />}
            {cameraStatus === 'denied' ? '권한 다시 요청하기' : '카메라 켜기'}
          </button>
        </div>
      )}
      {(stream || preview) && (
        <>
          <div className="live-badge"><span /> LIVE · {preview ? '미리보기' : pose.aiStatus === 'ready' ? 'AI 추적 중' : pose.aiStatus === 'error' ? '모델 재시도' : 'AI 준비 중'}</div>
          <div className="stroke-watermark">{stroke.english}</div>
          <div className={`detected-chip ${charging ? 'is-charging' : pose.landmarks ? 'is-locked' : ''}`}>
            {charging ? '스트로크 읽는 중' : pose.landmarks ? '몸 추적 중' : '동작 감지'}
            <strong>{charging ? '휘젓는 중' : pose.detected}</strong>
          </div>
          {!burst && (
            <div className={`swing-prompt ${charging ? 'is-charging' : ''}`}>
              {charging ? (
                <>
                  <small>KEEP GOING</small>
                  <strong>끝까지 휘저어 주세요</strong>
                </>
              ) : (
                <>
                  <small>TIP</small>
                  <ol className="swing-steps" aria-label="연습 과정">
                    {stroke.process.map((step, index) => (
                      <li key={step}>
                        <span className="swing-step-n">{index + 1}</span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>
          )}
          <StrokeBurst burst={burst} metrics={stroke.metrics} />
        </>
      )}
    </div>
  )
}
