import { access, cp, mkdir } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const destDir = path.join(root, 'public', 'mediapipe')
const wasmSrc = path.join(root, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm')
const wasmDest = path.join(destDir, 'wasm')

const files = [
  {
    name: 'pose_landmarker_lite.task',
    url: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  },
  {
    name: 'selfie_segmenter_landscape.tflite',
    url: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/latest/selfie_segmenter_landscape.tflite',
  },
]

await mkdir(destDir, { recursive: true })

for (const file of files) {
  const dest = path.join(destDir, file.name)
  try {
    await access(dest)
    console.log(`present ${file.name}`)
    continue
  } catch {
    // download below
  }
  const response = await fetch(file.url)
  if (!response.ok || !response.body) {
    throw new Error(`${file.name} download failed: ${response.status}`)
  }
  await pipeline(response.body, createWriteStream(dest))
  console.log(`downloaded ${file.name}`)
}

try {
  await access(wasmSrc)
  await mkdir(wasmDest, { recursive: true })
  await cp(wasmSrc, wasmDest, { recursive: true })
  console.log('copied wasm')
} catch {
  console.warn('skip wasm copy: @mediapipe/tasks-vision not installed')
}
