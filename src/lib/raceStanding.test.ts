import { describe, expect, it } from 'vitest'
import { placeFor, placesFor, standingsFor } from './raceStanding'

describe('race standing', () => {
  it('gives first when everyone is tied on the blocks', () => {
    expect(placeFor([0, 0, 0, 0, 0, 0], 2)).toBe(1)
    expect(placesFor([0, 0, 0, 0, 0, 0])).toEqual([1, 1, 1, 1, 1, 1])
  })

  it('counts only swimmers who are actually ahead', () => {
    expect(placeFor([0.8, 0.4, 0.6, 0.2, 0.9, 0.1], 2)).toBe(3)
    expect(placeFor([1, 1, 0.36, 1, 1, 1], 2)).toBe(6)
  })

  it('treats a tiny float gap as a tie', () => {
    expect(placeFor([0.4, 0.4000002, 0.4], 0)).toBe(1)
  })

  it('lists lanes in place order, then lane number when tied', () => {
    expect(standingsFor([0, 0, 0, 0, 0, 0]).map((row) => row.lane)).toEqual([1, 2, 3, 4, 5, 6])
    expect(standingsFor([0.8, 0.4, 0.6, 0.2, 0.9, 0.1]).map((row) => row.lane)).toEqual([5, 1, 3, 2, 4, 6])
    expect(standingsFor([0.8, 0.4, 0.6, 0.2, 0.9, 0.1]).map((row) => row.place)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('keeps the gauntlet mid-pack shot in lead order', () => {
    const rows = standingsFor([0.36, 0.48, 0.41, 0.44, 0.31, 0.39])
    expect(rows.map((row) => row.lane)).toEqual([2, 4, 3, 6, 1, 5])
    expect(rows.map((row) => row.place)).toEqual([1, 2, 3, 4, 5, 6])
  })
})
