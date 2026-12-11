<template>
  <div class="space-y-4">
    <!-- Locked Warning Banner (WO-05) -->
    <div
      v-if="ticket?.is_locked"
      class="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between"
    >
      <span>
        Work Order ini sudah <strong>diverifikasi & dikunci</strong> oleh koordinator. Perubahan lapangan dinonaktifkan.
      </span>
      <span class="px-2 py-0.5 rounded bg-emerald-200 text-emerald-900 font-semibold">LOCKED</span>
    </div>

    <!-- Rejected Alert Banner (WO-09) -->
    <div
      v-if="ticket?.wo_stage === 'rejected' && ticket?.rejection_reason"
      class="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs"
    >
      <p class="font-semibold">Laporan Ditolak Koordinator:</p>
      <p class="mt-0.5">{{ ticket.rejection_reason }}</p>
    </div>

    <!-- WO-04 Quick Contact & Navigation Bar -->
    <div class="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 class="text-sm font-semibold text-gray-900">Aksi Cepat Pelanggan (Mobile Teknisi)</h4>
          <p class="text-xs text-gray-600">
            {{ ticket?.customer_name || 'Pelanggan' }} — {{ ticket?.customer_address || 'Alamat belum tercatat' }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <a
            v-if="cleanPhone"
            :href="`tel:${cleanPhone}`"
            class="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Telepon
          </a>
          <a
            v-if="waPhone"
            :href="`https://wa.me/${waPhone}`"
            target="_blank"
            rel="noopener"
            class="px-3 py-1.5 text-xs font-medium bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            WhatsApp
          </a>
          <a
            v-if="mapsUrl"
            :href="mapsUrl"
            target="_blank"
            rel="noopener"
            class="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Buka Google Maps
          </a>
        </div>
      </div>
    </div>

    <!-- WO-05 Formal WO Stage State Machine Stepper -->
    <div class="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 class="text-sm font-semibold text-gray-900">Alur Status Work Order (WO-05)</h4>
          <p class="text-xs text-gray-500">Status saat ini: <strong class="uppercase">{{ currentStage }}</strong></p>
        </div>
        <button
          type="button"
          @click="loadLogs"
          class="px-2.5 py-1 text-xs border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
        >
          Riwayat GPS ({{ statusLogs.length }})
        </button>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          v-for="st in stages"
          :key="st.key"
          type="button"
          :disabled="effectiveReadOnly || updatingStage || currentStage === st.key"
          @click="transitionStage(st.key)"
          class="px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-50"
          :class="currentStage === st.key ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'"
        >
          {{ st.label }}
        </button>
      </div>

      <div v-if="statusLogs.length > 0" class="text-[11px] text-gray-600 space-y-1 max-h-28 overflow-y-auto pt-1 border-t">
        <div v-for="lg in statusLogs" :key="lg.id" class="flex flex-wrap justify-between gap-2">
          <span>{{ lg.from_status }} → <strong>{{ lg.to_status }}</strong> {{ lg.reason ? `(${lg.reason})` : '' }}</span>
          <span>
            {{ lg.latitude != null ? `GPS ${lg.latitude.toFixed(5)},${lg.longitude?.toFixed(5)}` : '' }}
            {{ new Date(lg.created_at).toLocaleString('id-ID') }}
          </span>
        </div>
      </div>
    </div>

    <!-- WO-06 Field Report (Redaman Optik + GPS + Offline Draft) -->
    <div class="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 class="text-sm font-semibold text-gray-900">Laporan Lapangan Terstruktur (WO-06)</h4>
          <p class="text-xs text-gray-500">Draft tersimpan otomatis di perangkat saat sinyal lemah.</p>
        </div>
        <span v-if="draftRestored" class="px-2 py-0.5 rounded-full text-[11px] bg-amber-100 text-amber-800 font-medium">
          Draft Offline Dipulihkan
        </span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Redaman Optik (dBm)</label>
          <input
            v-model.number="fieldForm.optical_power_dbm"
            type="number"
            step="0.01"
            placeholder="mis: -19.5"
            :disabled="effectiveReadOnly"
            class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900 disabled:bg-gray-100"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Latitude GPS</label>
          <input
            v-model.number="fieldForm.latitude"
            type="number"
            step="any"
            :disabled="effectiveReadOnly"
            class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900 disabled:bg-gray-100"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Longitude GPS</label>
          <input
            v-model.number="fieldForm.longitude"
            type="number"
            step="any"
            :disabled="effectiveReadOnly"
            class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900 disabled:bg-gray-100"
          />
        </div>
      </div>

      <div>
        <label class="block text-xs font-medium text-gray-700 mb-1">Catatan Teknis Lapangan</label>
        <textarea
          v-model="fieldForm.notes"
          rows="2"
          :disabled="effectiveReadOnly"
          placeholder="Hasil pengecekan redaman, sambungan, atau tindakan di lokasi..."
          class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900 disabled:bg-gray-100"
        />
      </div>

      <div v-if="!effectiveReadOnly" class="flex flex-wrap gap-2">
        <button
          type="button"
          @click="captureGPS"
          class="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50"
        >
          Ambil GPS Saat Ini
        </button>
        <button
          type="button"
          @click="submitFieldReport"
          :disabled="savingReport"
          class="px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {{ savingReport ? 'Menyimpan...' : 'Simpan Laporan Lapangan' }}
        </button>
      </div>
    </div>

    <!-- INV-03 Consumable Materials on Ticket -->
    <div class="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
      <div class="flex items-center justify-between">
        <div>
          <h4 class="text-sm font-semibold text-gray-900">Pemakaian Material Habis Pakai (INV-03)</h4>
          <p class="text-xs text-gray-500">Otomatis membuat transaksi keluar gudang saat disimpan.</p>
        </div>
      </div>

      <div v-if="recordedMaterials.length > 0" class="text-xs space-y-1 bg-slate-50 p-2.5 rounded-lg border">
        <div v-for="m in recordedMaterials" :key="m.id" class="flex justify-between">
          <span>{{ m.item?.name || m.item_id }}</span>
          <span class="font-semibold">{{ m.qty }} {{ m.unit }}</span>
        </div>
      </div>

      <div v-if="!effectiveReadOnly" class="grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
        <div class="md:col-span-2">
          <label class="block text-xs font-medium text-gray-700 mb-1">Material Katalog</label>
          <select
            v-model="materialDraft.item_id"
            class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900"
          >
            <option value="">Pilih material...</option>
            <option v-for="it in catalogItems" :key="it.id" :value="it.id">
              {{ it.name }} ({{ it.default_unit || 'PCS' }})
            </option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Qty</label>
          <input
            v-model.number="materialDraft.qty"
            type="number"
            min="1"
            class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900"
          />
        </div>
        <button
          type="button"
          @click="saveMaterial"
          :disabled="savingMaterial || !materialDraft.item_id || materialDraft.qty < 1"
          class="px-3 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          {{ savingMaterial ? 'Menyimpan...' : '+ Catat Material' }}
        </button>
      </div>
    </div>

    <!-- INV-03B Ganti Router Pelanggan -->
    <div v-if="ticket?.classification_id !== 'dismantle'" class="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
      <div>
        <h4 class="text-sm font-semibold text-gray-900">Ganti Router Pelanggan (INV-03B)</h4>
        <p class="text-xs text-gray-500">
          Router lama saat ini: <strong class="font-mono">{{ currentRouterMac || 'Belum terdeteksi' }}</strong>
        </p>
      </div>

      <div v-if="!effectiveReadOnly" class="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Router Pengganti (In Stock) *</label>
          <select
            v-model="replaceForm.new_asset_item_id"
            class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900"
          >
            <option value="">Pilih router stok...</option>
            <option v-for="ai in inStockItems" :key="ai.id" :value="ai.id">
              {{ ai.asset?.brand || '' }} {{ ai.asset?.model || '' }} — {{ ai.mac_address }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Status Router Lama</label>
          <select
            v-model="replaceForm.old_status"
            class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900"
          >
            <option value="damaged">Damaged (Rusak)</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
        <div class="flex flex-col gap-2">
          <label class="inline-flex items-center gap-1.5 text-xs text-gray-700">
            <input v-model="replaceForm.sync_mikrotik" type="checkbox" class="rounded" />
            Update MAC di MikroTik
          </label>
          <button
            type="button"
            @click="submitReplaceRouter"
            :disabled="replacingRouter || !replaceForm.new_asset_item_id"
            class="px-3 py-2 text-xs font-medium bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50"
          >
            {{ replacingRouter ? 'Memproses...' : 'Eksekusi Ganti Router' }}
          </button>
        </div>
      </div>
    </div>

    <!-- INV-03C Penarikan Aset Dismantle -->
    <div v-if="ticket?.classification_id === 'dismantle'" class="bg-orange-50 border border-orange-200 rounded-xl p-4 space-y-3">
      <div>
        <h4 class="text-sm font-semibold text-orange-950">Konfirmasi Penarikan Aset Dismantle (INV-03C)</h4>
        <p class="text-xs text-orange-800">Kembalikan router & adaptor ke stok gudang serta nonaktifkan layanan pelanggan.</p>
      </div>

      <div v-if="!effectiveReadOnly" class="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">MAC / Barcode Router Ditarik *</label>
          <input
            v-model.trim="dismantleForm.mac_address"
            type="text"
            placeholder="XX:XX:XX:XX:XX:XX"
            class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Kondisi Akhir Aset</label>
          <select
            v-model="dismantleForm.target_status"
            class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900"
          >
            <option value="in_stock">Baik (in_stock)</option>
            <option value="maintenance">Perlu Cek (maintenance)</option>
            <option value="damaged">Rusak (damaged)</option>
          </select>
        </div>
        <div class="space-y-1.5">
          <label class="inline-flex items-center gap-1.5 text-xs text-gray-700">
            <input v-model="dismantleForm.adaptor_returned" type="checkbox" class="rounded" />
            Adaptor ikut ditarik
          </label>
          <button
            type="button"
            @click="submitDismantleReturn"
            :disabled="returningDismantle || !dismantleForm.mac_address"
            class="w-full px-3 py-2 text-xs font-medium bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50"
          >
            {{ returningDismantle ? 'Memproses...' : 'Konfirmasi Penarikan Aset' }}
          </button>
        </div>
      </div>
    </div>

    <!-- WO-07 Digital Signature & Berita Acara PDF -->
    <SignatureCanvas
      :ticket-id="ticketId"
      :ticket="ticket"
      :read-only="effectiveReadOnly"
      @saved="() => emit('updated')"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ticketsApi } from '@/api/tickets'
import { useApiHost } from '@/composables/useApiHost'
import { useAuthStore } from '@/stores/auth'
import { useCustomToast } from '@/composables/useCustomToast'
import SignatureCanvas from '@/components/tickets/SignatureCanvas.vue'

const props = defineProps<{
  ticketId: number
  ticket?: Record<string, any> | null
  readOnly?: boolean
}>()

const emit = defineEmits<{
  updated: []
}>()

const toast = useCustomToast()
const apiHost = useApiHost()
const authStore = useAuthStore()

const effectiveReadOnly = computed(() => Boolean(props.readOnly || props.ticket?.is_locked))
const currentStage = computed(() => (props.ticket?.wo_stage || 'open').toLowerCase())

const stages = [
  { key: 'accepted', label: 'Diterima' },
  { key: 'otw', label: 'OTW' },
  { key: 'in_progress', label: 'Pengerjaan' },
  { key: 'completed', label: 'Selesai' },
]

const cleanPhone = computed(() => (props.ticket?.customer_phone || '').replace(/[^0-9+]/g, ''))
const waPhone = computed(() => {
  let digits = (props.ticket?.customer_phone || '').replace(/[^0-9]/g, '')
  if (digits.startsWith('0')) digits = '62' + digits.slice(1)
  return digits
})
const mapsUrl = computed(() => {
  const lat = props.ticket?.report_latitude ?? props.ticket?.gps_lat
  const lng = props.ticket?.report_longitude ?? props.ticket?.gps_lng
  if (lat != null && lng != null) return `https://maps.google.com/?q=${lat},${lng}`
  if (props.ticket?.customer_address) return `https://maps.google.com/?q=${encodeURIComponent(props.ticket.customer_address)}`
  return ''
})

const statusLogs = ref<any[]>([])
const updatingStage = ref(false)
const savingReport = ref(false)
const draftRestored = ref(false)

const draftKey = computed(() => `wo_field_draft_${props.ticketId}`)

const fieldForm = reactive<{
  optical_power_dbm: number | undefined
  latitude: number | undefined
  longitude: number | undefined
  notes: string
}>({
  optical_power_dbm: props.ticket?.optical_power_dbm ?? undefined,
  latitude: props.ticket?.report_latitude ?? props.ticket?.gps_lat ?? undefined,
  longitude: props.ticket?.report_longitude ?? props.ticket?.gps_lng ?? undefined,
  notes: props.ticket?.technician_note ?? '',
})

watch(fieldForm, (val) => {
  if (!process.client || effectiveReadOnly.value) return
  try {
    localStorage.setItem(draftKey.value, JSON.stringify(val))
  } catch (_) {}
}, { deep: true })

function restoreDraft() {
  if (!process.client) return
  try {
    const raw = localStorage.getItem(draftKey.value)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed.optical_power_dbm !== undefined) fieldForm.optical_power_dbm = parsed.optical_power_dbm
    if (parsed.latitude !== undefined) fieldForm.latitude = parsed.latitude
    if (parsed.longitude !== undefined) fieldForm.longitude = parsed.longitude
    if (parsed.notes) fieldForm.notes = parsed.notes
    draftRestored.value = true
  } catch (_) {}
}

