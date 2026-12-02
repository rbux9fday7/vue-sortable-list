import type { SortableAxis } from '../types'

export interface EdgeScrollerOptions {
  axis: SortableAxis
  /** Distance in pixels from the edge that starts scrolling. Defaults to 56. */
  edge?: number
  /** Pixels per frame at the edge itself. Defaults to 18. */
  maxSpeed?: number
}

const SCROLLABLE = /auto|scroll|overlay/

/** Nearest ancestor that can actually scroll along `axis`, if any. */
function scrollParent(node: HTMLElement | null, axis: SortableAxis): HTMLElement | null {
  let current = node?.parentElement ?? null
  while (current && current !== document.body) {
    const style = getComputedStyle(current)
    const overflow = axis === 'vertical' ? style.overflowY : style.overflowX
    const canScroll = axis === 'vertical'
      ? current.scrollHeight > current.clientHeight
      : current.scrollWidth > current.clientWidth
    if (SCROLLABLE.test(overflow) && canScroll) return current
    current = current.parentElement
  }
  return null
}

/**
 * Scroll delta for a pointer position. Negative is towards the start of the
 * axis, positive towards the end, and the magnitude ramps up over the edge
 * zone so the list does not jump when the pointer crosses the threshold.
 */
export function edgeDelta(
  point: number,
  start: number,
  end: number,
  edge: number,
  maxSpeed: number,
): number {
  const span = end - start
  if (span <= 0) return 0
  const zone = Math.min(edge, span / 2)
  if (point < start + zone) {
    return -Math.round(maxSpeed * Math.min(1, (start + zone - point) / zone))
  }
  if (point > end - zone) {
    return Math.round(maxSpeed * Math.min(1, (point - (end - zone)) / zone))
  }
  return 0
}

/**
 * Frame loop that scrolls the drag container while the pointer rests near an
 * edge. Falls back to the window when no scrollable ancestor exists.
 */
export function createEdgeScroller({ axis, edge = 56, maxSpeed = 18 }: EdgeScrollerOptions) {
  let frame = 0
  let target: HTMLElement | null = null
  let x = 0
  let y = 0

  function tick(): void {
    const rect = target
      ? target.getBoundingClientRect()
      : new DOMRect(0, 0, window.innerWidth, window.innerHeight)
    const value = axis === 'vertical' ? y : x
    const start = axis === 'vertical' ? rect.top : rect.left
    const end = axis === 'vertical' ? rect.bottom : rect.right
    const delta = edgeDelta(value, start, end, edge, maxSpeed)

    if (delta !== 0) {
      if (target) {
        if (axis === 'vertical') target.scrollTop += delta
        else target.scrollLeft += delta
      } else if (axis === 'vertical') {
        window.scrollBy({ top: delta })
      } else {
        window.scrollBy({ left: delta })
      }
    }

    frame = window.requestAnimationFrame(tick)
  }

  return {
    start(anchor: HTMLElement | null): void {
      if (typeof window === 'undefined' || frame !== 0) return
      target = scrollParent(anchor, axis)
      frame = window.requestAnimationFrame(tick)
    },
    point(nextX: number, nextY: number): void {
      x = nextX
      y = nextY
    },
    stop(): void {
      if (frame !== 0) window.cancelAnimationFrame(frame)
      frame = 0
      target = null
    },
  }
}
