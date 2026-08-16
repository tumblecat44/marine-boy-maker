import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Camera, ChevronRight, CircleHelp, Flag, Gauge, RotateCcw, Trophy, Waves } from 'lucide-react'
import type { CameraStatus, LivePose } from '../hooks/useCameraPose'
import type { StrokeId } from '../lib/strokes'
import { getStroke, STROKES } from '../lib/strokes'
import { metersFromScore, RACE_METERS } from '../lib/poseScoring'
import { placeFor, standingsFor } from '../lib/raceStanding'
import { createStrokeCycle, gradeFor, titleFor, type StrokeBurst as Burst } from '../lib/strokeCycle'
import { RaceCameraPip } from './RaceCameraPip'
import { RaceCanvas } from './RaceCanvas'
import { StrokeBurst } from './StrokeBurst'

type RaceState = 'lobby' | 'highlight' | 'racing' | 'finished'
type LastStroke = { score: number; meters: number }

type Props = {
  selectedStroke: StrokeId
  onStrokeChange: (stroke: StrokeId) => void
  stream: MediaStream | null
  videoRef: RefObject<HTMLVideoElement | null>
  cameraStatus: CameraStatus
  pose: LivePose
  onStartCamera: () => void
}

const NAMES = ['MIN', 'PARK', 'YOU', 'KIM', 'LEE', 'CHOI']
const COLORS = ['#ffcf33', '#f25b65', '#ffffff', '#3fe1ff', '#ffcf33', '#f6904f']
const HIGHLIGHT_MS = 3000

