import { useRef, useState } from 'react'
import { BookOpen, Gamepad2, LockKeyhole, Waves } from 'lucide-react'
import { FunZone } from './components/FunZone'
import { LearningZone } from './components/LearningZone'
import { useCameraPose, type LivePose } from './hooks/useCameraPose'
import type { StrokeId } from './lib/strokes'

type Zone = 'learn' | 'fun'

const DEMO_POSE: LivePose = {
  score: 82,
  cue: '오른팔을 귀 옆까지 더 길게 뻗어보세요',
  detected: '자유형 캐치',
  metrics: [78, 84, 71],
  aiStatus: 'ready',
}

function App() {
  const gauntlet = new URLSearchParams(window.location.search).get('gauntlet')
  const learnPreview = gauntlet === 'learn'
  const [zone, setZone] = useState<Zone>(() => (
    gauntlet && gauntlet !== 'learn' ? 'fun' : 'learn'
  ))
  const [stroke, setStroke] = useState<StrokeId>('freestyle')
  const analysisVideoRef = useRef<HTMLVideoElement>(null)
  const { stream, cameraStatus, pose, startCamera, maskRef } = useCameraPose(stroke, analysisVideoRef)
  const livePose = learnPreview ? { ...DEMO_POSE, landmarks: pose.landmarks } : pose

  return (
    <div className="app-shell">
      <video ref={analysisVideoRef} className="analysis-video" muted playsInline aria-hidden="true" />
      <header className="site-header">
        <button className="brand" onClick={() => setZone('learn')} aria-label="Marine Boy Maker home">
          <span className="brand-icon"><Waves size={22} /></span>
          <span>MARINE BOY <b>MAKER</b><small>SWIM WITHOUT WATER</small></span>
        </button>
        <nav className="zone-nav" aria-label="서비스 구역">
          <button className={zone === 'learn' ? 'active' : ''} onClick={() => setZone('learn')}>
            <BookOpen size={17} /><span>학습존</span><small>LEARN</small>
          </button>
          <button className={zone === 'fun' ? 'active' : ''} onClick={() => setZone('fun')}>
            <Gamepad2 size={18} /><span>꿀잼존</span><small>RACE</small>
          </button>
        </nav>
        <div className="local-badge"><LockKeyhole size={14} /><span>100% LOCAL</span></div>
      </header>

      {zone === 'learn' ? (
        <LearningZone
          selectedStroke={stroke}
          onStrokeChange={setStroke}
          stream={stream}
          cameraStatus={cameraStatus}
          pose={livePose}
          onStartCamera={startCamera}
          onEnterGame={() => setZone('fun')}
          maskRef={maskRef}
          preview={learnPreview}
        />
      ) : (
        <FunZone
          selectedStroke={stroke}
          onStrokeChange={setStroke}
          stream={stream}
          videoRef={analysisVideoRef}
          cameraStatus={cameraStatus}
          pose={pose}
          onStartCamera={startCamera}
        />
      )}

      <footer>
        <span>MARINE BOY MAKER · MVP 01</span>
        <p>카메라 기반 동작 피드백은 전문 코치의 진단이나 의료 조언을 대신하지 않습니다.</p>
      </footer>
    </div>
  )
}

export default App