function getCurrentCoords(): Promise<{ latitude: number; longitude: number } | null> {
  if (!process.client || !navigator.geolocation) return Promise.resolve(null)
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 5000 }
    )
  })
}

async function captureGPS() {
  const coords = await getCurrentCoords()
  if (!coords) {
    toast.warning('GPS', 'Tidak dapat mengambil lokasi browser')
    return
  }
  fieldForm.latitude = Number(coords.latitude.toFixed(6))
  fieldForm.longitude = Number(coords.longitude.toFixed(6))
  toast.success('GPS Diambil', `${fieldForm.latitude}, ${fieldForm.longitude}`)
}

async function loadLogs() {
  try {
    const res: any = await ticketsApi().woStatusLogs(props.ticketId)
    statusLogs.value = Array.isArray(res?.data) ? res.data : []
  } catch (_) {}
}

async function transitionStage(stage: string) {
  updatingStage.value = true
  try {
    const coords = await getCurrentCoords()
    await ticketsApi().updateWOStatus(props.ticketId, {
      stage,
      ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
    })
    toast.success('Status Diperbarui', `Status WO sekarang: ${stage.toUpperCase()}`)
    await loadLogs()
    emit('updated')
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Transisi status ditolak')
  } finally {
    updatingStage.value = false
  }
}

