import type { MaybeRefOrGetter } from 'vue'

export type SortableAxis = 'vertical' | 'horizontal'

export interface SortableOptions<T> {
  /**
   * The list to sort. The array is reordered in place, so pass a reactive
   * array (for example from a `ref` or a store state slice).
   */
  items: MaybeRefOrGetter<T[]>
  /** Travel direction of the items. Defaults to `vertical`. */
  axis?: SortableAxis
  /** Pointer distance in pixels before a drag is recognised. Defaults to 4. */
  threshold?: number
  /** Called once per committed move, after the array has been updated. */
  onReorder?: (from: number, to: number) => void
  /** Return `false` to pin an item, for example while it is saving. */
  canMove?: (item: T, index: number) => boolean
  /** Scroll the nearest scroll container while the pointer rests near an edge. */
  autoScroll?: boolean
}

export interface SortableListAttrs {
  role: 'listbox'
  'aria-multiselectable': 'false'
  'data-sortable-axis': SortableAxis
}

export interface SortableItemAttrs {
  tabindex: 0
  role: 'option'
  'aria-roledescription': 'sortable item'
  'aria-selected': boolean
  'data-sortable-item': ''
  'data-sortable-index': number
  onPointerdown: (event: PointerEvent) => void
  onKeydown: (event: KeyboardEvent) => void
}
