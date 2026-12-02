# vue-sortable-list

A small Vue 3 composable that turns a plain `v-for` list into a sortable one.
Pointer moves reorder entries while dragging, and the same list is operable
from the keyboard without a separate code path.

I wrote it because most sortable libraries ship a component, a wrapper, and an
opinion about your markup. This one is a composable: you own the list element,
the item element, and the styles. Only the behaviour lives here.

- No dependency beyond Vue.
- Reorders the source array in place, so `v-for` just works.
- Pointer Events with a movement threshold, so clicks still reach your buttons.
- Space/Enter grab, arrows move, Escape ends, driven by the same state machine.
- `canMove` lets you pin rows that are saving or read-only.

## Install

```sh
pnpm add vue-sortable-list
```

Peer dependency: `vue >= 3.4`.

## Usage

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useSortableList } from 'vue-sortable-list'

const rows = ref([
  { id: 1, label: 'Write the changelog' },
  { id: 2, label: 'Ship the release' },
  { id: 3, label: 'Tell the users' },
])

const { listAttrs, itemAttrs, registerItem } = useSortableList({
  items: rows,
  threshold: 6,
  onReorder: (from, to) => console.info(`row ${from} -> ${to}`),
})
</script>

<template>
  <ul v-bind="listAttrs" class="rows">
    <li
      v-for="(row, index) in rows"
      :key="row.id"
      v-bind="itemAttrs(index)"
      :ref="(el) => registerItem(index, el)"
    >
      {{ row.label }}
    </li>
  </ul>
</template>
```

`itemAttrs` already sets `tabindex`, the ARIA role, and the handlers. If you
need a drag handle instead of the whole row, attach `onPointerdown` from
`itemAttrs` to the handle and leave the row passive.

### Options

| Option      | Type                                      | Default    | Notes                                              |
| ----------- | ----------------------------------------- | ---------- | -------------------------------------------------- |
| `items`     | `MaybeRefOrGetter<T[]>`                   | required   | Reordered in place.                                |
| `axis`      | `'vertical' \| 'horizontal'`              | `vertical` | Travel direction.                                  |
| `threshold` | `number`                                  | `4`        | Pixels before a drag starts.                       |
| `canMove`   | `(item: T, index: number) => boolean`     | —          | `false` pins an item.                              |
| `autoScroll`| `boolean`                                 | `false`    | Scroll the nearest scroll container near an edge.  |
| `onReorder` | `(from: number, to: number) => void`      | —          | Runs after the move. Persist here, then undo on failure. |

With `autoScroll` on, the pointer resting within 56px of the container edge
scrolls it at up to 18px per frame, ramping with depth. The nearest scrollable
ancestor is used, and the window when there is none.

### Returned state

| Key            | Type                     | Notes                                  |
| -------------- | ------------------------ | -------------------------------------- |
| `listAttrs`    | `ComputedRef<object>`    | Spread on the container.               |
| `itemAttrs`    | `(index) => object`      | Spread on each item; keeps ARIA in sync. |
| `registerItem` | `(index, el) => void`    | Template ref; used for measurement.    |
| `isDragging`   | `Ref<boolean>`           | True while a drag is active.           |
| `activeIndex`  | `Ref<number>`            | Index being dragged, `-1` when idle.   |
| `overIndex`    | `Ref<number>`            | Current drop target.                   |

Because this is a composable there are **no slots**: the item content is
whatever your `v-for` renders, and `activeIndex` is all the styling hook you
need for a grabbed row.

## Demo

`demo/App.vue` is a two-minute repro of the snippet above with a pinned row.
Drop it into any Vite + Vue app, or copy the `<style>` block for the transitions.

## Layout

```
src/
  types.ts            public option and attribute types
  useSortableList.ts  drag state machine, geometry, keyboard path
  index.ts            entrypoint
demo/App.vue          minimal demo
```

`moveItem` is exported separately if you need the same move from a menu action.

## Accessibility notes

The container is a `listbox` and items are `option`s. Grabbing is announced via
`aria-selected`, and the keyboard path reorders as you move, so focus never
gets detached from the DOM. Screen readers that implement listbox navigation
therefore follow the reorder instead of resetting to the first item.

## License

MIT
