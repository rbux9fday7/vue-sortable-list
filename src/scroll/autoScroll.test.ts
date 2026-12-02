import { describe, expect, it } from 'vitest'
import { edgeDelta } from './autoScroll'

const EDGE = 56
const SPEED = 18
const TOP = 0
const BOTTOM = 400

describe('edgeDelta', () => {
  it('stands still in the middle of the box', () => {
    expect(edgeDelta(200, TOP, BOTTOM, EDGE, SPEED)).toBe(0)
  })

  it('scrolls up near the top edge and ramps with depth', () => {
    expect(edgeDelta(TOP, TOP, BOTTOM, EDGE, SPEED)).toBe(-SPEED)
    expect(edgeDelta(40, TOP, BOTTOM, EDGE, SPEED)).toBe(-5)
    expect(edgeDelta(40, TOP, BOTTOM, EDGE, SPEED)).toBeGreaterThan(
      edgeDelta(20, TOP, BOTTOM, EDGE, SPEED),
    )
  })

  it('scrolls down near the bottom edge', () => {
    expect(edgeDelta(BOTTOM, TOP, BOTTOM, EDGE, SPEED)).toBe(SPEED)
    expect(edgeDelta(390, TOP, BOTTOM, EDGE, SPEED)).toBe(15)
  })

  it('clamps beyond the box so the speed stays bounded', () => {
    expect(edgeDelta(-120, TOP, BOTTOM, EDGE, SPEED)).toBe(-SPEED)
    expect(edgeDelta(950, TOP, BOTTOM, EDGE, SPEED)).toBe(SPEED)
  })

  it('halves the zone when the box is narrower than two edges', () => {
    expect(edgeDelta(0, 0, 40, EDGE, SPEED)).toBe(-SPEED)
    expect(edgeDelta(20, 0, 40, EDGE, SPEED)).toBe(0)
    expect(edgeDelta(40, 0, 40, EDGE, SPEED)).toBe(SPEED)
  })

  it('does nothing for a collapsed box', () => {
    expect(edgeDelta(10, 120, 120, EDGE, SPEED)).toBe(0)
  })
})
