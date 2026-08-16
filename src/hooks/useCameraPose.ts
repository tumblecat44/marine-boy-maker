import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import {
  FilesetResolver,
  ImageSegmenter,
  PoseLandmarker,
  type ImageSegmenterResult,
} from '@mediapipe/tasks-vision'
import type { StrokeId } from '../lib/strokes'
import type { SegMask } from '../lib/poolBackdrop'
import { scorePose, type PoseFrame, type PoseScore } from '../lib/poseScoring'

export type CameraStatus = 'idle' | 'requesting' | 'ready' | 'denied' | 'error'
export type AiStatus = 'idle' | 'loading' | 'ready' | 'error'

export type LivePose = PoseScore & {
  landmarks?: PoseFrame
  aiStatus: AiStatus
}

const EMPTY_POSE: LivePose = {
  score: 0,
  cue: '카메라를 켜면 코칭이 시작됩니다',
  detected: '대기 중',
  metrics: [0, 0, 0],
  aiStatus: 'idle',
}

const LOCAL_WASM = '/mediapipe/wasm'
const LOCAL_POSE = '/mediapipe/pose_landmarker_lite.task'
const LOCAL_SELFIE = '/mediapipe/selfie_segmenter_landscape.tflite'

type VisionTasks = {
  landmarker: PoseLandmarker | null
  segmenter: ImageSegmenter | null
}

let tasksPromise: Promise<VisionTasks> | null = null

const withDelegate = async <T>(
  make: (delegate: 'GPU' | 'CPU') => Promise<T>,
) => {
  try {
    return await make('GPU')
  } catch {
    return make('CPU')
  }
}

const loadVision = () => FilesetResolver.forVisionTasks(LOCAL_WASM)

const createLandmarker = (vision: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>) =>
  withDelegate((delegate) =>
    PoseLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: LOCAL_POSE, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.38,
      minPosePresenceConfidence: 0.32,
      minTrackingConfidence: 0.32,
      outputSegmentationMasks: false,
    }),
  )

const createSegmenter = (vision: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>) =>
  withDelegate((delegate) =>
    ImageSegmenter.createFromOptions(vision, {
      baseOptions: { modelAssetPath: LOCAL_SELFIE, delegate },
      runningMode: 'VIDEO',
      outputCategoryMask: false,
      outputConfidenceMasks: true,
    }),
  )

const createTasks = async (): Promise<VisionTasks> => {
  const vision = await loadVision()
  const [landmarker, segmenter] = await Promise.all([
    createLandmarker(vision).catch(() => null),
    createSegmenter(vision).catch(() => null),
  ])
  if (!landmarker && !segmenter) throw new Error('vision tasks failed')
  return { landmarker, segmenter }
}

const getTasks = () => {
  if (!tasksPromise) tasksPromise = createTasks()
  return tasksPromise
}

export const copyPersonMask = (result: ImageSegmenterResult): SegMask | null => {
  const confidence = result.confidenceMasks
  if (confidence && confidence.length > 0) {
    const person = confidence.length > 1 ? confidence[1] : confidence[0]
    const mask = {
      data: Float32Array.from(person.getAsFloat32Array()),
      width: person.width,
      height: person.height,
    }
    result.close()
    return mask
  }
  const category = result.categoryMask
  if (!category) {
    result.close()
    return null
  }
  const raw = category.getAsUint8Array()
  const data = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i++) data[i] = raw[i] > 0 ? 1 : 0
  const mask = { data, width: category.width, height: category.height }
  result.close()
  return mask
}

export const bindStream = (video: HTMLVideoElement | null, stream: MediaStream | null) => {
  if (!video || !stream || video.srcObject === stream) return
  video.srcObject = stream
  void video.play().catch(() => undefined)
}

export function useCameraPose(stroke: StrokeId, videoRef: RefObject<HTMLVideoElement | null>) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle')
  const [pose, setPose] = useState<LivePose>(EMPTY_POSE)
  const strokeRef = useRef(stroke)
  const previousFrameRef = useRef<PoseFrame | undefined>(undefined)
  const maskRef = useRef<SegMask | null>(null)

  useEffect(() => {
    strokeRef.current = stroke
    previousFrameRef.current = undefined
  }, [stroke])

  useEffect(() => {
    void getTasks().catch(() => undefined)
  }, [])

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('error')
      setPose((current) => ({ ...current, cue: '이 브라우저는 카메라 연결을 지원하지 않습니다' }))
      return
    }
    setCameraStatus('requesting')
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 },
        },
        audio: false,
      })
      setPose((current) => ({ ...current, aiStatus: 'loading', cue: 'AI 코치가 몸의 기준점을 익히는 중입니다' }))
      setStream(nextStream)
      setCameraStatus('ready')
    } catch (error) {
      const denied = error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')
      setCameraStatus(denied ? 'denied' : 'error')
      setPose((current) => ({
        ...current,
        cue: denied ? '주소창의 카메라 권한을 허용한 뒤 다시 눌러주세요' : '카메라를 연결하지 못했습니다',
      }))
    }
  }, [])

  useEffect(() => {
    bindStream(videoRef.current, stream)
  }, [stream, videoRef])

  useEffect(() => {
    if (!stream) return
    let cancelled = false
    let animationFrame = 0
    let lastPose = 0
    let lastMask = 0
    const run = async () => {
      try {
        const tasks = await getTasks()
        if (cancelled) return
        if (tasks.landmarker) {
          setPose((current) => ({ ...current, aiStatus: 'ready' }))
        } else {
          setPose((current) => ({
            ...current,
            aiStatus: 'error',
            cue: 'AI 모델을 불러오지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해주세요',
          }))
        }
        const render = (now: number) => {
          if (cancelled) return
          const video = videoRef.current
          if (video && video.readyState >= 2) {
            if (tasks.segmenter && now - lastMask > 50) {
              lastMask = now
              try {
                tasks.segmenter.segmentForVideo(video, now, (result) => {
                  if (!cancelled) maskRef.current = copyPersonMask(result)
                })
              } catch {
                /* keep last mask if this frame's timestamp is rejected */
              }
            }
            if (tasks.landmarker && now - lastPose > 72) {
              lastPose = now
              tasks.landmarker.detectForVideo(video, now, (result) => {
                if (cancelled) return
                const landmarks = result.landmarks[0] as PoseFrame | undefined
                const next = scorePose(strokeRef.current, landmarks, previousFrameRef.current)
                previousFrameRef.current = landmarks
                setPose((current) => ({
                  ...next,
                  score: landmarks && current.landmarks
                    ? Math.round(current.score * 0.72 + next.score * 0.28)
                    : next.score,
                  landmarks,
                  aiStatus: 'ready',
                }))
              })
            }
          }
          animationFrame = requestAnimationFrame(render)
        }
        animationFrame = requestAnimationFrame(render)
      } catch {
        if (!cancelled) {
          tasksPromise = null
          setPose((current) => ({
            ...current,
            aiStatus: 'error',
            cue: 'AI 모델을 불러오지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해주세요',
          }))
        }
      }
    }

    void run()
    return () => {
      cancelled = true
      cancelAnimationFrame(animationFrame)
    }
  }, [stream, videoRef])

  useEffect(() => () => {
    stream?.getTracks().forEach((track) => track.stop())
  }, [stream])

  return { stream, cameraStatus, pose, startCamera, maskRef }
}