async function submitFieldReport() {
  savingReport.value = true
  try {
    await ticketsApi().submitFieldReport(props.ticketId, {
      ...(fieldForm.optical_power_dbm !== undefined && !Number.isNaN(fieldForm.optical_power_dbm)
        ? { optical_power_dbm: Number(fieldForm.optical_power_dbm) }
        : {}),
      ...(fieldForm.latitude !== undefined && fieldForm.longitude !== undefined
        ? { latitude: Number(fieldForm.latitude), longitude: Number(fieldForm.longitude) }
        : {}),
      notes: fieldForm.notes,
    })
    if (process.client) localStorage.removeItem(draftKey.value)
    draftRestored.value = false
    toast.success('Tersimpan', 'Laporan lapangan berhasil disimpan')
    emit('updated')
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Gagal menyimpan laporan lapangan (draft tetap aman di perangkat)')
  } finally {
    savingReport.value = false
  }
}

// Materials (INV-03)
const catalogItems = ref<any[]>([])
const recordedMaterials = ref<any[]>([])
const savingMaterial = ref(false)
const materialDraft = reactive({ item_id: '', qty: 1 })

async function loadMaterialsAndCatalog() {
  try {
    const [matRes, catRes]: any[] = await Promise.all([
      ticketsApi().getMaterials(props.ticketId),
      fetch(`${apiHost}/api/admin/items-catalog`, {
        headers: { Authorization: `Bearer ${authStore.getToken}` },
      }).then((r) => r.json()).catch(() => ({ data: [] })),
    ])
    recordedMaterials.value = Array.isArray(matRes?.data) ? matRes.data : []
    catalogItems.value = Array.isArray(catRes?.data) ? catRes.data : []
  } catch (_) {}
}

