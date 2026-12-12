<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { bandwidthAdminApi } from '@/api/admin/bandwidth'
import { portalExtraCustomerApi } from '@/api/customer/portalExtra'
import LucideIcon from '@/components/LucideIcon.vue'

const props = withDefaults(defineProps<{
  mode: 'admin' | 'customer'
  customerId?: string
}>(), {
  mode: 'customer',
  customerId: '',
})

const range = ref<'24h' | '7d' | '30d'>('24h')
const loading = ref(false)
const errorMsg = ref('')
const points = ref<any[]>([])
const stats = ref({
  avg_rx_mbps: 0,
  avg_tx_mbps: 0,
  peak_rx_mbps: 0,
  peak_tx_mbps: 0,
  current_rx_mbps: 0,
  current_tx_mbps: 0,
  sample_count: 0,
})

const showSampleForm = ref(false)
const sampleRxMbps = ref(25)
const sampleTxMbps = ref(12)
const savingSample = ref(false)

async function loadData() {
  if (props.mode === 'admin' && !props.customerId) return
  loading.value = true
  errorMsg.value = ''
  try {
    const res = props.mode === 'admin'
      ? await bandwidthAdminApi().getCustomerBandwidth(props.customerId, range.value)
      : await portalExtraCustomerApi().getBandwidth(range.value)
    const data = res?.data || {}
    points.value = Array.isArray(data.points) ? data.points : []
    stats.value = { ...stats.value, ...(data.stats || {}) }
  } catch (err: any) {
    errorMsg.value = err?.message || 'Gagal memuat grafik bandwidth MRTG'
  } finally {
    loading.value = false
  }
}

async function addManualSample() {
  if (!props.customerId) return
  savingSample.value = true
  try {
    await bandwidthAdminApi().ingestSamples({
      customer_id: props.customerId,
      rx_bps: Math.round(Number(sampleRxMbps.value || 0) * 1_000_000),
      tx_bps: Math.round(Number(sampleTxMbps.value || 0) * 1_000_000),
      source: 'manual',
    })
    showSampleForm.value = false
    await loadData()
  } catch (err: any) {
    errorMsg.value = err?.message || 'Gagal menyimpan sampel'
  } finally {
    savingSample.value = false
  }
}

const maxVal = computed(() => {
  let m = 1
  for (const p of points.value) {
    if (p.rx_mbps > m) m = p.rx_mbps
    if (p.tx_mbps > m) m = p.tx_mbps
  }
  return Math.ceil(m * 1.15)
})

