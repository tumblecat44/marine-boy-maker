import { useEffect, useRef } from 'react'
import type { StrokeId } from '../lib/strokes'

export type RacePhase = 'lobby' | 'highlight' | 'racing' | 'finished'

type Racer = { name: string; color: string; progress: number }

type Props = {
  playerLane: number
  playerProgress: number
  score: number
  stroke: StrokeId
  raceTime: number
  racers: Racer[]
  phase: RacePhase
  highlightPlayer?: boolean
  playerMoving?: boolean
}

type Pt = { x: number; y: number; s: number }

type Particle = {
  u: number
  v: number
  vu: number
  vv: number
  life: number
  max: number
  size: number
  kind: 'splash' | 'mist'
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

// World Aquatics-style lines around 6 lanes, far → near.
const ROPE = ['#2ea85a', '#2b7fff', '#f2c21b', '#f2c21b', '#2b7fff', '#2ea85a', '#c23b3b']

const laneV = (lane: number) => 0.17 + ((lane - 0.5) / 6) * 0.66

const project = (w: number, h: number, u: number, v: number): Pt => {
  const y = lerp(h * 0.19, h * 0.91, v)
  const half = w * lerp(0.355, 0.515, v)
  return { x: w * 0.5 + (u - 0.5) * 2 * half, y, s: lerp(0.58, 1.12, v) }
}

const quadPath = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
) => {
  const a = project(w, h, u0, v0)
  const b = project(w, h, u1, v0)
  const c = project(w, h, u1, v1)
  const d = project(w, h, u0, v1)
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.lineTo(c.x, c.y)
  ctx.lineTo(d.x, d.y)
  ctx.closePath()
}

const fillQuad = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
) => {
  quadPath(ctx, w, h, u0, u1, v0, v1)
  ctx.fill()
}

const strokeCycle = (stroke: StrokeId, t: number) => {
  if (stroke === 'butterfly') return { left: Math.sin(t * 7.1), right: Math.sin(t * 7.1), kick: Math.sin(t * 10.2) }
  if (stroke === 'breaststroke') return { left: Math.sin(t * 5.1), right: Math.sin(t * 5.1), kick: Math.sin(t * 5.1 + 0.9) }
  if (stroke === 'backstroke') return { left: Math.sin(t * 8.2), right: Math.sin(t * 8.2 + Math.PI), kick: Math.sin(t * 16) }
  return { left: Math.sin(t * 8.5), right: Math.sin(t * 8.5 + Math.PI), kick: Math.sin(t * 16.4) }
}

const drawArena = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  const night = ctx.createLinearGradient(0, 0, 0, h)
  night.addColorStop(0, '#071018')
  night.addColorStop(0.42, '#0a2430')
  night.addColorStop(1, '#08161d')
  ctx.fillStyle = night
  ctx.fillRect(0, 0, w, h)

  for (let i = 0; i < 7; i++) {
    const x = w * (0.08 + i * 0.14)
    const beam = ctx.createRadialGradient(x, h * 0.04, 4, x, h * 0.28, h * 0.5)
    beam.addColorStop(0, 'rgba(255, 214, 140, .16)')
    beam.addColorStop(1, 'rgba(255, 214, 140, 0)')
    ctx.fillStyle = beam
    ctx.fillRect(x - w * 0.12, 0, w * 0.24, h * 0.55)
  }

  ctx.fillStyle = '#c9b48c'
  fillQuad(ctx, w, h, -0.08, 1.08, 0.02, 0.165)
  ctx.fillStyle = '#d7c4a0'
  fillQuad(ctx, w, h, -0.12, 1.12, 0.84, 1.04)
  ctx.fillStyle = 'rgba(80, 58, 32, .18)'
  for (let i = 0; i < 14; i++) {
    const u = i / 13
    fillQuad(ctx, w, h, u - 0.002, u + 0.002, 0.03, 0.16)
    fillQuad(ctx, w, h, u - 0.003, u + 0.003, 0.845, 1.03)
  }
}