async function saveMaterial() {
  if (!materialDraft.item_id || materialDraft.qty < 1) return
  savingMaterial.value = true
  try {
    const chosen = catalogItems.value.find((c) => c.id === materialDraft.item_id)
    await ticketsApi().addMaterials(props.ticketId, [{
      item_id: materialDraft.item_id,
      qty: Number(materialDraft.qty),
      unit: chosen?.default_unit || 'PCS',
    }])
    materialDraft.item_id = ''
    materialDraft.qty = 1
    toast.success('Berhasil', 'Pemakaian material dicatat & stok dikurangi')
    await loadMaterialsAndCatalog()
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Gagal mencatat material')
  } finally {
    savingMaterial.value = false
  }
}

// Customer assets / Router swap (INV-03B) & Dismantle (INV-03C)
const inStockItems = ref<any[]>([])
const customerAssetItems = ref<any[]>([])
const customerDevices = ref<any[]>([])
const replacingRouter = ref(false)
const returningDismantle = ref(false)

const currentRouterMac = computed(() => {
  return customerAssetItems.value[0]?.mac_address || customerDevices.value[0]?.mac_address || ''
})

const replaceForm = reactive({
  new_asset_item_id: '',
  old_status: 'damaged' as 'damaged' | 'maintenance',
  sync_mikrotik: true,
})