export function FunZone({ selectedStroke, onStrokeChange, stream, cameraStatus, pose, onStartCamera }: Props) {
  const shot = new URLSearchParams(window.location.search).get('gauntlet') === 'shot'
  const [playerLane, setPlayerLane] = useState(3)
  const [raceState, setRaceState] = useState<RaceState>(shot ? 'racing' : 'lobby')
  const [progress, setProgress] = useState(shot ? 0.41 : 0)
  const [raceTime, setRaceTime] = useState(shot ? 7.6 : 0)
  const [opponents, setOpponents] = useState(shot ? [0.36, 0.48, 0, 0.44, 0.31, 0.39] : [0, 0, 0, 0, 0, 0])
  const [bestTime, setBestTime] = useState<number | null>(() => {
    const saved = window.localStorage.getItem('laneside-best-time')
    return saved ? Number(saved) : null
  })
  const [lastStroke, setLastStroke] = useState<LastStroke | null>(null)
  const [burst, setBurst] = useState<Burst | null>(null)
  const burstIdRef = useRef(0)
  const [playerMoving, setPlayerMoving] = useState(shot)
  const [strokeSum, setStrokeSum] = useState(0)
  const [strokeCount, setStrokeCount] = useState(0)
  const startedAtRef = useRef(0)
  const lastFrameRef = useRef(0)
  const waitingForCamera = useRef(false)
  const [isDemo, setIsDemo] = useState(false)
  const cycleRef = useRef(createStrokeCycle())
  const targetRef = useRef(shot ? 0.41 : 0)
  const displayRef = useRef(shot ? 0.41 : 0)
  const stroke = getStroke(selectedStroke)
  const formScore = lastStroke?.score ?? (shot ? 84 : 0)
  const avgScore = strokeCount ? Math.round(strokeSum / strokeCount) : formScore

  const applyStroke = (next: Burst) => {
    const meters = metersFromScore(next.score)
    targetRef.current = Math.min(1, targetRef.current + meters / RACE_METERS)
    setLastStroke({ score: next.score, meters })
    setBurst(next)
    setStrokeSum((sum) => sum + next.score)
    setStrokeCount((count) => count + 1)
    setPlayerMoving(true)
  }

  useEffect(() => {
    if (raceState !== 'highlight') return
    const timeout = window.setTimeout(() => {
      setRaceState('racing')
      startedAtRef.current = performance.now()
      lastFrameRef.current = performance.now()
    }, HIGHLIGHT_MS)
    return () => clearTimeout(timeout)
  }, [raceState])

  useEffect(() => {
    if (raceState !== 'racing') return
    let frame = 0
    const update = (now: number) => {
      if (!startedAtRef.current) startedAtRef.current = shot ? now - 7600 : now
      if (!lastFrameRef.current) lastFrameRef.current = now
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000)
      lastFrameRef.current = now
      const elapsed = (now - startedAtRef.current) / 1000
      setRaceTime(elapsed)
      if (shot) {
        setProgress((current) => {
          const formBoost = 0.55 + 84 / 100 * 1.95
          const next = current + dt * formBoost / 25
          return 0.28 + ((next - 0.28) % 0.46)
        })
      } else {
        const target = targetRef.current
        const glide = 1 - Math.exp(-dt * 4.4)
        const next = displayRef.current + (target - displayRef.current) * glide
        displayRef.current = next
        setProgress(next)
        setPlayerMoving(target - next > 0.004)
        if (target >= 1 && next >= 0.992) {
          displayRef.current = 1
          setProgress(1)
          setRaceState('finished')
        }
      }
      setOpponents((current) => current.map((value, index) => {
        if (index + 1 === playerLane) return value
        if (shot) {
          const pace = 1.55 + index * 0.06 + Math.sin(elapsed * 0.8 + index) * 0.08
          return 0.24 + ((value + dt * pace / 25 - 0.24 + index * 0.05) % 0.5)
        }
        const player = displayRef.current
        const leadMeters = (value - player) * RACE_METERS
        const pack = player >= 0.9 ? 1 : leadMeters > 7 ? 0.12 : leadMeters > 3.5 ? 0.42 : leadMeters < -4 ? 1.35 : 1
        const pace = (0.82 + index * 0.035 + Math.sin(elapsed * 0.7 + index) * 0.05) * pack
        return Math.min(1, value + dt * pace / RACE_METERS)
      }))
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [raceState, playerLane, shot])

  useEffect(() => {
    if (raceState !== 'racing' || isDemo || shot) return
    const next = cycleRef.current.step(selectedStroke, pose.landmarks)
    if (next) applyStroke(next)
  }, [raceState, pose, selectedStroke, shot, isDemo])

  useEffect(() => {
    if (raceState !== 'racing' || !isDemo) return
    const interval = window.setInterval(() => {
      const score = 72 + Math.round(Math.sin(performance.now() / 400) * 10)
      const grade = gradeFor(score)
      applyStroke({
        id: ++burstIdRef.current,
        score,
        grade,
        title: titleFor(grade),
        cue: stroke.instruction,
        detected: stroke.name,
        metrics: [score, Math.max(40, score - 8), Math.min(99, score + 4)],
      })
    }, 1100)
    return () => clearInterval(interval)
  }, [raceState, isDemo])

  useEffect(() => {
    if (raceState !== 'finished' || progress < 1) return
    const timeout = window.setTimeout(() => {
      setBestTime((current) => {
        if (current && current <= raceTime) return current
        window.localStorage.setItem('laneside-best-time', raceTime.toFixed(2))
        return raceTime
      })
    }, 0)
    return () => clearTimeout(timeout)
  }, [progress, raceState, raceTime])

  const beginHighlight = () => {
    setProgress(0)
    setRaceTime(0)
    setOpponents([0, 0, 0, 0, 0, 0])
    setLastStroke(null)
    setBurst(null)
    setStrokeSum(0)
    setStrokeCount(0)
    setPlayerMoving(false)
    targetRef.current = 0
    displayRef.current = 0
    cycleRef.current.reset()
    setRaceState('highlight')
    startedAtRef.current = 0
    lastFrameRef.current = 0
  }

  const startRace = () => {
    setIsDemo(false)
    if (!stream) {
      waitingForCamera.current = true
      onStartCamera()
      return
    }
    beginHighlight()
  }

  const startDemo = () => {
    waitingForCamera.current = false
    setIsDemo(true)
    beginHighlight()
  }

  useEffect(() => {
    if (!waitingForCamera.current || !stream) return
    waitingForCamera.current = false
    beginHighlight()
  }, [stream])

  const resetRace = () => {
    setIsDemo(false)
    waitingForCamera.current = false
    setRaceState('lobby')
    setProgress(0)
    setRaceTime(0)
    setOpponents([0, 0, 0, 0, 0, 0])
    setLastStroke(null)
    setBurst(null)
    setStrokeSum(0)
    setStrokeCount(0)
    setPlayerMoving(false)
    targetRef.current = 0
    displayRef.current = 0
    cycleRef.current.reset()
  }

  const racers = useMemo(() => NAMES.map((name, index) => ({
    name: index + 1 === playerLane ? 'YOU' : name === 'YOU' ? 'HAN' : name,
    color: COLORS[index],
    progress: index + 1 === playerLane ? progress : opponents[index],
  })), [opponents, playerLane, progress])

  const progresses = racers.map((racer) => racer.progress)
  const standings = useMemo(() => standingsFor(progresses), [progresses])
  const rank = placeFor(progresses, playerLane - 1)
  const commentary = raceState === 'highlight'
    ? `빨간 선수가 당신입니다. 레인 ${playerLane}.`
    : lastStroke
      ? lastStroke.score >= 86
        ? `${stroke.name} ${lastStroke.score}점. ${lastStroke.meters.toFixed(1)}m 전진!`
        : `${pose.cue} 이번 스트로크 ${lastStroke.score}점 · ${lastStroke.meters.toFixed(1)}m`
      : raceState === 'racing'
        ? '영법을 한 번 저으면 그 점수만큼 앞으로 갑니다. 100점 = 2.5m'
        : '전신이 보이면 한 번 저을 때마다 자세 점수가 거리가 됩니다.'

  const showPip = Boolean(stream && !isDemo && !shot && (raceState === 'racing' || raceState === 'finished'))

  return (
    <main className="zone fun-zone">
      <section className="zone-intro compact">
        <div>
          <p className="eyebrow"><span>02</span> FUN ZONE · LOCAL RACE</p>
          <h1>내 방이 오늘의<br /><em>25m 결승전.</em></h1>
        </div>
        <div className="best-record"><small>PERSONAL BEST</small><strong>{bestTime ? `${bestTime.toFixed(2)}s` : '— — . — —'}</strong></div>
      </section>

      <section className="broadcast-shell">
        <div className="broadcast-topbar">
          <div className="meet-mark"><Waves size={21} /><span>LANESIDE<br /><b>HOME MEET</b></span></div>
          <div className="event-title"><small>DRYLAND 25M</small><strong>{stroke.name} · FINAL</strong></div>
          <div className="race-clock"><small>RACE TIME</small><strong>{raceTime.toFixed(2)}</strong></div>
        </div>

        <div className="pool-viewport">
          <RaceCanvas
            playerLane={playerLane}
            playerProgress={progress}
            score={shot ? 84 : formScore}
            stroke={selectedStroke}
            raceTime={raceTime}
            racers={racers}
            phase={raceState}
            highlightPlayer={raceState === 'highlight'}
            playerMoving={shot || playerMoving}
          />

          <div className="lane-scoreboard" aria-label="현재 순위">
            {standings.map((row) => {
              const racer = racers[row.index]
              const isPlayer = row.lane === playerLane
              return (
                <div
                  key={row.lane}
                  className={isPlayer ? (raceState === 'highlight' ? 'player spotlight' : 'player') : undefined}
                  aria-label={`${row.place}위, 레인 ${row.lane}, ${racer.name}`}
                >
                  <span className="lane-rank">{row.place}</span>
                  <span className="lane-number">L{row.lane}</span>
                  <span className="mini-flag">KR</span>
                  <strong>{racer.name}</strong>
                  <span className="lane-progress">{(racer.progress * RACE_METERS).toFixed(1)}m</span>
                </div>
              )
            })}
          </div>

          {raceState === 'highlight' && (
            <div className="you-callout" data-testid="you-callout">
              <span>레인 {playerLane}</span>
              <strong>빨간 선수가 당신</strong>
            </div>
          )}

          {showPip && stream && (
            <RaceCameraPip stream={stream} pose={pose} lastStroke={lastStroke} />
          )}

          {raceState === 'racing' && (
            <StrokeBurst burst={burst} metrics={stroke.metrics} />
          )}

          {raceState === 'finished' && (
            <div className="finish-overlay">
              <Trophy size={35} />
              <small>OFFICIAL RESULT</small>
              <strong>{rank}위 · {raceTime.toFixed(2)}초</strong>
              <p>평균 자세 점수 {avgScore}점 · {strokeCount}스트로크</p>
              <button onClick={resetRace}><RotateCcw size={17} /> 다시 경기하기</button>
            </div>
          )}

          {raceState === 'lobby' && (
            <div className="race-setup-panel">
              <div className="setup-heading"><Flag size={20} /><div><small>RACE SETUP</small><strong>경기 준비</strong></div></div>
              <label>영법 선택</label>
              <div className="race-strokes">
                {STROKES.map((item) => (
                  <button key={item.id} className={item.id === selectedStroke ? 'active' : ''} onClick={() => onStrokeChange(item.id)}>{item.name}</button>
                ))}
              </div>
              <label>내 레인 선택</label>
              <div className="lane-picker">
                {[1, 2, 3, 4, 5, 6].map((lane) => <button key={lane} className={lane === playerLane ? 'active' : ''} onClick={() => setPlayerLane(lane)}>{lane}</button>)}
              </div>
              <button className="start-race-button" onClick={startRace} disabled={cameraStatus === 'requesting'}>
                {!stream ? <Camera size={19} /> : <Flag size={19} />}
                {cameraStatus === 'requesting' ? '카메라 연결 중' : !stream ? '카메라 켜고 시작' : '레이스 시작'}
                <ChevronRight size={19} />
              </button>
              <button className="demo-race-button" onClick={startDemo} type="button" data-testid="demo-race">
                카메라 없이 데모 레이스
              </button>
              <p><CircleHelp size={14} /> 한 번 저을 때마다 자세 점수만큼 갑니다. 100점 = 2.5m.</p>
            </div>
          )}
        </div>

        <div className="broadcast-bottombar">
          <div className="live-commentary"><span>AI COMMENTARY</span><strong>{commentary}</strong></div>
          <div className="speed-card"><Gauge size={18} /><span>FORM</span><strong>{formScore || 0}</strong></div>
          <div className="rank-card" data-testid="player-rank"><span>RANK</span><strong>{rank}<small>/6</small></strong></div>
        </div>
      </section>

      <div className="game-explainer">
        <span>시작 후 3초 동안 빨간 선수가 나입니다.</span>
        <i />
        <span>한 번 저으면 자세 점수만큼 전진합니다. 100점 = 2.5m.</span>
        <i />
        <span>내 화면은 오른쪽 아래에서 몸을 인식합니다.</span>
      </div>
    </main>
  )
}
