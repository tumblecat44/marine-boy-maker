# Marine Boy Maker

Camera-based dryland swim coach. Learn a stroke, then race 25 m. Pose
estimation runs in the browser. Video never leaves the device.

**100% local.** MediaPipe Pose Landmarker and selfie segmentation run
on-device. There is no account, no backend, and no upload.

## Run

```bash
npm install
npm run dev
```

Open the printed local URL. Allow the camera when you start a session.

```bash
npm test
npm run build
```

## How it works

1. **Learn zone** — one stroke cycle gets a score and one cue.
2. **Fun zone** — the same stroke form drives a 25 m dryland race.
3. **Pitch deck** — `/ppt`

Stroke models and WASM are fetched or copied on `npm install`
(`scripts/vendor-mediapipe.mjs`).

## Privacy

- Camera frames are processed in the tab and discarded.
- The only persisted value is a local best race time in `localStorage`.
- Dryland only. Do not jump or run. Keep 2 m of clear floor.

This is coaching feedback, not a medical or professional diagnosis.

## License

Project source is MIT. MediaPipe models and WASM are Apache-2.0.
See [LICENSE](LICENSE) and [NOTICE](NOTICE).
