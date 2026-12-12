<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { incidentsAdminApi } from '@/api/admin/incidents'
import { areaAdminApi } from '@/api/admin/area'
import { topologyAdminApi } from '@/api/admin/topology'
import { useCustomToast } from '@/composables/useCustomToast'

definePageMeta({
  middleware: ['auth', 'role-guard'],
  ssr: false,
})

useHead({ title: 'Manajemen Insiden Gangguan Massal - CRM System' })

const toast = useCustomToast()
const api = incidentsAdminApi()

const loading = ref(false)
const detecting = ref(false)
const incidents = ref<any[]>([])
const statusFilter = ref('')
const areas = ref<any[]>([])
const nodes = ref<any[]>([])

const showModal = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const form = ref({
  title: '',
  severity: 'major',
  status: 'active',
  root_node_id: '',
  area_id: '',
  affected_count: 5,
  eta_at: '',
  public_message: '',
  create_ticket: true,
  broadcast_wa: false,
})

const activeCount = computed(() => incidents.value.filter(i => i.status === 'active' || i.status === 'investigating').length)
const affectedTotal = computed(() => incidents.value.filter(i => i.status !== 'resolved').reduce((acc, i) => acc + (i.affected_count || 0), 0))

async function loadData() {
  loading.value = true
  try {
    const res = await api.list(statusFilter.value || undefined)
    incidents.value = res?.data || []
  } catch (err: any) {
    toast.error('Gagal memuat insiden massal', err?.message)
  } finally {
    loading.value = false
  }
}

async function loadLookups() {
  try {
    const [aRes, tRes] = await Promise.all([areaAdminApi().getAllAreas(), topologyAdminApi().listNodes()])
    areas.value = aRes?.data || []
    nodes.value = tRes?.data || []
  } catch {
    // ignore optional lookups
  }
}

