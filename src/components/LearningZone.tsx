import { useEffect, useState, type RefObject } from 'react'
import { ArrowRight, Check, Info, Play, ShieldCheck, X } from 'lucide-react'
import type { CameraStatus, LivePose } from '../hooks/useCameraPose'
import { useStrokeBurst } from '../hooks/useStrokeBurst'
import type { SegMask } from '../lib/poolBackdrop'
import { exampleMedia, getStroke, STROKES, type StrokeId } from '../lib/strokes'
import { CameraStage } from './CameraStage'

type Props = {
  selectedStroke: StrokeId
  onStrokeChange: (stroke: StrokeId) => void
  stream: MediaStream | null
  cameraStatus: CameraStatus
  pose: LivePose
  onStartCamera: () => void
  onEnterGame: () => void
  maskRef?: RefObject<SegMask | null>
  preview?: boolean
}

function ScoreDial({ score }: { score: number }) {
  const dash = Math.max(0, Math.min(100, score)) * 1.57
  return (
    <div className="score-dial" aria-label={`자세 점수 ${score}점`}>
      <svg viewBox="0 0 120 70" aria-hidden="true">
        <path d="M12 60 A48 48 0 0 1 108 60" pathLength="100" className="dial-track" />
        <path d="M12 60 A48 48 0 0 1 108 60" pathLength="157" className="dial-value" strokeDasharray={`${dash} 157`} />
      </svg>
      <div><strong>{score || '—'}</strong><span>/ 100</span></div>
    </div>
  )
}

export function LearningZone({
  selectedStroke,
  onStrokeChange,
  stream,
  cameraStatus,
  pose,
  onStartCamera,
  onEnterGame,
  maskRef,
  preview = false,
}: Props) {
  const stroke = getStroke(selectedStroke)
  const { burst, lastBurst, charging } = useStrokeBurst(selectedStroke, pose, preview)
  const shownScore = lastBurst?.score ?? 0
  const [exampleOpen, setExampleOpen] = useState(false)
  const example = exampleMedia(selectedStroke)

  useEffect(() => {
    if (!exampleOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExampleOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [exampleOpen])

  return (
    <main className="zone learning-zone">
      <div className="learn-hud">
        <section className="zone-intro">
          <div>
            <p className="eyebrow"><span>01</span> LEARN ZONE</p>
            <h1>한 번 휘저으면<br /><em>점수가 바로 뜹니다.</em></h1>
          </div>
          <p className="intro-copy">팔을 한 바퀴만 돌리면 그 획의 점수와 고칠 점 하나가 게임처럼 뜹니다.</p>
        </section>

        <nav className="stroke-selector" aria-label="연습할 영법 선택">
          {STROKES.map((item) => (
            <button
              key={item.id}
              className={selectedStroke === item.id ? 'active' : ''}
              onClick={() => onStrokeChange(item.id)}
            >
              <span>{item.name}</span>
              <small>{item.english}</small>
              {selectedStroke === item.id && <Check size={15} />}
            </button>
          ))}
        </nav>
      </div>

      <div className="learning-grid">
        <CameraStage
          stream={stream}
          cameraStatus={cameraStatus}
          pose={pose}
          stroke={stroke}
          onStartCamera={onStartCamera}
          maskRef={maskRef}
          preview={preview}
          charging={charging}
          burst={burst}
        />

        <aside className="coach-panel">
          <div className="coach-panel-head">
            <div>
              <span className="panel-kicker">{lastBurst ? 'LAST STROKE' : 'WAIT FOR SWING'}</span>
              <h2>{stroke.name} {lastBurst ? `${lastBurst.grade}등급` : '한 획 채점'}</h2>
            </div>
            <ScoreDial score={shownScore} />
          </div>

          <div className={`coach-cue ${lastBurst && lastBurst.score > 74 ? 'great' : ''} ${charging ? 'is-charging' : ''}`}>
            <span className="cue-pulse" />
            <div>
              <small>{charging ? 'READING' : lastBurst ? lastBurst.title : stream || preview ? 'TIP' : 'READY'}</small>
              <strong>
                {charging
                  ? '이 획이 끝나는 순간 점수가 뜹니다'
                  : lastBurst
                    ? lastBurst.cue
                    : stream || preview
                      ? stroke.process.join(' → ')
                      : pose.cue}
              </strong>
            </div>
          </div>

          <div className="metric-list">
            {stroke.metrics.map((metric, index) => {
              const value = lastBurst?.metrics[index] || 0
              return (
                <div className="metric-row" key={metric}>
                  <div><span>{metric}</span><strong>{value}</strong></div>
                  <div className="metric-track"><span style={{ width: `${value}%` }} /></div>
                </div>
              )
            })}
          </div>

          <div className="drill-card">
            <div className="drill-index">TODAY'S DRILL</div>
            <h3>{stroke.short}</h3>
            <p>{stroke.instruction}</p>
            <div className="setup-note"><Info size={16} /><span>{stroke.setup}</span></div>
            <button type="button" className="example-video-btn" onClick={() => setExampleOpen(true)}>
              <Play size={16} />
              <span>예시 영상 보기</span>
            </button>
          </div>

          <button className="race-teaser" onClick={onEnterGame}>
            <span><small>연습한 영법으로</small><strong>25m 레이스 뛰기</strong></span>
            <ArrowRight size={22} />
          </button>
        </aside>
      </div>

      <div className="safety-strip">
        <ShieldCheck size={18} />
        <span><strong>드라이랜드 안전 규칙</strong> 점프나 달리기는 하지 마세요. 주변 2m를 비우고 미끄럽지 않은 바닥에서 진행합니다.</span>
      </div>

      {exampleOpen && (
        <div className="example-video-overlay" role="presentation" onClick={() => setExampleOpen(false)}>
          <div
            className="example-video-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="example-video-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="example-video-head">
              <div>
                <small>EXAMPLE STROKE</small>
                <h2 id="example-video-title">{stroke.name} 이렇게 합니다</h2>
              </div>
              <button type="button" className="example-video-close" onClick={() => setExampleOpen(false)} aria-label="영상 닫기">
                <X size={18} />
              </button>
            </header>
            <video
              key={stroke.id}
              className="example-video-player"
              src={example.video}
              poster={example.poster}
              autoPlay
              loop
              muted
              playsInline
              controls
            />
          </div>
        </div>
      )}
    </main>
  )
}