const drawBasin = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.fillStyle = '#06343c'
  fillQuad(ctx, w, h, -0.04, 1.04, 0.142, 0.178)

  const floor = ctx.createLinearGradient(0, h * 0.18, 0, h * 0.92)
  floor.addColorStop(0, '#0a6f86')
  floor.addColorStop(0.3, '#18adc0')
  floor.addColorStop(0.68, '#3dccd8')
  floor.addColorStop(1, '#7fe6ee')
  ctx.fillStyle = floor
  fillQuad(ctx, w, h, -0.03, 1.03, 0.168, 0.855)

  const walls = ctx.createLinearGradient(0, 0, w, 0)
  walls.addColorStop(0, 'rgba(0, 20, 30, .5)')
  walls.addColorStop(0.07, 'rgba(0, 20, 30, 0)')
  walls.addColorStop(0.93, 'rgba(0, 20, 30, 0)')
  walls.addColorStop(1, 'rgba(0, 20, 30, .52)')
  ctx.fillStyle = walls
  fillQuad(ctx, w, h, -0.03, 1.03, 0.168, 0.855)
}

const drawVolume = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
  const sheet = ctx.createLinearGradient(0, h * 0.18, 0, h * 0.92)
  sheet.addColorStop(0, 'rgba(2, 40, 56, .46)')
  sheet.addColorStop(0.4, 'rgba(10, 100, 118, .16)')
  sheet.addColorStop(1, 'rgba(180, 240, 246, .03)')
  ctx.fillStyle = sheet
  fillQuad(ctx, w, h, -0.03, 1.03, 0.168, 0.855)

  ctx.save()
  quadPath(ctx, w, h, -0.03, 1.03, 0.168, 0.855)
  ctx.clip()
  for (let i = 0; i < 5; i++) {
    const x = w * (0.14 + i * 0.17) + Math.sin(t * 0.3 + i) * 12
    const shaft = ctx.createLinearGradient(x, h * 0.16, x + 36, h * 0.62)
    shaft.addColorStop(0, 'rgba(255, 236, 196, .16)')
    shaft.addColorStop(1, 'rgba(255, 236, 196, 0)')
    ctx.fillStyle = shaft
    ctx.beginPath()
    ctx.moveTo(x - 10, h * 0.16)
    ctx.lineTo(x + 28, h * 0.16)
    ctx.lineTo(x + 86, h * 0.7)
    ctx.lineTo(x + 22, h * 0.7)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  ctx.strokeStyle = 'rgba(230, 250, 255, .55)'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  const farL = project(w, h, -0.01, 0.17)
  const farR = project(w, h, 1.01, 0.17)
  ctx.moveTo(farL.x, farL.y)
  ctx.lineTo(farR.x, farR.y)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(255, 255, 255, .42)'
  ctx.lineWidth = 3
  ctx.beginPath()
  const nearL = project(w, h, -0.02, 0.85)
  const nearR = project(w, h, 1.02, 0.85)
  ctx.moveTo(nearL.x, nearL.y)
  ctx.lineTo(nearR.x, nearR.y)
  ctx.stroke()
}

const drawSurface = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
  ctx.save()
  quadPath(ctx, w, h, -0.03, 1.03, 0.168, 0.855)
  ctx.clip()

  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 18; i++) {
    const pulse = 0.45 + Math.sin(t * 5.5 + i * 1.9) * 0.55
    if (pulse < 0.62) continue
    const u = (i * 0.37 + Math.sin(t * 0.4 + i) * 0.04) % 1
    const v = 0.2 + ((i * 0.53) % 0.6)
    const p = project(w, h, u, v)
    ctx.fillStyle = `rgba(245, 252, 255, ${0.22 * pulse})`
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, 2.8 * p.s, 1.1 * p.s, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalCompositeOperation = 'source-over'

  const gloss = ctx.createLinearGradient(0, h * 0.17, 0, h * 0.3)
  gloss.addColorStop(0, 'rgba(235, 250, 255, .28)')
  gloss.addColorStop(1, 'rgba(235, 250, 255, 0)')
  ctx.fillStyle = gloss
  fillQuad(ctx, w, h, -0.03, 1.03, 0.168, 0.28)
  ctx.restore()
}

