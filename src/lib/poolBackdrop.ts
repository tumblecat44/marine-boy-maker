export type CoverRect = { ox: number; oy: number; drawW: number; drawH: number }

export type SegMask = {
  data: Float32Array
  width: number
  height: number
}

export const coverFit = (srcW: number, srcH: number, dstW: number, dstH: number): CoverRect => {
  const srcA = srcW / Math.max(1, srcH)
  const dstA = dstW / Math.max(1, dstH)
  if (srcA > dstA) {
    const drawH = dstH
    const drawW = dstH * srcA
    return { ox: (dstW - drawW) / 2, oy: 0, drawW, drawH }
  }
  const drawW = dstW
  const drawH = dstW / srcA
  return { ox: 0, oy: (dstH - drawH) / 2, drawW, drawH }
}

let poolImage: HTMLImageElement | null = null
let poolTried = false
let athleteImage: HTMLImageElement | null = null
let athleteTried = false

export const getPoolImage = (): HTMLImageElement | null => {
  if (poolImage?.complete && poolImage.naturalWidth) return poolImage
  if (poolTried) return poolImage?.complete ? poolImage : null
  poolTried = true
  const image = new Image()
  image.src = '/pool-inwater.jpg'
  image.onload = () => {
    poolImage = image
  }
  poolImage = image
  return image.complete && image.naturalWidth ? image : null
}

export const getAthleteImage = (): HTMLImageElement | null => {
  if (athleteImage?.complete && athleteImage.naturalWidth) return athleteImage
  if (athleteTried) return athleteImage?.complete ? athleteImage : null
  athleteTried = true
  const image = new Image()
  image.src = '/demo-athlete.jpg?v=full'
  image.onload = () => {
    athleteImage = image
  }
  athleteImage = image
  return image.complete && image.naturalWidth ? image : null
}