const dismantleForm = reactive({
  mac_address: '',
  target_status: 'in_stock' as 'in_stock' | 'maintenance' | 'damaged',
  adaptor_returned: true,
})

async function loadCustomerAssets() {
  try {
    const res: any = await ticketsApi().getCustomerAssets(props.ticketId)
    customerDevices.value = Array.isArray(res?.data?.network_devices) ? res.data.network_devices : []
    customerAssetItems.value = Array.isArray(res?.data?.customer_asset_items) ? res.data.customer_asset_items : []
    inStockItems.value = Array.isArray(res?.data?.in_stock_items) ? res.data.in_stock_items : []
    if (!dismantleForm.mac_address && currentRouterMac.value) {
      dismantleForm.mac_address = currentRouterMac.value
    }
  } catch (_) {}
}

async function submitReplaceRouter() {
  if (!replaceForm.new_asset_item_id) return
  replacingRouter.value = true
  try {
    const res: any = await ticketsApi().replaceRouter(props.ticketId, {
      old_asset_item_id: customerAssetItems.value[0]?.id,
      old_mac_address: currentRouterMac.value,
      old_status: replaceForm.old_status,
      new_asset_item_id: replaceForm.new_asset_item_id,
      sync_mikrotik: replaceForm.sync_mikrotik,
    })
    toast.success('Router Diganti', `MAC baru: ${res?.data?.new_mac} (MikroTik: ${res?.data?.mikrotik_sync_status})`)
    replaceForm.new_asset_item_id = ''
    await loadCustomerAssets()
    emit('updated')
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Gagal mengganti router')
  } finally {
    replacingRouter.value = false
  }
}

async function submitDismantleReturn() {
  if (!dismantleForm.mac_address) return
  returningDismantle.value = true
  try {
    await ticketsApi().dismantleReturn(props.ticketId, {
      deactivate_services: true,
      items: [{
        mac_address: dismantleForm.mac_address,
        target_status: dismantleForm.target_status,
        adaptor_returned: dismantleForm.adaptor_returned,
      }],
    })
    toast.success('Aset Ditarik', 'Perangkat dismantle dikembalikan ke stok & layanan dinonaktifkan')
    await loadCustomerAssets()
    emit('updated')
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Gagal memproses dismantle')
  } finally {
    returningDismantle.value = false
  }
}

onMounted(() => {
  restoreDraft()
  void loadLogs()
  void loadMaterialsAndCatalog()
  void loadCustomerAssets()
})
</script>

