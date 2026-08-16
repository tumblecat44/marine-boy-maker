const AHEAD = 0.0008

export type Standing = {
  index: number
  lane: number
  place: number
}

export const placeFor = (progresses: number[], index: number) => {
  const here = progresses[index] ?? 0
  let ahead = 0
  for (let i = 0; i < progresses.length; i++) {
    if (i === index) continue
    if ((progresses[i] ?? 0) > here + AHEAD) ahead += 1
  }
  return ahead + 1
}

export const placesFor = (progresses: number[]) =>
  progresses.map((_, index) => placeFor(progresses, index))

export const standingsFor = (progresses: number[]): Standing[] =>
  placesFor(progresses)
    .map((place, index) => ({ index, lane: index + 1, place }))
    .sort((a, b) => a.place - b.place || a.lane - b.lane)
