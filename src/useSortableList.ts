import { computed, onBeforeUnmount, ref, toValue } from 'vue'
import type { SortableItemAttrs, SortableListAttrs, SortableOptions } from './types'
import { createEdgeScroller } from './scroll/autoScroll'

/**
 * Move the entry at `from` to `to` and return the same array.
 * Out-of-range or no-op moves leave the array untouched.
 */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return items
  }
  const [moved] = items.splice(from, 1)
  items.splice(to, 0, moved)
  return items
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  activeIndex: number
  overIndex: number
  started: boolean
  rects: DOMRect[]
}

/** Resolve the item index whose midpoint is the first one past `coordinate`. */
function slotAt(rects: DOMRect[], axis: 'vertical' | 'horizontal', coordinate: number): number {
  let slot = 0
  for (const rect of rects) {
    const middle = axis === 'vertical' ? rect.top + rect.height / 2 : rect.left + rect.width / 2
    if (coordinate < middle) break
    slot += 1
  }
  return slot
}

export function useSortableList<T>(options: SortableOptions<T>) {
  const axis = options.axis ?? 'vertical'
  const threshold = Math.max(0, options.threshold ?? 4)

  const activeIndex = ref(-1)
  const overIndex = ref(-1)
  const isDragging = ref(false)

  const elements = new Map<number, HTMLElement>()
  const scroller = options.autoScroll ? createEdgeScroller({ axis }) : null
  let drag: DragState | null = null
  let delta = 0
  let keyboardMode = false

  function items(): T[] {
    return toValue(options.items)
  }

  function canMove(index: number): boolean {
    const list = items()
    if (index < 0 || index >= list.length) return false
    return options.canMove?.(list[index], index) ?? true
  }

  function registerItem(index: number, element: unknown): void {
    if (element instanceof HTMLElement) elements.set(index, element)
    else elements.delete(index)
  }

  function measure(): DOMRect[] {
    const rects: DOMRect[] = []
    for (let i = 0; i < items().length; i += 1) {
      const element = elements.get(i)
      rects.push(element ? element.getBoundingClientRect() : new DOMRect())
    }
    return rects
  }

  function applyOffset(element: HTMLElement): void {
    element.style.transform = axis === 'vertical' ? `translateY(${delta}px)` : `translateX(${delta}px)`
    element.style.willChange = 'transform'
  }

  function clearOffset(element: HTMLElement | undefined): void {
    if (!element) return
    element.style.transform = ''
    element.style.willChange = ''
  }

  function startDrag(index: number, pointerId: number, x: number, y: number): void {
    drag = {
      pointerId,
      startX: x,
      startY: y,
      activeIndex: index,
      overIndex: index,
      started: false,
      rects: measure(),
    }
  }

  function markStarted(): void {
    if (!drag || drag.started) return
    drag.started = true
    isDragging.value = true
    activeIndex.value = drag.activeIndex
    overIndex.value = drag.activeIndex
  }

  function onPointerMove(event: PointerEvent): void {
    if (!drag || event.pointerId !== drag.pointerId) return
    const x = event.clientX
    const y = event.clientY
    if (!drag.started) {
      const travelled = Math.hypot(x - drag.startX, y - drag.startY)
      if (travelled < threshold) return
      markStarted()
    }
    event.preventDefault()
    scroller?.point(x, y)

    const coordinate = axis === 'vertical' ? y : x
    const origin = axis === 'vertical' ? drag.startY : drag.startX
    delta = coordinate - origin

    const element = elements.get(drag.activeIndex)
    if (element) applyOffset(element)

    const rawSlot = slotAt(drag.rects, axis, coordinate)
    const target = rawSlot > drag.activeIndex ? rawSlot - 1 : rawSlot
    drag.overIndex = Math.min(Math.max(target, 0), items().length - 1)
    overIndex.value = drag.overIndex
  }

  function finish(commit: boolean): void {
    if (!drag) return
    const { activeIndex: from, overIndex: to, pointerId, started } = drag
    const element = elements.get(from)
    drag = null
    isDragging.value = false
    activeIndex.value = -1
    overIndex.value = -1
    delta = 0
    clearOffset(element)
    scroller?.stop()
    detach()

    if (element?.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId)
    if (!commit || !started || from === to) return
    if (!canMove(from) || !canMove(to)) return
    moveItem(items(), from, to)
    options.onReorder?.(from, to)
  }

  function attach(): void {
    window.addEventListener('pointermove', onPointerMove, { passive: false })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerCancel)
    window.addEventListener('scroll', onScroll, true)
  }

  function detach(): void {
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerCancel)
    window.removeEventListener('scroll', onScroll, true)
  }

  function onPointerUp(event: PointerEvent): void {
    if (drag && event.pointerId === drag.pointerId) finish(true)
  }

  function onPointerCancel(): void {
    finish(false)
  }

  function onScroll(): void {
    if (!drag) return
    drag.rects = measure()
  }

  function onPointerDown(event: PointerEvent, index: number): void {
    if (typeof window === 'undefined') return
    if (event.button !== 0 && event.pointerType === 'mouse') return
    if (!canMove(index)) return
    keyboardMode = false
    const target = event.currentTarget as HTMLElement | null
    target?.setPointerCapture?.(event.pointerId)
    startDrag(index, event.pointerId, event.clientX, event.clientY)
    scroller?.start(elements.get(index) ?? null)
    attach()
  }

  function onKeydown(event: KeyboardEvent, index: number): void {
    const grabbed = isDragging.value && activeIndex.value === index

    if (!grabbed) {
      if (event.key === ' ' || event.key === 'Enter') {
        if (!canMove(index)) return
        event.preventDefault()
        keyboardMode = true
        drag = {
          pointerId: -1,
          startX: 0,
          startY: 0,
          activeIndex: index,
          overIndex: index,
          started: true,
          rects: measure(),
        }
        isDragging.value = true
        activeIndex.value = index
        overIndex.value = index
      }
      return
    }

    const step = event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1
      : event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1
        : 0

    if (step !== 0) {
      event.preventDefault()
      const next = Math.min(Math.max(index + step, 0), items().length - 1)
      if (next === index || !canMove(next)) return
      moveItem(items(), index, next)
      overIndex.value = next
      drag = drag ? { ...drag, activeIndex: next, overIndex: next } : null
      options.onReorder?.(index, next)
      return
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      finish(true)
      return
    }

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      finish(true)
    }
  }

  const listAttrs = computed<SortableListAttrs>(() => ({
    role: 'listbox',
    'aria-multiselectable': 'false',
    'data-sortable-axis': axis,
  }))

  function itemAttrs(index: number): SortableItemAttrs {
    return {
      tabindex: 0,
      role: 'option',
      'aria-roledescription': 'sortable item',
      'aria-selected': activeIndex.value === index && keyboardMode,
      'data-sortable-item': '',
      'data-sortable-index': index,
      onPointerdown: (event: PointerEvent) => onPointerDown(event, index),
      onKeydown: (event: KeyboardEvent) => onKeydown(event, index),
    }
  }

  onBeforeUnmount(() => {
    finish(false)
    elements.clear()
  })

  return {
    /** Spread on the list container. */
    listAttrs,
    /** Spread on each item; register the element for measurement. */
    itemAttrs,
    registerItem,
    activeIndex,
    overIndex,
    isDragging,
  }
}