const drawProceduralPool = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
  const water = ctx.createLinearGradient(0, 0, 0, h)
  water.addColorStop(0, '#0a3a4c')
  water.addColorStop(0.22, '#0d6d82')
  water.addColorStop(0.55, '#1bb0c4')
  water.addColorStop(1, '#7ee7f0')
  ctx.fillStyle = water
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = 'rgba(6, 28, 38, .55)'
  ctx.fillRect(0, 0, w, h * 0.16)
  ctx.fillStyle = '#d7c9a6'
  ctx.fillRect(0, h * 0.9, w, h * 0.1)

  const mid = w * 0.5
  ctx.fillStyle = 'rgba(8, 24, 32, .42)'
  ctx.beginPath()
  ctx.moveTo(mid - 18, h * 0.18)
  ctx.lineTo(mid + 18, h * 0.18)
  ctx.lineTo(mid + 46, h * 0.62)
  ctx.lineTo(mid - 46, h * 0.62)
  ctx.closePath()
  ctx.fill()
  ctx.fillRect(mid - 70, h * 0.6, 140, 28)

  const rope = (x0: number, x1: number) => {
    for (let i = 0; i < 28; i++) {
      const p = i / 27
      const x = x0 + (x1 - x0) * p
      const y = h * (0.2 + p * 0.68) + Math.sin(t * 2 + i * 0.4) * 1.4
      const s = 3 + p * 7
      ctx.fillStyle = i % 5 === 0 ? '#e23b46' : i % 2 ? '#2b7fff' : '#f4f7fb'
      ctx.beginPath()
      ctx.ellipse(x, y, s * 1.15, s * 0.72, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  rope(w * 0.08, w * 0.18)
  rope(w * 0.92, w * 0.82)
}

type WaterPlate = CoverRect & { srcX: number; srcY: number; srcW: number; srcH: number }

const waterPlate = (photo: HTMLImageElement, w: number, h: number): WaterPlate => {
  const srcX = 0
  const srcY = photo.naturalHeight * 0.055
  const srcW = photo.naturalWidth
  const srcH = photo.naturalHeight * 0.945
  const srcA = srcW / Math.max(1, srcH)
  if (srcA > w / Math.max(1, h)) {
    const drawH = h
    const drawW = h * srcA
    return { srcX, srcY, srcW, srcH, ox: (w - drawW) * 0.42, oy: 0, drawW, drawH }
  }
  const drawW = w
  const drawH = w / srcA
  return { srcX, srcY, srcW, srcH, ox: 0, oy: h - drawH, drawW, drawH }
}

const drawWarpedPhoto = (
  ctx: CanvasRenderingContext2D,
  photo: HTMLImageElement,
  w: number,
  h: number,
  t: number,
) => {
  const fit = waterPlate(photo, w, h)
  ctx.drawImage(photo, fit.srcX, fit.srcY, fit.srcW, fit.srcH, fit.ox, fit.oy, fit.drawW, fit.drawH)
  const slice = 3
  const start = Math.floor(h * 0.28)
  for (let y = start; y < h; y += slice) {
    const srcY = fit.srcY + ((y - fit.oy) / fit.drawH) * fit.srcH
    if (srcY < fit.srcY || srcY > fit.srcY + fit.srcH) continue
    const near = (y - start) / Math.max(1, h - start)
    const bend = Math.sin(y * 0.03 + t * 1.5) * (3 + near * 8) + Math.sin(y * 0.07 + t * 2.1) * near * 4
    ctx.drawImage(
      photo,
      fit.srcX,
      srcY,
      fit.srcW,
      Math.max(1, (slice / fit.drawH) * fit.srcH),
      fit.ox + bend,
      y,
      fit.drawW,
      slice + 1,
    )
  }
}

const dropPath = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, seed: number) => {
  ctx.beginPath()
  const count = 9
  for (let i = 0; i <= count; i++) {
    const a = (i / count) * Math.PI * 2
    const wobble = 0.78 + Math.sin(a * 2.2 + seed) * 0.18 + Math.sin(t * 1.4 + seed + a) * 0.05
    const px = x + Math.cos(a) * r * wobble
    const py = y + Math.sin(a) * r * wobble * 0.82
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

const drawRefractDrop = (
  ctx: CanvasRenderingContext2D,
  photo: HTMLImageElement,
  _w: number,
  _h: number,
  x: number,
  y: number,
  r: number,
  t: number,
  seed: number,
) => {
  const srcW = Math.max(36, Math.round(r * 4.2))
  const srcH = srcW
  const fromRope = seed % 2 > 0.85
  const srcX = Math.max(
    0,
    Math.min(
      photo.naturalWidth - srcW,
      photo.naturalWidth * (fromRope ? 0.74 + (seed % 1) * 0.18 : 0.3 + (seed % 1) * 0.38) - srcW * 0.4,
    ),
  )
  const srcY = Math.max(
    0,
    Math.min(
      photo.naturalHeight - srcH,
      photo.naturalHeight * (fromRope ? 0.18 + ((seed * 0.4) % 1) * 0.22 : 0.58 + ((seed * 0.33) % 1) * 0.3) - srcH * 0.3,
    ),
  )
  ctx.save()
  dropPath(ctx, x, y, r, t, seed)
  ctx.clip()
  ctx.translate(x, y)
  ctx.scale(-1.7, 1.55)
  ctx.globalAlpha = 0.92
  ctx.drawImage(photo, srcX, srcY, srcW, srcH, -r, -r, r * 2, r * 2)
  ctx.restore()
  ctx.save()
  dropPath(ctx, x, y, r, t, seed)
  const glass = ctx.createRadialGradient(x - r * 0.28, y - r * 0.34, r * 0.08, x, y, r)
  glass.addColorStop(0, 'rgba(255,255,255,.28)')
  glass.addColorStop(0.35, 'rgba(220, 246, 255, .06)')
  glass.addColorStop(0.72, 'rgba(255,255,255,0)')
  glass.addColorStop(1, 'rgba(255,255,255,.42)')
  ctx.fillStyle = glass
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.95)'
  ctx.beginPath()
  ctx.ellipse(x - r * 0.28, y - r * 0.4, Math.max(1.2, r * 0.16), Math.max(0.8, r * 0.08), -0.55, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export const drawPoolBackdrop = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  photo: HTMLImageElement | null,
) => {
  if (photo && photo.complete && photo.naturalWidth) {
    drawWarpedPhoto(ctx, photo, w, h, t)
    const drops: Array<[number, number, number, number]> = [
      [0.84, 0.28, 6, 1.4],
      [0.89, 0.48, 5, 2.7],
      [0.82, 0.7, 7, 4.1],
      [0.9, 0.86, 4, 5.5],
    ]
    drops.forEach(([nx, ny, r, seed], i) => {
      drawRefractDrop(
        ctx,
        photo,
        w,
        h,
        w * nx + Math.sin(t * 0.65 + i) * 2,
        h * ny + Math.cos(t * 0.5 + i) * 1.4,
        r,
        t,
        seed,
      )
    })
  } else {
    drawProceduralPool(ctx, w, h, t)
  }

}

const personScratch = typeof document === 'undefined' ? null : document.createElement('canvas')
const maskScratch = typeof document === 'undefined' ? null : document.createElement('canvas')

export const applyPersonAlpha = (pixels: Uint8ClampedArray, weights: ArrayLike<number>) => {
  const count = Math.min(weights.length, (pixels.length / 4) | 0)
  for (let i = 0; i < count; i++) {
    pixels[i * 4 + 3] = featherMask(weights[i]) * 255
  }
}

export const compositePerson = (
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  mask: SegMask,
  w: number,
  h: number,
) => {
  const scratch = personScratch
  const matte = maskScratch
  if (!scratch || !matte) return
  const srcW = video.videoWidth || mask.width
  const srcH = video.videoHeight || mask.height
  const fit = coverFit(srcW, srcH, w, h)
  const outW = Math.max(1, Math.round(fit.drawW))
  const outH = Math.max(1, Math.round(fit.drawH))
  if (scratch.width !== outW || scratch.height !== outH) {
    scratch.width = outW
    scratch.height = outH
  }
  if (matte.width !== mask.width || matte.height !== mask.height) {
    matte.width = mask.width
    matte.height = mask.height
  }
  const layer = scratch.getContext('2d')
  const maskLayer = matte.getContext('2d')
  if (!layer || !maskLayer) return

  const mattePixels = maskLayer.createImageData(mask.width, mask.height)
  applyPersonAlpha(mattePixels.data, mask.data)
  maskLayer.putImageData(mattePixels, 0, 0)

  layer.clearRect(0, 0, outW, outH)
  layer.drawImage(video, 0, 0, outW, outH)
  layer.globalCompositeOperation = 'destination-in'
  layer.drawImage(matte, 0, 0, outW, outH)
  layer.globalCompositeOperation = 'source-over'

  ctx.save()
  ctx.translate(w, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(scratch, fit.ox, fit.oy, fit.drawW, fit.drawH)
  ctx.restore()
}

const athleteScratch = typeof document === 'undefined' ? null : document.createElement('canvas')
let athleteKeyed = false

const keyGreenScreen = (pixels: Uint8ClampedArray) => {
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i]
    const g = pixels[i + 1]
    const b = pixels[i + 2]
    const maxRB = Math.max(r, b)
    const green = g - maxRB
    if (g > 38 && green > 12 && g > r * 1.08 && g > b * 1.04) {
      pixels[i + 3] = 0
      continue
    }
    if (g > 32 && green > 4) {
      pixels[i + 3] = pixels[i + 3] * Math.max(0, 1 - (green - 4) / 14)
      pixels[i + 1] = Math.min(g, maxRB + 4)
    } else if (g > r + 10 && g > b + 8) {
      pixels[i + 1] = maxRB + 3
    }
  }
}

export const drawDemoAthlete = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
  const athlete = getAthleteImage()
  if (athlete && athlete.complete && athlete.naturalWidth && athleteScratch) {
    if (athleteScratch.width !== athlete.naturalWidth || athleteScratch.height !== athlete.naturalHeight) {
      athleteScratch.width = athlete.naturalWidth
      athleteScratch.height = athlete.naturalHeight
      athleteKeyed = false
    }
    const layer = athleteScratch.getContext('2d')
    if (layer) {
      if (!athleteKeyed) {
        layer.clearRect(0, 0, athlete.naturalWidth, athlete.naturalHeight)
        layer.drawImage(athlete, 0, 0)
        const frame = layer.getImageData(0, 0, athlete.naturalWidth, athlete.naturalHeight)
        keyGreenScreen(frame.data)
        layer.putImageData(frame, 0, 0)
        athleteKeyed = true
      }
      const destH = Math.min(h * 0.78, w * 1.05)
      const destW = destH * (athlete.naturalWidth / athlete.naturalHeight)
      const dx = w * 0.37 - destW / 2
      const dy = h * 0.2
      const waterY = dy + destH * 0.7
      const feetY = dy + destH * 0.975
      const hipX = dx + destW * 0.5

      ctx.save()
      ctx.fillStyle = 'rgba(6, 24, 32, .28)'
      ctx.beginPath()
      ctx.ellipse(hipX, feetY, destW * 0.18, destH * 0.014, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      ctx.drawImage(athleteScratch, dx, dy, destW, destH)

      ctx.save()
      ctx.globalCompositeOperation = 'multiply'
      const wet = ctx.createLinearGradient(0, waterY - 18, 0, feetY)
      wet.addColorStop(0, 'rgba(255,255,255,0)')
      wet.addColorStop(0.25, 'rgba(40, 120, 138, .07)')
      wet.addColorStop(1, 'rgba(18, 78, 96, .16)')
      ctx.fillStyle = wet
      ctx.beginPath()
      ctx.ellipse(hipX, (waterY + feetY) / 2, destW * 0.22, (feetY - waterY) * 0.58, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      ctx.save()
      ctx.strokeStyle = 'rgba(236, 251, 255, .28)'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(hipX - destW * 0.12, waterY)
      ctx.quadraticCurveTo(hipX, waterY - 4, hipX + destW * 0.11, waterY)
      ctx.stroke()
      ctx.restore()

      return
    }
  }

  const x = w * 0.42
  const y = h * 0.58
  const s = Math.min(w, h) * 0.00078
  const reach = Math.sin(t * 2.4)
  const waterY = 58

  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)

  ctx.save()
  ctx.globalAlpha = 0.42
  ctx.translate(4 + Math.sin(t * 1.6) * 2, 6)
  ctx.strokeStyle = '#4f8f9c'
  ctx.lineWidth = 28
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-16, waterY)
  ctx.lineTo(-26, 158)
  ctx.lineTo(-6, 214)
  ctx.moveTo(18, waterY)
  ctx.lineTo(28, 156)
  ctx.lineTo(4, 214)
  ctx.stroke()
  ctx.restore()

  ctx.strokeStyle = '#e2ae84'
  ctx.lineWidth = 26
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-18, 28)
  ctx.lineTo(-16, waterY + 6)
  ctx.moveTo(20, 28)
  ctx.lineTo(18, waterY + 6)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255,255,255,.8)'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-74, waterY)
  ctx.quadraticCurveTo(-22, waterY - 16, 2, waterY + 3)
  ctx.quadraticCurveTo(28, waterY + 18, 76, waterY - 8)
  ctx.stroke()
  ctx.fillStyle = 'rgba(230, 248, 255, .22)'
  for (const foam of [-36, -8, 18, 42]) {
    ctx.beginPath()
    ctx.ellipse(foam, waterY + (foam % 3) * 2, 11, 5, 0.2, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.strokeStyle = '#e2ae84'
  ctx.lineWidth = 22
  ctx.beginPath()
  ctx.moveTo(-24, -8)
  ctx.quadraticCurveTo(-86, -50 + reach * 24, -128, -104 + reach * 62)
  ctx.moveTo(22, -8)
  ctx.quadraticCurveTo(68, 14 - reach * 16, 36, 84 - reach * 8)
  ctx.stroke()

  const shirt = ctx.createLinearGradient(-40, -40, 40, 70)
  shirt.addColorStop(0, '#2a3842')
  shirt.addColorStop(0.55, '#1a2228')
  shirt.addColorStop(1, '#0f3a44')
  ctx.fillStyle = shirt
  ctx.beginPath()
  ctx.ellipse(0, 12, 46, 58, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = 'rgba(255, 228, 170, .18)'
  ctx.beginPath()
  ctx.ellipse(-6, 8, 28, 8, -0.35, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.22)'
  ctx.beginPath()
  ctx.ellipse(-14, -16, 12, 20, -0.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  ctx.fillStyle = '#e2ae84'
  ctx.beginPath()
  ctx.ellipse(0, -78, 34, 40, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.28)'
  ctx.beginPath()
  ctx.ellipse(-10, -86, 8, 6, -0.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#1a1f24'
  ctx.beginPath()
  ctx.ellipse(0, -94, 36, 18, 0, Math.PI, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export const featherMask = (value: number) => {
  if (value < 0.28) return 0
  if (value > 0.68) return 1
  return (value - 0.28) / 0.4
}
