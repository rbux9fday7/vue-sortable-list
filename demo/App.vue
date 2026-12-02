<script setup lang="ts">
import { ref } from 'vue'
import { useSortableList } from '../src'

interface Row {
  id: number
  label: string
  pinned?: boolean
}

const rows = ref<Row[]>([
  { id: 1, label: 'Draft the outline' },
  { id: 2, label: 'Collect screenshots' },
  { id: 3, label: 'Changelog entry', pinned: true },
  { id: 4, label: 'Post to the blog' },
])

const { listAttrs, itemAttrs, registerItem, isDragging } = useSortableList<Row>({
  items: rows,
  threshold: 6,
  canMove: (row) => !row.pinned,
  onReorder: async (from, to) => {
    const next = [...rows.value]
    const response = await fetch('/api/order', {
      method: 'PUT',
      body: JSON.stringify({ from, to }),
    })
    if (!response.ok) rows.value = next
  },
})
</script>

<template>
  <section class="demo">
    <h2>Reading list</h2>
    <p class="hint">
      Drag a row, or focus one and press Space, then the arrow keys.
      <template v-if="isDragging">(sorting)</template>
    </p>

    <ul v-bind="listAttrs" class="rows">
      <li
        v-for="(row, index) in rows"
        :key="row.id"
        v-bind="itemAttrs(index)"
        :ref="(el) => registerItem(index, el)"
        class="row"
        :class="{ 'row--pinned': row.pinned }"
      >
        <span class="grip" aria-hidden="true">::</span>
        {{ row.label }}
        <small v-if="row.pinned">pinned</small>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.rows {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
  max-width: 26rem;
}

.row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 0.8rem;
  border: 1px solid #d6d3d1;
  border-radius: 6px;
  background: #fff;
  cursor: grab;
  transition: box-shadow 120ms ease;
}

.row:focus-visible {
  outline: 2px solid #4f46e5;
  outline-offset: 2px;
}

.row[aria-selected='true'] {
  box-shadow: 0 0 0 2px #4f46e5 inset;
}

.row--pinned {
  cursor: default;
  background: #fafaf9;
}

.grip {
  color: #a8a29e;
  font-family: ui-monospace, monospace;
}
</style>
