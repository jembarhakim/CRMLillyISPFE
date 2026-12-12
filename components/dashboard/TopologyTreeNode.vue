<script setup lang="ts">
import LucideIcon from '@/components/LucideIcon.vue'

export interface TopoNode {
  id: string
  parent_id?: string | null
  node_type: string
  name: string
  code: string
  latitude?: number | null
  longitude?: number | null
  ip_address?: string | null
  total_ports: number
  used_ports: number
  damaged_ports: number
  available_ports: number
  occupancy_pct: number
  capacity_color: 'green' | 'yellow' | 'red'
  sales_alert?: boolean
  status: string
  customer_count?: number
  children?: TopoNode[]
}

const props = defineProps<{
  node: TopoNode
  depth?: number
}>()

const emit = defineEmits<{
  (e: 'add-child', node: TopoNode): void
  (e: 'edit', node: TopoNode): void
  (e: 'delete', node: TopoNode): void
}>()

const expanded = ref(true)
const level = computed(() => props.depth || 0)

const typeBadgeClass = (t: string) => {
  switch (t) {
    case 'server': return 'bg-slate-800 text-white'
    case 'router': return 'bg-indigo-100 text-indigo-800'
    case 'olt': return 'bg-purple-100 text-purple-800'
    case 'odc': return 'bg-blue-100 text-blue-800'
    default: return 'bg-emerald-100 text-emerald-800'
  }
}

const capBadgeClass = (color: string) => {
  if (color === 'red') return 'bg-red-100 text-red-700 border-red-200'
  if (color === 'yellow') return 'bg-amber-100 text-amber-800 border-amber-200'
  return 'bg-emerald-100 text-emerald-700 border-emerald-200'
}
</script>

<template>
  <div :style="{ marginLeft: `${Math.min(level * 20, 80)}px` }" class="mb-2">
    <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2.5 shadow-sm hover:border-[#d9a1a3]">
      <div class="flex items-center gap-2 min-w-0">
        <button
          v-if="node.children && node.children.length > 0"
          type="button"
          class="rounded p-1 text-gray-500 hover:bg-gray-100"
          @click="expanded = !expanded"
        >
          <LucideIcon :name="expanded ? 'ChevronDown' : 'ChevronRight'" :size="16" />
        </button>
        <span v-else class="w-6 inline-block" />

        <span :class="typeBadgeClass(node.node_type)" class="rounded px-2 py-0.5 text-[11px] font-bold uppercase">
          {{ node.node_type }}
        </span>
        <span class="font-semibold text-gray-900 truncate">{{ node.name }}</span>
        <span class="text-xs font-mono text-gray-500">({{ node.code }})</span>
        <span v-if="node.ip_address" class="text-xs text-gray-400">• {{ node.ip_address }}</span>
      </div>

      <div class="flex items-center gap-2">
        <span
          v-if="node.total_ports > 0"
          :class="capBadgeClass(node.capacity_color)"
          class="rounded border px-2 py-0.5 text-xs font-semibold"
        >
          Port {{ node.used_ports }}/{{ node.total_ports }} (Sisa {{ node.available_ports }})
        </span>
        <span v-if="node.customer_count" class="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
          {{ node.customer_count }} plg
        </span>
        <UButton size="xs" color="gray" variant="ghost" icon="i-heroicons-plus" title="Tambah Child" @click="emit('add-child', node)" />
        <UButton size="xs" color="blue" variant="ghost" icon="i-heroicons-pencil-square" title="Ubah Node" @click="emit('edit', node)" />
        <UButton size="xs" color="red" variant="ghost" icon="i-heroicons-trash" title="Hapus Node" @click="emit('delete', node)" />
      </div>
    </div>

    <div v-if="expanded && node.children && node.children.length > 0" class="mt-1.5 border-l-2 border-dashed border-gray-200 pl-2">
      <TopologyTreeNode
        v-for="child in node.children"
        :key="child.id"
        :node="child"
        :depth="level + 1"
        @add-child="emit('add-child', $event)"
        @edit="emit('edit', $event)"
        @delete="emit('delete', $event)"
      />
    </div>
  </div>
</template>