const buildPolyline = (field: 'rx_mbps' | 'tx_mbps') => {
  if (points.value.length === 0) return ''
  const w = 520
  const h = 130
  if (points.value.length === 1) {
    const y = h - (points.value[0][field] / maxVal.value) * (h - 20) - 10
    return `0,${y.toFixed(1)} ${w},${y.toFixed(1)}`
  }
  return points.value.map((p, idx) => {
    const x = (idx / (points.value.length - 1)) * w
    const y = h - (p[field] / maxVal.value) * (h - 20) - 10
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
}

watch(() => [props.customerId, range.value], () => { void loadData() })
onMounted(() => { void loadData() })
</script>

<template>
  <div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div>
        <h4 class="font-semibold text-gray-900 flex items-center gap-2 text-sm">
          <LucideIcon name="Activity" :size="16" class="text-indigo-600" />
          Grafik Pemakaian Bandwidth (MRTG)
        </h4>
        <p class="text-xs text-gray-500">Retensi 30 hari • Download (Rx) & Upload (Tx) dalam Mbps</p>
      </div>
      <div class="flex items-center gap-1.5">
        <button
          v-for="opt in (['24h', '7d', '30d'] as const)"
          :key="opt"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium border transition-colors"
          :class="range === opt ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'"
          @click="range = opt"
        >
          {{ opt === '24h' ? 'Harian (24j)' : opt === '7d' ? 'Mingguan (7h)' : 'Bulanan (30h)' }}
        </button>
        <UButton
          v-if="mode === 'admin'"
          size="xs"
          color="gray"
          variant="soft"
          @click="showSampleForm = !showSampleForm"
        >
          + Sampel
        </UButton>
      </div>
    </div>

    <div v-if="showSampleForm && mode === 'admin'" class="mb-3 rounded-lg bg-gray-50 p-3 border border-gray-200 flex flex-wrap items-end gap-2">
      <div>
        <label class="block text-[11px] font-medium text-gray-600">Download Rx (Mbps)</label>
        <UInput v-model.number="sampleRxMbps" type="number" step="0.1" size="xs" class="w-28" />
      </div>
      <div>
        <label class="block text-[11px] font-medium text-gray-600">Upload Tx (Mbps)</label>
        <UInput v-model.number="sampleTxMbps" type="number" step="0.1" size="xs" class="w-28" />
      </div>
      <UButton size="xs" color="primary" :loading="savingSample" @click="addManualSample">Simpan Sampel</UButton>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 text-xs">
      <div class="rounded-lg bg-blue-50 p-2 border border-blue-100">
        <p class="text-blue-700">Download Saat Ini</p>
        <p class="font-bold text-blue-900 text-sm">{{ stats.current_rx_mbps }} Mbps</p>
      </div>
      <div class="rounded-lg bg-emerald-50 p-2 border border-emerald-100">
        <p class="text-emerald-700">Upload Saat Ini</p>
        <p class="font-bold text-emerald-900 text-sm">{{ stats.current_tx_mbps }} Mbps</p>
      </div>
      <div class="rounded-lg bg-gray-50 p-2 border border-gray-200">
        <p class="text-gray-600">Rata-rata (Rx / Tx)</p>
        <p class="font-bold text-gray-900 text-sm">{{ stats.avg_rx_mbps }} / {{ stats.avg_tx_mbps }} Mbps</p>
      </div>
      <div class="rounded-lg bg-amber-50 p-2 border border-amber-100">
        <p class="text-amber-700">Puncak (Rx / Tx)</p>
        <p class="font-bold text-amber-900 text-sm">{{ stats.peak_rx_mbps }} / {{ stats.peak_tx_mbps }} Mbps</p>
      </div>
    </div>

    <p v-if="errorMsg" class="text-xs text-red-600 mb-2">{{ errorMsg }}</p>

    <div v-if="loading" class="h-36 flex items-center justify-center text-xs text-gray-400">Memuat data bandwidth...</div>
    <div v-else-if="points.length === 0" class="h-32 flex items-center justify-center rounded-lg bg-gray-50 text-xs text-gray-500">
      Belum ada sampel traffic pada rentang waktu ini ({{ range }}).
    </div>
    <div v-else>
      <svg viewBox="0 0 520 140" class="w-full h-36 bg-slate-50 rounded-lg border border-gray-200 overflow-visible">
        <line x1="0" y1="35" x2="520" y2="35" stroke="#e2e8f0" stroke-dasharray="3 3" />
        <line x1="0" y1="75" x2="520" y2="75" stroke="#e2e8f0" stroke-dasharray="3 3" />
        <line x1="0" y1="115" x2="520" y2="115" stroke="#e2e8f0" stroke-dasharray="3 3" />
        <polyline fill="none" stroke="#2563eb" stroke-width="2.5" :points="buildPolyline('rx_mbps')" />
        <polyline fill="none" stroke="#10b981" stroke-width="2.2" :points="buildPolyline('tx_mbps')" />
      </svg>
      <div class="mt-1.5 flex items-center justify-between text-[11px] text-gray-500">
        <span>{{ points[0]?.label }}</span>
        <div class="flex items-center gap-3">
          <span class="flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-blue-600 inline-block" /> Download (Rx)</span>
          <span class="flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-emerald-500 inline-block" /> Upload (Tx)</span>
        </div>
        <span>{{ points[points.length - 1]?.label }}</span>
      </div>
    </div>
  </div>
</template>