const drawMarkings = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
  for (let lane = 1; lane <= 6; lane++) {
    const v = laneV(lane)
    const half = 0.017
    const mid = project(w, h, 0.5, v)
    for (let i = 0; i < 22; i++) {
      const u0 = 0.072 + (i / 22) * 0.856
      const u1 = 0.072 + ((i + 1.08) / 22) * 0.856
      const bend = Math.sin(u0 * 10 + t * 0.7 + lane) * 0.0035
      const fade = 0.26 + (u0 * 0.12)
      ctx.fillStyle = `rgba(6, 28, 40, ${fade})`
      fillQuad(ctx, w, h, u0, u1, v - half + bend, v + half + bend)
    }
    const bar = 0.034
    ctx.fillStyle = 'rgba(6, 28, 40, .4)'
    fillQuad(ctx, w, h, 0.132, 0.228, v - bar, v + bar)
    fillQuad(ctx, w, h, 0.772, 0.868, v - bar, v + bar)
    ctx.fillStyle = 'rgba(6, 24, 34, .14)'
    ctx.save()
    ctx.font = `800 ${Math.round(22 * mid.s)}px "Barlow Condensed", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(lane), mid.x, mid.y)
    ctx.restore()
  }

  ctx.fillStyle = '#e7d24a'
  fillQuad(ctx, w, h, 0.955, 1.012, 0.16, 0.85)
  ctx.fillStyle = 'rgba(255,255,255,.88)'
  fillQuad(ctx, w, h, -0.012, 0.042, 0.16, 0.85)
}

const drawCaustics = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
  ctx.save()
  quadPath(ctx, w, h, -0.03, 1.03, 0.168, 0.855)
  ctx.clip()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 28; i++) {
    const u = (i * 0.6180339 + Math.sin(t * 0.45 + i * 0.7) * 0.03) % 1
    const v = 0.22 + ((i * 0.382 + Math.cos(t * 0.33 + i) * 0.02) % 0.58)
    const wave = Math.sin(u * 13 + t * 0.8 + i) * Math.sin(v * 17 - t * 0.55) + Math.sin(u * 7 - v * 9 + t)
    const k = Math.max(0, wave * 0.48)
    if (k < 0.18) continue
    const p = project(w, h, u, v)
    ctx.fillStyle = `rgba(190, 248, 255, ${(k - 0.18) * 0.28})`
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, (18 + k * 22) * p.s, (6 + k * 7) * p.s, wave * 0.7 + i * 0.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

const drawRope = (ctx: CanvasRenderingContext2D, w: number, h: number, rope: number, t: number) => {
  const v = 0.17 + (rope / 6) * 0.66
  const color = ROPE[rope]

  ctx.strokeStyle = 'rgba(18, 22, 26, .55)'
  ctx.lineWidth = 1.6
  ctx.lineJoin = 'round'
  ctx.beginPath()
  for (let i = 0; i <= 52; i++) {
    const u = 0.034 + (i / 52) * 0.932
    const p = project(w, h, u, v + Math.sin(t * 1.8 + i * 0.18 + rope) * 0.0014)
    if (i === 0) ctx.moveTo(p.x, p.y)
    else ctx.lineTo(p.x, p.y)
  }
  ctx.stroke()

  const n = 92
  for (let i = 0; i <= n; i++) {
    const u = 0.036 + (i / n) * 0.928
    const p = project(w, h, u, v + Math.sin(t * 2.1 + i * 0.26 + rope) * 0.0018)
    const nearWall = u < 0.18 || u > 0.82
    const body = nearWall ? '#d92e38' : (i % 2 === 0 ? color : '#f2f5f7')
    ctx.fillStyle = 'rgba(4, 36, 46, .3)'
    ctx.beginPath()
    ctx.ellipse(p.x, p.y + 2.1 * p.s, 4.2 * p.s, 1.9 * p.s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = body
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, 4.1 * p.s, 2.7 * p.s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(8, 12, 16, .18)'
    ctx.beginPath()
    ctx.ellipse(p.x, p.y + 0.9 * p.s, 3.4 * p.s, 1.3 * p.s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.38)'
    ctx.beginPath()
    ctx.ellipse(p.x - 0.7 * p.s, p.y - 0.85 * p.s, 1.7 * p.s, 0.95 * p.s, -0.35, 0, Math.PI * 2)
    ctx.fill()
  }
}

const drawBlock = (ctx: CanvasRenderingContext2D, w: number, h: number, lane: number) => {
  const v = laneV(lane)
  ctx.fillStyle = '#eef3f6'
  fillQuad(ctx, w, h, -0.045, 0.038, v - 0.038, v + 0.038)
  ctx.fillStyle = '#b7c2c8'
  fillQuad(ctx, w, h, 0.018, 0.038, v - 0.038, v + 0.038)
}

const drawFlags = (ctx: CanvasRenderingContext2D, w: number, h: number, u: number) => {
  const a = project(w, h, u, 0.155)
  const b = project(w, h, u, 0.85)
  ctx.strokeStyle = 'rgba(20, 24, 28, .7)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(a.x, a.y - 18)
  ctx.lineTo(b.x, b.y - 10)
  ctx.stroke()
  for (let i = 0; i < 10; i++) {
    const p = project(w, h, u, lerp(0.18, 0.82, i / 9))
    ctx.fillStyle = i % 2 ? '#f0c21b' : '#1d1f22'
    ctx.beginPath()
    ctx.moveTo(p.x, p.y - 8)
    ctx.lineTo(p.x + 7 * p.s, p.y + 10 * p.s)
    ctx.lineTo(p.x - 7 * p.s, p.y + 10 * p.s)
    ctx.fill()
  }
}

const drawSwimmer = (
  ctx: CanvasRenderingContext2D,
  p: Pt,
  color: string,
  stroke: StrokeId,
  t: number,
  moving: boolean,
  isPlayer: boolean,
  score: number,
  highlighted: boolean,
) => {
  const cycle = strokeCycle(stroke, moving ? t : t * 0.22)
  const len = 78 * p.s
  const thick = 7.6 * p.s
  const roll = moving ? Math.sin(t * 8.2) * 0.14 : -0.1
  const heading = moving ? Math.sin(t * 2.4) * 0.04 + roll * 0.12 : -0.16
  const skin = isPlayer ? '#e8b089' : '#c9926e'
  const wetSkin = isPlayer ? '#8a7a68' : '#6f6558'
  const suit = isPlayer ? '#14171c' : color
  const cap = highlighted ? '#ff3b4a' : isPlayer ? '#ffe36a' : color === '#ffffff' ? '#f4f7fb' : color

  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(heading)

  ctx.globalAlpha = 0.34
  ctx.fillStyle = '#02141c'
  ctx.beginPath()
  ctx.ellipse(6 * p.s, 13 * p.s, len * 0.62, thick * 1.35, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 0.28
  ctx.fillStyle = '#064854'
  ctx.beginPath()
  ctx.ellipse(-len * 0.06, 5 * p.s, len * 0.58, thick * 1.45, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  const kick = cycle.kick
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const drawLeg = (side: number, phase: number) => {
    const lift = phase * thick * 1.05
    ctx.strokeStyle = wetSkin
    ctx.lineWidth = thick * 0.62
    ctx.beginPath()
    ctx.moveTo(-len * 0.22, side * thick * 0.18)
    ctx.quadraticCurveTo(-len * 0.58, side * (thick * 0.15 - lift), -len * 0.92, side * lift * 0.35)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(12, 90, 104, .45)'
    ctx.lineWidth = thick * 0.72
    ctx.stroke()
    ctx.fillStyle = wetSkin
    ctx.beginPath()
    ctx.ellipse(-len * 0.96, side * lift * 0.32, thick * 0.42, thick * 0.22, side * 0.4, 0, Math.PI * 2)
    ctx.fill()
  }
  drawLeg(-1, kick)
  drawLeg(1, -kick)

  const hips = ctx.createLinearGradient(-len * 0.38, 0, len * 0.18, 0)
    hips.addColorStop(0, 'rgba(8, 70, 82, .55)')
    hips.addColorStop(0.22, suit)
    hips.addColorStop(0.78, suit)
    hips.addColorStop(1, skin)
    ctx.fillStyle = hips
    ctx.beginPath()
    ctx.ellipse(-len * 0.06, thick * 0.06, len * 0.32, thick * 0.72, roll * 0.1, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = skin
    ctx.beginPath()
    ctx.ellipse(len * 0.18, -thick * 0.1, len * 0.24, thick * 0.7, roll * 0.18, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(255,255,255,.22)'
    ctx.beginPath()
    ctx.ellipse(len * 0.16, -thick * 0.38, len * 0.14, thick * 0.14, -0.28, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(10, 110, 124, .28)'
    ctx.beginPath()
    ctx.ellipse(-len * 0.12, thick * 0.22, len * 0.28, thick * 0.38, 0.08, 0, Math.PI * 2)
    ctx.fill()

  const arm = (side: number, phase: number) => {
    const recovery = phase > 0.12
    const lift = recovery ? thick * (1.8 + phase * 1.6) : phase * thick * 0.45
    const reach = stroke === 'breaststroke'
      ? len * (0.16 + Math.abs(phase) * 0.26)
      : recovery ? len * (0.34 + phase * 0.1) : len * 0.16
    ctx.strokeStyle = recovery ? skin : wetSkin
    ctx.lineWidth = thick * 0.46
    ctx.beginPath()
    ctx.moveTo(len * 0.12, side * thick * 0.16)
    ctx.quadraticCurveTo(len * 0.2, side * (thick * 0.55 + lift * 0.4), reach, side * lift)
    ctx.stroke()
    ctx.fillStyle = recovery ? skin : wetSkin
    ctx.beginPath()
    ctx.arc(reach, side * lift, thick * 0.24, 0, Math.PI * 2)
    ctx.fill()
    if (moving && recovery && phase > 0.45) {
      ctx.fillStyle = 'rgba(255,255,255,.7)'
      ctx.beginPath()
      ctx.ellipse(reach + thick * 0.15, side * lift + thick * 0.12, thick * 0.38, thick * 0.16, side * 0.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(236, 248, 255, .55)'
      ctx.beginPath()
      ctx.arc(reach + thick * 0.55, side * lift + thick * 0.22, thick * 0.12, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(reach + thick * 0.2, side * lift + thick * 0.38, thick * 0.08, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  arm(-1, cycle.left)
  arm(1, cycle.right)

  ctx.fillStyle = cap
  ctx.beginPath()
  ctx.ellipse(len * 0.42, -thick * 0.28 - roll * thick * 0.35, thick * 0.82, thick * 0.62, 0.16 + roll * 0.28, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(18, 24, 30, .9)'
  ctx.beginPath()
  ctx.ellipse(len * 0.5, -thick * 0.2 - roll * thick * 0.28, thick * 0.38, thick * 0.15, 0.18, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = skin
  ctx.beginPath()
  ctx.ellipse(len * 0.34, thick * 0.04, thick * 0.28, thick * 0.18, 0.18, 0, Math.PI * 2)
  ctx.fill()

  if (highlighted) {
    ctx.strokeStyle = 'rgba(255, 48, 58, .95)'
    ctx.shadowColor = '#ff3040'
    ctx.shadowBlur = 22
    ctx.lineWidth = 4.2
    ctx.beginPath()
    ctx.ellipse(0, 0, len * 0.7, thick * 2.2, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(255, 180, 180, .55)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.ellipse(0, 0, len * 0.86, thick * 2.7, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#ff3b4a'
    ctx.font = `800 ${Math.round(16 * p.s)}px "Barlow Condensed", sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('YOU', 0, -thick * 3.15)
  } else if (isPlayer) {
    ctx.strokeStyle = score >= 80 ? 'rgba(255, 211, 57, .7)' : 'rgba(223, 251, 255, .45)'
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 5])
    ctx.beginPath()
    ctx.ellipse(0, 0, len * 0.58, thick * 1.85, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
  }

  ctx.restore()
}