async function runDetect() {
  detecting.value = true
  try {
    const res = await api.detectNow({ threshold: 5, window_minutes: 10 })
    const d = res?.data || {}
    toast.success('Deteksi Selesai', `Dibuat: ${d.created_count || 0}, Pulih Otomatis: ${d.resolved_count || 0}`)
    await loadData()
  } catch (err: any) {
    toast.error('Deteksi gagal', err?.message)
  } finally {
    detecting.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = { title: '', severity: 'major', status: 'active', root_node_id: '', area_id: '', affected_count: 5, eta_at: '', public_message: '', create_ticket: true, broadcast_wa: false }
  showModal.value = true
}

function openEdit(item: any) {
  editingId.value = item.id
  form.value = {
    title: item.title || '',
    severity: item.severity || 'major',
    status: item.status || 'active',
    root_node_id: item.root_node_id || '',
    area_id: item.area_id || '',
    affected_count: item.affected_count || 0,
    eta_at: item.eta_at ? new Date(item.eta_at).toISOString().slice(0, 16) : '',
    public_message: item.public_message || '',
    create_ticket: false,
    broadcast_wa: false,
  }
  showModal.value = true
}

async function saveIncident() {
  saving.value = true
  try {
    const payload: Record<string, any> = {
      title: form.value.title,
      severity: form.value.severity,
      status: form.value.status,
      root_node_id: form.value.root_node_id || null,
      area_id: form.value.area_id || null,
      affected_count: Number(form.value.affected_count || 0),
      eta_at: form.value.eta_at || '',
      public_message: form.value.public_message,
      create_ticket: form.value.create_ticket,
      broadcast_wa: form.value.broadcast_wa,
    }
    if (editingId.value) {
      await api.update(editingId.value, payload)
      toast.success('Insiden & ETA diperbarui (tersinkron ke Portal Pelanggan)')
    } else {
      await api.create(payload)
      toast.success('Insiden massal dibuat')
    }
    showModal.value = false
    await loadData()
  } catch (err: any) {
    toast.error('Gagal menyimpan insiden', err?.message)
  } finally {
    saving.value = false
  }
}

async function markResolved(id: string) {
  try {
    await api.resolve(id)
    toast.success('Insiden ditandai selesai')
    await loadData()
  } catch (err: any) {
    toast.error('Gagal menyelesaikan insiden', err?.message)
  }
}

async function sendBroadcast(id: string) {
  try {
    const res = await api.broadcast(id)
    toast.success(`Broadcast dikirim ke ${res?.data?.queued_recipients || 0} pelanggan`)
  } catch (err: any) {
    toast.error('Broadcast gagal', err?.message)
  }
}

onMounted(() => {
  void loadData()
  void loadLookups()
})
</script>

<template>
  <div class="space-y-5">
    <AdminPageHeader
      title="Manajemen Insiden Gangguan Massal"
      description="Deteksi otomatis gangguan massal, pemantauan perangkat hulu terdampak, broadcast WA, dan input ETA perbaikan yang sinkron ke Portal Pelanggan."
    >
      <template #actions>
        <div class="flex flex-wrap gap-2">
          <UButton color="amber" variant="soft" :loading="detecting" @click="runDetect">Deteksi Otomatis Sekarang</UButton>
          <UButton color="primary" icon="i-heroicons-plus" @click="openCreate">Buat Insiden</UButton>
        </div>
      </template>
    </AdminPageHeader>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div class="rounded-xl border border-red-200 bg-red-50 p-4">
        <p class="text-xs font-medium text-red-700">Insiden Aktif</p>
        <p class="text-2xl font-bold text-red-900">{{ activeCount }}</p>
      </div>
      <div class="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p class="text-xs font-medium text-amber-700">Pelanggan / Node Terdampak</p>
        <p class="text-2xl font-bold text-amber-900">{{ affectedTotal }}</p>
      </div>
      <div class="rounded-xl border border-gray-200 bg-white p-4">
        <p class="text-xs font-medium text-gray-500">Total Riwayat Insiden</p>
        <p class="text-2xl font-bold text-gray-900">{{ incidents.length }}</p>
      </div>
    </div>

    <div class="rounded-xl border border-gray-200 bg-white overflow-x-auto">
      <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 class="font-bold text-sm text-gray-900">Daftar Insiden Massal</h3>
        <select v-model="statusFilter" class="rounded border border-gray-300 px-2.5 py-1 text-xs" @change="loadData">
          <option value="">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="investigating">Investigasi</option>
          <option value="resolved">Selesai</option>
        </select>
      </div>

      <table class="min-w-full divide-y divide-gray-200 text-sm">
        <thead class="bg-gray-50 text-xs uppercase text-gray-600">
          <tr>
            <th class="px-4 py-3 text-left">Judul Insiden</th>
            <th class="px-4 py-3 text-left">Hulu / Area</th>
            <th class="px-4 py-3 text-left">Terdampak</th>
            <th class="px-4 py-3 text-left">ETA Perbaikan</th>
            <th class="px-4 py-3 text-left">Status</th>
            <th class="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          <tr v-if="incidents.length === 0">
            <td colspan="6" class="px-4 py-8 text-center text-gray-500">Belum ada catatan insiden gangguan massal.</td>
          </tr>
          <tr v-for="item in incidents" :key="item.id">
            <td class="px-4 py-3">
              <p class="font-semibold text-gray-900">{{ item.title }}</p>
              <p v-if="item.public_message" class="text-xs text-gray-500 line-clamp-1">{{ item.public_message }}</p>
            </td>
            <td class="px-4 py-3 text-xs text-gray-700">
              <div>{{ item.root_node_name || item.map_name || '-' }}</div>
              <div class="text-gray-500">{{ item.area_name || '' }}</div>
            </td>
            <td class="px-4 py-3 font-bold">{{ item.affected_count }}</td>
            <td class="px-4 py-3 text-xs">
              {{ item.eta_at ? new Date(item.eta_at).toLocaleString('id-ID') : 'Belum diisi' }}
            </td>
            <td class="px-4 py-3">
              <UBadge :color="item.status === 'resolved' ? 'emerald' : item.status === 'investigating' ? 'amber' : 'red'" size="xs">
                {{ item.status.toUpperCase() }}
              </UBadge>
            </td>
            <td class="px-4 py-3 text-right space-x-1 whitespace-nowrap">
              <UButton size="xs" color="blue" variant="soft" @click="openEdit(item)">Atur ETA</UButton>
              <UButton v-if="item.status !== 'resolved'" size="xs" color="indigo" variant="soft" @click="sendBroadcast(item.id)">Broadcast</UButton>
              <UButton v-if="item.status !== 'resolved'" size="xs" color="emerald" variant="soft" @click="markResolved(item.id)">Selesai</UButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <UModal v-model="showModal">
      <UCard>
        <template #header>
          <h3 class="font-bold text-gray-900">{{ editingId ? 'Update Insiden & ETA Portal Pelanggan' : 'Buat Insiden Massal Baru' }}</h3>
        </template>
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Judul Insiden</label>
            <UInput v-model="form.title" placeholder="Putus Kabel Feeder Area Timur" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select v-model="form.status" class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
                <option value="active">Active</option>
                <option value="investigating">Investigating</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Estimasi Selesai (ETA)</label>
              <UInput v-model="form.eta_at" type="datetime-local" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Area Terdampak</label>
              <select v-model="form.area_id" class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
                <option value="">-- Global / Semua Area --</option>
                <option v-for="a in areas" :key="a.id" :value="a.id">{{ a.name_subdistrict }} - {{ a.name_city }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Perangkat Hulu (OLT/ODC/ODP)</label>
              <select v-model="form.root_node_id" class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
                <option value="">-- Opsional --</option>
                <option v-for="n in nodes" :key="n.id" :value="n.id">{{ n.name }} ({{ n.code }})</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Pesan Publik (Tampil di Portal Pelanggan)</label>
            <UTextarea v-model="form.public_message" placeholder="Tim teknisi sedang melakukan penyambungan kabel FO di segmen ODC-01..." />
          </div>
        </div>
        <template #footer>
          <div class="flex justify-end gap-2">
            <UButton color="gray" variant="ghost" @click="showModal = false">Batal</UButton>
            <UButton color="primary" :loading="saving" @click="saveIncident">Simpan</UButton>
          </div>
        </template>
      </UCard>
    </UModal>
  </div>
</template>
