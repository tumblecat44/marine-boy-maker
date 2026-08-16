import { useEffect, useState } from 'react'
import type { StrokeBurst as Burst } from '../lib/strokeCycle'

type Props = {
  burst: Burst | null
  metrics: [string, string, string]
}

export function StrokeBurst({ burst, metrics }: Props) {
  const [shown, setShown] = useState<Burst | null>(null)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (!burst) return
    setShown(burst)
    setLeaving(false)
    const hide = window.setTimeout(() => setLeaving(true), 2600)
    const clear = window.setTimeout(() => setShown(null), 3040)
    return () => {
      window.clearTimeout(hide)
      window.clearTimeout(clear)
    }
  }, [burst])

  if (!shown) return null

  const digits = String(shown.score).split('')

  return (
    <div
      className={`stroke-burst ${leaving ? 'is-out' : ''}`}
      data-testid="stroke-burst"
      role="status"
      aria-live="polite"
      aria-label={`${shown.title} ${shown.score}점. ${shown.cue}`}
    >
      <div className="stroke-burst-card" key={shown.id}>
        <small className="burst-kicker">{shown.detected}</small>
        <span className={`burst-grade grade-${shown.grade}`}>{shown.grade}</span>
        <strong className="t-digit-group is-animating burst-score">
          {digits.map((digit, index) => (
            <span
              key={`${shown.id}-${index}`}
              className="t-digit"
              data-stagger={index === digits.length - 1 ? '2' : index === digits.length - 2 ? '1' : undefined}
            >
              {digit}
            </span>
          ))}
        </strong>
        <b className="burst-title">{shown.title}</b>
        <p className="burst-cue">{shown.cue}</p>
        <ul className="burst-metrics">
          {metrics.map((label, index) => (
            <li key={label}>
              <span>{label}</span>
              <strong>{shown.metrics[index]}</strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