const drawParticles = (ctx: CanvasRenderingContext2D, w: number, h: number, particles: Particle[]) => {
  particles.forEach((particle) => {
    const p = project(w, h, particle.u, particle.v)
    const alpha = particle.life / particle.max
    ctx.fillStyle = particle.kind === 'mist'
      ? `rgba(210, 244, 255, ${0.28 * alpha})`
      : `rgba(255, 255, 255, ${0.72 * alpha})`
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, particle.size * 1.35 * p.s, particle.size * 0.62 * p.s, 0, 0, Math.PI * 2)
    ctx.fill()
  })
}

const drawWetness = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  bodies: { u: number; v: number; moving: boolean }[],
) => {
  ctx.save()
  quadPath(ctx, w, h, -0.03, 1.03, 0.168, 0.855)
  ctx.clip()
  bodies.forEach((body, index) => {
    const p = project(w, h, body.u, body.v)
    const well = ctx.createRadialGradient(p.x, p.y + 4 * p.s, 4 * p.s, p.x, p.y + 6 * p.s, 48 * p.s)
    well.addColorStop(0, 'rgba(6, 70, 82, .22)')
    well.addColorStop(0.55, 'rgba(18, 120, 132, .1)')
    well.addColorStop(1, 'rgba(18, 120, 132, 0)')
    ctx.fillStyle = well
    ctx.beginPath()
    ctx.ellipse(p.x - 2 * p.s, p.y + 6 * p.s, 52 * p.s, 16 * p.s, 0, 0, Math.PI * 2)
    ctx.fill()

    if (!body.moving) return

    ctx.strokeStyle = 'rgba(255,255,255,.62)'
    ctx.lineWidth = 1.6 * p.s
    ctx.beginPath()
    ctx.ellipse(p.x + 30 * p.s, p.y, 14 * p.s, 6 * p.s, 0.08, -2.3, -0.4)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(230, 246, 252, .35)'
    ctx.beginPath()
    ctx.ellipse(p.x + 26 * p.s, p.y + 3 * p.s, 18 * p.s, 8 * p.s, 0.1, 0.3, 2.4)
    ctx.stroke()

    for (let k = 0; k < 6; k++) {
      const side = k % 2 === 0 ? 1 : -1
      const back = project(
        w,
        h,
        body.u - 0.03 - k * 0.028,
        body.v + side * (0.008 + k * 0.004) + Math.sin(t * 6 + index + k) * 0.004,
      )
      ctx.fillStyle = `rgba(210, 238, 244, ${0.16 - k * 0.02})`
      ctx.beginPath()
      ctx.ellipse(back.x, back.y, (11 - k) * back.s, (3.2 - k * 0.25) * back.s, side * 0.25, 0, Math.PI * 2)
      ctx.fill()
    }

    for (let k = 0; k < 5; k++) {
      const ang = t * 11 + index + k * 1.3
      const fp = project(
        w,
        h,
        body.u + 0.038 + Math.cos(ang) * 0.012,
        body.v + Math.sin(ang) * 0.01,
      )
      ctx.fillStyle = `rgba(255,255,255,${0.4 + (k % 2) * 0.18})`
      ctx.beginPath()
      ctx.ellipse(fp.x, fp.y, (2.1 + k % 3) * fp.s, (1.1 + k % 2) * fp.s, ang, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  ctx.restore()
}

export function RaceCanvas({
  playerLane,
  playerProgress,
  score,
  stroke,
  raceTime,
  racers,
  phase,
  highlightPlayer = false,
  playerMoving = false,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latestRef = useRef({ playerLane, playerProgress, score, stroke, raceTime, racers, phase, highlightPlayer, playerMoving })
  const particlesRef = useRef<Particle[]>([])
  const lastSpawnRef = useRef(0)

  useEffect(() => {
    latestRef.current = { playerLane, playerProgress, score, stroke, raceTime, racers, phase, highlightPlayer, playerMoving }
  }, [playerLane, playerProgress, score, stroke, raceTime, racers, phase, highlightPlayer, playerMoving])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let frame = 0

    const render = () => {
      const box = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.round(box.width * dpr) || canvas.height !== Math.round(box.height * dpr)) {
        canvas.width = Math.round(box.width * dpr)
        canvas.height = Math.round(box.height * dpr)
      }
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const w = box.width
      const h = box.height
      const state = latestRef.current
      const t = performance.now() / 1000
      const opponentsMoving = state.phase === 'racing' || state.phase === 'finished'

      if (state.phase === 'racing' && t - lastSpawnRef.current > 0.032) {
        lastSpawnRef.current = t
        state.racers.forEach((racer, index) => {
          const lane = index + 1
          const laneMoving = lane === state.playerLane ? state.playerMoving : opponentsMoving
          const speed = lane === state.playerLane ? 0.55 + state.score / 140 : 0.48
          if (!laneMoving || Math.random() > speed) return
          particlesRef.current.push({
            u: 0.075 + racer.progress * 0.86 + (Math.random() - 0.2) * 0.03,
            v: laneV(lane) + (Math.random() - 0.5) * 0.04,
            vu: -0.006 - Math.random() * 0.014,
            vv: (Math.random() - 0.5) * 0.007,
            life: 1,
            max: 1,
            size: 3 + Math.random() * 7,
            kind: Math.random() > 0.55 ? 'mist' : 'splash',
          })
        })
        if (particlesRef.current.length > 220) particlesRef.current.splice(0, particlesRef.current.length - 220)
      }
      particlesRef.current = particlesRef.current.filter((particle) => {
        particle.u += particle.vu
        particle.v += particle.vv
        particle.life -= 0.028
        return particle.life > 0
      })

      drawArena(ctx, w, h)
      drawBasin(ctx, w, h)
      drawMarkings(ctx, w, h, t)
      drawCaustics(ctx, w, h, t)
      drawVolume(ctx, w, h, t)
      drawSurface(ctx, w, h, t)
      drawFlags(ctx, w, h, 0.2)
      drawFlags(ctx, w, h, 0.8)
      for (let lane = 1; lane <= 6; lane++) drawBlock(ctx, w, h, lane)

      const bodies: { u: number; v: number; moving: boolean }[] = []
      const swimmers: {
        p: Pt
        color: string
        t: number
        isPlayer: boolean
        moving: boolean
      }[] = []
      for (let rope = 0; rope <= 6; rope++) {
        drawRope(ctx, w, h, rope, t)
        const lane = rope
        if (lane < 1 || lane > 6) continue
        const racer = state.racers[lane - 1]
        if (!racer) continue
        const u = state.phase === 'lobby' || state.phase === 'highlight'
          ? 0.07
          : 0.075 + racer.progress * 0.86
        const bob = Math.sin(t * 3.1 + lane) * 0.004
        const v = laneV(lane) + bob
        const p = project(w, h, u, v)
        const isPlayer = lane === state.playerLane
        const laneMoving = isPlayer ? state.playerMoving : opponentsMoving
        bodies.push({ u, v, moving: laneMoving })
        swimmers.push({ p, color: racer.color, t: t + lane * 0.2, isPlayer, moving: laneMoving })
      }

      drawWetness(ctx, w, h, t, bodies)
      swimmers.forEach((body) => {
        drawSwimmer(
          ctx,
          body.p,
          body.color,
          state.stroke,
          body.t,
          body.moving,
          body.isPlayer,
          body.isPlayer ? state.score : 0,
          body.isPlayer && state.highlightPlayer,
        )
      })
      drawParticles(ctx, w, h, particlesRef.current)

      ctx.fillStyle = 'rgba(4, 18, 26, .28)'
      fillQuad(ctx, w, h, -0.12, 1.12, 0.84, 1.05)

      frame = requestAnimationFrame(render)
    }
    frame = requestAnimationFrame(render)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <canvas className="race-canvas" ref={canvasRef} aria-label="6개 레인이 있는 25미터 가상 수영 경기" />
}
