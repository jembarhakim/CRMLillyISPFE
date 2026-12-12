<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { opticalAdminApi } from '@/api/admin/optical'
import LucideIcon from '@/components/LucideIcon.vue'

const props = defineProps<{
  customerId: string
}>()

const loading = ref(false)
const readings = ref<any[]>([])
const showAdd = ref(false)
const rxPower = ref(-20.5)
const source = ref('manual')
const saving = ref(false)
const errorMsg = ref('')

const latest = computed(() => readings.value.length > 0 ? readings.value[readings.value.length - 1] : null)

const statusClass = (st?: string) => {
  if (st === 'critical') return 'bg-red-100 text-red-700 border-red-200'
  if (st === 'warning') return 'bg-amber-100 text-amber-800 border-amber-200'
  return 'bg-emerald-100 text-emerald-700 border-emerald-200'
}

async function loadTrend() {
  if (!props.customerId) return
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await opticalAdminApi().getCustomerTrend(props.customerId, 30)
    readings.value = Array.isArray(res?.data) ? res.data : []
  } catch (err: any) {
    errorMsg.value = err?.message || 'Gagal memuat tren redaman optik'
  } finally {
    loading.value = false
  }
}

async function saveReading() {
  saving.value = true
  try {
    await opticalAdminApi().ingestReading({
      customer_id: props.customerId,
      rx_power_dbm: Number(rxPower.value),
      source: source.value,
    })
    showAdd.value = false
    await loadTrend()
  } catch (err: any) {
    errorMsg.value = err?.message || 'Gagal mencatat redaman optik'
  } finally {
    saving.value = false
  }
}

const trendPoints = computed(() => {
  if (readings.value.length === 0) return ''
  const w = 500
  const h = 110
  // Map -10 dBm (top) down to -36 dBm (bottom)
  const mapY = (dbm: number) => {
    const clamped = Math.max(-36, Math.min(-10, dbm))
    return ((clamped - (-10)) / (-36 - (-10))) * (h - 20) + 10
  }
  if (readings.value.length === 1) {
    const y = mapY(readings.value[0].rx_power_dbm)
    return `0,${y.toFixed(1)} ${w},${y.toFixed(1)}`
  }
  return readings.value.map((r, i) => {
    const x = (i / (readings.value.length - 1)) * w
    const y = mapY(r.rx_power_dbm)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
})

watch(() => props.customerId, () => { void loadTrend() })
onMounted(() => { void loadTrend() })
</script>

<template>
  <div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div class="flex items-center gap-2">
        <LucideIcon name="Radio" :size="16" class="text-rose-600" />
        <h4 class="font-semibold text-sm text-gray-900">Redaman Optik ONU (dBm)</h4>
        <span v-if="latest" :class="statusClass(latest.status)" class="rounded border px-2 py-0.5 text-xs font-bold">
          {{ latest.rx_power_dbm.toFixed(2) }} dBm ({{ latest.status.toUpperCase() }})
        </span>
      </div>
      <UButton size="xs" color="gray" variant="soft" @click="showAdd = !showAdd">+ Input Redaman</UButton>
    </div>

    <div v-if="showAdd" class="mb-3 rounded-lg bg-gray-50 p-3 border border-gray-200 flex flex-wrap items-end gap-2">
      <div>
        <label class="block text-[11px] font-medium text-gray-600">Rx Power (dBm)</label>
        <UInput v-model.number="rxPower" type="number" step="0.1" size="xs" class="w-28" />
      </div>
      <div>
        <label class="block text-[11px] font-medium text-gray-600">Sumber</label>
        <select v-model="source" class="rounded border border-gray-300 bg-white px-2 py-1 text-xs text-gray-800">
          <option value="manual">Manual OPM</option>
          <option value="snmp">SNMP OLT</option>
          <option value="genieacs">GenieACS</option>
        </select>
      </div>
      <UButton size="xs" color="primary" :loading="saving" @click="saveReading">Simpan</UButton>
    </div>

    <p v-if="errorMsg" class="text-xs text-red-600 mb-2">{{ errorMsg }}</p>

    <div v-if="loading" class="h-28 flex items-center justify-center text-xs text-gray-400">Memuat tren redaman...</div>
    <div v-else-if="readings.length === 0" class="h-24 flex items-center justify-center rounded bg-gray-50 text-xs text-gray-500">
      Belum ada data pengukuran redaman optik untuk pelanggan ini.
    </div>
    <div v-else>
      <svg viewBox="0 0 500 110" class="w-full h-28 bg-slate-50 rounded-lg border border-gray-200">
        <!-- Threshold lines: -25 dBm (warning) & -28 dBm (critical) -->
        <line x1="0" y1="62" x2="500" y2="62" stroke="#f59e0b" stroke-dasharray="4 3" />
        <line x1="0" y1="73" x2="500" y2="73" stroke="#dc2626" stroke-dasharray="4 3" />
        <polyline fill="none" stroke="#be123c" stroke-width="2.5" :points="trendPoints" />
      </svg>
      <div class="mt-1 flex justify-between text-[11px] text-gray-500">
        <span>Total {{ readings.length }} sampel (30 hari)</span>
        <span class="text-amber-700">Garis oranye: Warning (-25 dBm) • Garis merah: Kritis (-28 dBm)</span>
      </div>
    </div>
  </div>
</template>
