<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { topologyAdminApi } from '@/api/admin/topology'
import { opticalAdminApi } from '@/api/admin/optical'
import { customerAdminApi } from '@/api/admin/customer'
import TopologyTreeNode, { type TopoNode } from '@/components/dashboard/TopologyTreeNode.vue'
import LucideIcon from '@/components/LucideIcon.vue'
import { useCustomToast } from '@/composables/useCustomToast'

definePageMeta({
  middleware: ['auth', 'role-guard'],
  ssr: false,
})

useHead({ title: 'Topologi Jaringan, ODP & Redaman Optik - CRM System' })

const toast = useCustomToast()
const topoApi = topologyAdminApi()
const optApi = opticalAdminApi()

const activeTab = ref<'tree' | 'odp' | 'optical'>('tree')
const loading = ref(false)
const tree = ref<TopoNode[]>([])
const flatNodes = ref<TopoNode[]>([])
const odpSummary = ref<any>({ total_odp: 0, green_count: 0, yellow_count: 0, red_count: 0, total_ports: 0, used_ports: 0, damaged_ports: 0, available_ports: 0, sales_alerts: [], items: [] })
const links = ref<any[]>([])

// Node Modal
const showNodeModal = ref(false)
const editingNodeId = ref<string | null>(null)
const savingNode = ref(false)
const nodeForm = ref({
  parent_id: '',
  node_type: 'odp',
  name: '',
  code: '',
  latitude: '' as string | number,
  longitude: '' as string | number,
  ip_address: '',
  total_ports: 8,
  used_ports: 0,
  damaged_ports: 0,
  status: 'active',
  notes: '',
})

// Optical state
const opticalRule = ref<any>({ name: 'Standar Redaman Optik FTTH', warning_threshold_dbm: -25, critical_threshold_dbm: -28, cooldown_minutes: 120, notify_phone: '', notify_telegram: true, is_active: true })
const opticalLatest = ref<any[]>([])
const opticalStatusFilter = ref('')
const customers = ref<any[]>([])
const showReadingModal = ref(false)
const readingForm = ref({ customer_id: '', rx_power_dbm: -21.5, tx_power_dbm: 2.1, source: 'manual', notes: '' })
const savingRule = ref(false)
const savingReading = ref(false)

async function loadAll() {
  loading.value = true
  try {
    const [tRes, nRes, capRes, lRes, rRes, oRes] = await Promise.all([
      topoApi.getTree(),
      topoApi.listNodes(),
      topoApi.getODPCapacity(),
      topoApi.listLinks(),
      optApi.getRules(),
      optApi.listLatest({ status: opticalStatusFilter.value || undefined }),
    ])
    tree.value = tRes?.data || []
    flatNodes.value = nRes?.data || []
    odpSummary.value = capRes?.data || odpSummary.value
    links.value = lRes?.data || []
    if (rRes?.data) opticalRule.value = rRes.data
    opticalLatest.value = oRes?.data || []
  } catch (err: any) {
    toast.error('Gagal memuat topologi', err?.message)
  } finally {
    loading.value = false
  }
}

async function loadCustomers() {
  try {
    const res = await customerAdminApi().getAllCustomers()
    customers.value = res?.data || []
  } catch {
    customers.value = []
  }
}

function openCreateNode(parent?: TopoNode) {
  editingNodeId.value = null
  const nextTypeMap: Record<string, string> = { server: 'router', router: 'olt', olt: 'odc', odc: 'odp', odp: 'odp' }
  nodeForm.value = {
    parent_id: parent?.id || '',
    node_type: parent ? (nextTypeMap[parent.node_type] || 'odp') : 'olt',
    name: '',
    code: '',
    latitude: parent?.latitude ?? '',
    longitude: parent?.longitude ?? '',
    ip_address: '',
    total_ports: parent?.node_type === 'odc' || !parent ? 8 : 16,
    used_ports: 0,
    damaged_ports: 0,
    status: 'active',
    notes: '',
  }
  showNodeModal.value = true
}

function openEditNode(node: TopoNode) {
  editingNodeId.value = node.id
  nodeForm.value = {
    parent_id: node.parent_id || '',
    node_type: node.node_type,
    name: node.name,
    code: node.code,
    latitude: node.latitude ?? '',
    longitude: node.longitude ?? '',
    ip_address: node.ip_address || '',
    total_ports: node.total_ports,
    used_ports: node.used_ports,
    damaged_ports: node.damaged_ports,
    status: node.status,
    notes: '',
  }
  showNodeModal.value = true
}

async function saveNode() {
  savingNode.value = true
  try {
    const payload: Record<string, any> = {
      parent_id: nodeForm.value.parent_id || null,
      node_type: nodeForm.value.node_type,
      name: nodeForm.value.name,
      code: nodeForm.value.code,
      ip_address: nodeForm.value.ip_address || null,
      total_ports: Number(nodeForm.value.total_ports || 0),
      used_ports: Number(nodeForm.value.used_ports || 0),
      damaged_ports: Number(nodeForm.value.damaged_ports || 0),
      status: nodeForm.value.status,
      notes: nodeForm.value.notes || null,
    }
    if (nodeForm.value.latitude !== '' && nodeForm.value.longitude !== '') {
      payload.latitude = Number(nodeForm.value.latitude)
      payload.longitude = Number(nodeForm.value.longitude)
    }
    if (editingNodeId.value) {
      await topoApi.updateNode(editingNodeId.value, payload)
      toast.success('Node topologi diperbarui')
    } else {
      await topoApi.createNode(payload)
      toast.success('Node topologi ditambahkan')
    }
    showNodeModal.value = false
    await loadAll()
  } catch (err: any) {
    toast.error('Gagal menyimpan node', err?.message)
  } finally {
    savingNode.value = false
  }
}

async function deleteNode(node: TopoNode) {
  if (!confirm(`Hapus node ${node.name} (${node.code})?`)) return
  try {
    await topoApi.deleteNode(node.id)
    toast.success('Node topologi dihapus')
    await loadAll()
  } catch (err: any) {
    toast.error('Gagal menghapus node', err?.message)
  }
}

async function deleteLink(id: string) {
  if (!confirm('Hapus jalur kabel FO ini?')) return
  try {
    await topoApi.deleteLink(id)
    toast.success('Jalur FO dihapus')
    await loadAll()
  } catch (err: any) {
    toast.error('Gagal menghapus jalur FO', err?.message)
  }
}

async function saveOpticalRule() {
  savingRule.value = true
  try {
    await optApi.updateRules({
      ...opticalRule.value,
      warning_threshold_dbm: Number(opticalRule.value.warning_threshold_dbm),
      critical_threshold_dbm: Number(opticalRule.value.critical_threshold_dbm),
      cooldown_minutes: Number(opticalRule.value.cooldown_minutes),
    })
    toast.success('Ambang batas redaman diperbarui')
    await loadAll()
  } catch (err: any) {
    toast.error('Gagal menyimpan aturan optik', err?.message)
  } finally {
    savingRule.value = false
  }
}

async function submitReading() {
  savingReading.value = true
  try {
    const res = await optApi.ingestReading({
      customer_id: readingForm.value.customer_id,
      rx_power_dbm: Number(readingForm.value.rx_power_dbm),
      tx_power_dbm: Number(readingForm.value.tx_power_dbm),
      source: readingForm.value.source,
      notes: readingForm.value.notes || null,
    })
    toast.success('Pembacaan redaman optik tersimpan', res?.data?.alerted ? 'Alert kritis dikirim' : undefined)
    showReadingModal.value = false
    await loadAll()
  } catch (err: any) {
    toast.error('Gagal menyimpan pembacaan optik', err?.message)
  } finally {
    savingReading.value = false
  }
}

async function triggerEvaluateAlerts() {
  try {
    const res = await optApi.evaluateAlerts()
    toast.success(`Evaluasi selesai (${res?.data?.alerts_triggered || 0} alert baru dipicu)`)
  } catch (err: any) {
    toast.error('Gagal mengevaluasi alert', err?.message)
  }
}

async function triggerPollOptical() {
  try {
    const res = await optApi.pollDevices()
    toast.success('Polling Optik', res?.data?.message || 'Selesai')
  } catch (err: any) {
    toast.error('Polling Optik Gagal', err?.message)
  }
}

onMounted(() => {
  void loadAll()
  void loadCustomers()
})
</script>

<template>
  <div class="space-y-5">
    <AdminPageHeader
      title="Topologi Jaringan, Kapasitas ODP & Redaman Optik"
      description="Hirarki Server → Router → OLT → ODC → ODP, pelacakan port ODP, jalur kabel FO, dan monitoring redaman dBm ONU."
    >
      <template #actions>
        <div class="flex flex-wrap gap-2">
          <UButton color="gray" variant="soft" icon="i-heroicons-arrow-path" :loading="loading" @click="loadAll">Muat Ulang</UButton>
          <UButton color="primary" icon="i-heroicons-plus" @click="openCreateNode()">Tambah Node</UButton>
        </div>
      </template>
    </AdminPageHeader>

    <!-- Tab Bar -->
    <div class="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
      <button
        v-for="t in [
          { id: 'tree', label: 'Pohon Topologi' },
          { id: 'odp', label: `Kapasitas ODP (${odpSummary.total_odp || 0}) & Kabel FO` },
          { id: 'optical', label: 'Redaman Optik ONU & Threshold' }
        ]"
        :key="t.id"
        type="button"
        class="rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors"
        :class="activeTab === t.id ? 'bg-[#A93133] text-white' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'"
        @click="activeTab = t.id as any"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- Tab 1: Interactive Tree -->
    <div v-if="activeTab === 'tree'" class="space-y-4">
      <div class="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <div v-if="tree.length === 0" class="text-center py-8 text-sm text-gray-500">
          Belum ada node topologi terdaftar. Klik <b>Tambah Node</b> untuk mulai membangun pohon Server → OLT → ODC → ODP.
        </div>
        <div v-else>
          <TopologyTreeNode
            v-for="root in tree"
            :key="root.id"
            :node="root"
            @add-child="openCreateNode"
            @edit="openEditNode"
            @delete="deleteNode"
          />
        </div>
      </div>
    </div>

    <!-- Tab 2: ODP Capacity & FO Cable Links -->
    <div v-else-if="activeTab === 'odp'" class="space-y-5">
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="rounded-xl border border-gray-200 bg-white p-4">
          <p class="text-xs text-gray-500">Total Port ODP</p>
          <p class="text-2xl font-bold text-gray-900">{{ odpSummary.total_ports }}</p>
        </div>
        <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p class="text-xs text-emerald-700">Port Tersedia</p>
          <p class="text-2xl font-bold text-emerald-900">{{ odpSummary.available_ports }}</p>
        </div>
        <div class="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p class="text-xs text-amber-700">ODP Hampir Penuh</p>
          <p class="text-2xl font-bold text-amber-900">{{ odpSummary.yellow_count }}</p>
        </div>
        <div class="rounded-xl border border-red-200 bg-red-50 p-4">
          <p class="text-xs text-red-700">ODP Penuh / Merah</p>
          <p class="text-2xl font-bold text-red-900">{{ odpSummary.red_count }}</p>
        </div>
      </div>

      <!-- Sales Alert Banner -->
      <div v-if="odpSummary.sales_alerts?.length" class="rounded-xl border border-amber-300 bg-amber-50 p-4">
        <h3 class="font-bold text-sm text-amber-900 flex items-center gap-2 mb-2">
          <LucideIcon name="AlertTriangle" :size="16" />
          Peringatan Sales & Aktivasi: {{ odpSummary.sales_alerts.length }} ODP Hampir Penuh / Penuh
        </h3>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="a in odpSummary.sales_alerts"
            :key="a.id"
            class="rounded-md px-2.5 py-1 text-xs font-semibold border"
            :class="a.capacity_color === 'red' ? 'bg-red-100 text-red-800 border-red-200' : 'bg-amber-100 text-amber-800 border-amber-200'"
          >
            {{ a.name }} ({{ a.code }}) — Sisa {{ a.available_ports }}/{{ a.total_ports }} port
          </span>
        </div>
      </div>

      <!-- ODP Table -->
      <div class="rounded-xl border border-gray-200 bg-white overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200 text-sm">
          <thead class="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              <th class="px-4 py-3 text-left">ODP / Kode</th>
              <th class="px-4 py-3 text-left">Total</th>
              <th class="px-4 py-3 text-left">Terpakai</th>
              <th class="px-4 py-3 text-left">Rusak</th>
              <th class="px-4 py-3 text-left">Tersedia</th>
              <th class="px-4 py-3 text-left">Okupansi</th>
              <th class="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="o in (odpSummary.items || [])" :key="o.id">
              <td class="px-4 py-3 font-medium text-gray-900">{{ o.name }} <span class="text-xs text-gray-500">({{ o.code }})</span></td>
              <td class="px-4 py-3">{{ o.total_ports }}</td>
              <td class="px-4 py-3">{{ o.used_ports }}</td>
              <td class="px-4 py-3">{{ o.damaged_ports }}</td>
              <td class="px-4 py-3 font-bold">{{ o.available_ports }}</td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <div class="w-24 h-2 rounded bg-gray-200 overflow-hidden">
                    <div
                      class="h-full"
                      :class="o.capacity_color === 'red' ? 'bg-red-600' : o.capacity_color === 'yellow' ? 'bg-amber-500' : 'bg-emerald-600'"
                      :style="{ width: `${Math.min(100, o.occupancy_pct)}%` }"
                    />
                  </div>
                  <span class="text-xs font-semibold">{{ o.occupancy_pct }}%</span>
                </div>
              </td>
              <td class="px-4 py-3 text-right">
                <UButton size="xs" color="blue" variant="ghost" @click="openEditNode(o)">Edit</UButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- FO Cable Links -->
      <div class="rounded-xl border border-gray-200 bg-white p-4">
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-bold text-gray-900">Daftar Jalur Kabel FO (Visualisasi & Editor di Peta Pelanggan)</h3>
          <NuxtLink to="/dashboard/customer-map">
            <UButton size="xs" color="primary" variant="soft">Buka Peta GIS & Gambar Kabel</UButton>
          </NuxtLink>
        </div>
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200 text-sm">
            <thead class="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th class="px-3 py-2 text-left">Nama Jalur</th>
                <th class="px-3 py-2 text-left">Tipe</th>
                <th class="px-3 py-2 text-left">Core</th>
                <th class="px-3 py-2 text-left">Panjang</th>
                <th class="px-3 py-2 text-right">Hapus</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-if="links.length === 0">
                <td colspan="5" class="px-3 py-5 text-center text-gray-500">Belum ada jalur kabel FO tersimpan. Gambar langsung di halaman Peta Pelanggan.</td>
              </tr>
              <tr v-for="l in links" :key="l.id">
                <td class="px-3 py-2 font-medium text-gray-900 flex items-center gap-2">
                  <span class="h-3 w-3 rounded-full inline-block" :style="{ backgroundColor: l.color }" />
                  {{ l.name }}
                </td>
                <td class="px-3 py-2 uppercase text-xs">{{ l.link_type }}</td>
                <td class="px-3 py-2">{{ l.core_count }} Core</td>
                <td class="px-3 py-2">{{ Math.round(l.length_meters || 0) }} m</td>
                <td class="px-3 py-2 text-right">
                  <UButton size="xs" color="red" variant="ghost" @click="deleteLink(l.id)">Hapus</UButton>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Tab 3: Optical Readings & Thresholds -->
    <div v-else class="space-y-5">
      <div class="rounded-xl border border-gray-200 bg-white p-4">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 class="font-bold text-gray-900">Konfigurasi Ambang Batas Redaman & Anti-Spam Cooldown</h3>
          <div class="flex gap-2">
            <UButton size="xs" color="gray" variant="soft" @click="triggerPollOptical">Poll GenieACS/SNMP</UButton>
            <UButton size="xs" color="amber" variant="soft" @click="triggerEvaluateAlerts">Evaluasi Alert Sekarang</UButton>
            <UButton size="xs" color="primary" @click="showReadingModal = true">+ Input Pembacaan ONU</UButton>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div>
            <label class="block text-xs font-medium text-gray-600 mb-1">Warning Threshold (dBm)</label>
            <UInput v-model.number="opticalRule.warning_threshold_dbm" type="number" step="0.5" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-600 mb-1">Critical Threshold (dBm)</label>
            <UInput v-model.number="opticalRule.critical_threshold_dbm" type="number" step="0.5" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-600 mb-1">Cooldown (Menit)</label>
            <UInput v-model.number="opticalRule.cooldown_minutes" type="number" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-600 mb-1">No. WA Maintenance</label>
            <UInput v-model="opticalRule.notify_phone" placeholder="62812..." />
          </div>
          <UButton color="primary" :loading="savingRule" @click="saveOpticalRule">Simpan Ambang Batas</UButton>
        </div>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white overflow-x-auto">
        <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h3 class="font-bold text-sm text-gray-900">Status Redaman Terkini per Pelanggan</h3>
          <select v-model="opticalStatusFilter" class="rounded border border-gray-300 px-2 py-1 text-xs" @change="loadAll">
            <option value="">Semua Status</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="normal">Normal</option>
          </select>
        </div>
        <table class="min-w-full divide-y divide-gray-200 text-sm">
          <thead class="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              <th class="px-4 py-2 text-left">Pelanggan</th>
              <th class="px-4 py-2 text-left">Rx Power</th>
              <th class="px-4 py-2 text-left">Status</th>
              <th class="px-4 py-2 text-left">Sumber</th>
              <th class="px-4 py-2 text-left">Waktu Ukur</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="opticalLatest.length === 0">
              <td colspan="5" class="px-4 py-6 text-center text-gray-500">Belum ada data pengukuran ONU.</td>
            </tr>
            <tr v-for="r in opticalLatest" :key="r.id">
              <td class="px-4 py-2 font-medium text-gray-900">{{ r.customer_name }}</td>
              <td class="px-4 py-2 font-mono font-bold">{{ r.rx_power_dbm.toFixed(2) }} dBm</td>
              <td class="px-4 py-2">
                <UBadge :color="r.status === 'critical' ? 'red' : r.status === 'warning' ? 'amber' : 'emerald'" size="xs">
                  {{ r.status.toUpperCase() }}
                </UBadge>
              </td>
              <td class="px-4 py-2 text-xs uppercase text-gray-600">{{ r.source }}</td>
              <td class="px-4 py-2 text-xs text-gray-500">{{ new Date(r.recorded_at).toLocaleString('id-ID') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create/Edit Node Modal -->
    <UModal v-model="showNodeModal">
      <UCard>
        <template #header>
          <h3 class="font-bold text-gray-900">{{ editingNodeId ? 'Ubah Node Topologi' : 'Tambah Node Topologi' }}</h3>
        </template>
        <div class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Tipe Node</label>
              <select v-model="nodeForm.node_type" class="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm">
                <option value="server">Server</option>
                <option value="router">Router</option>
                <option value="olt">OLT</option>
                <option value="odc">ODC</option>
                <option value="odp">ODP</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Parent Node</label>
              <select v-model="nodeForm.parent_id" class="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm">
                <option value="">-- Root (Tanpa Parent) --</option>
                <option v-for="fn in flatNodes" :key="fn.id" :value="fn.id">[{{ fn.node_type.toUpperCase() }}] {{ fn.name }} ({{ fn.code }})</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Nama Node</label>
              <UInput v-model="nodeForm.name" placeholder="ODP Mawar 01" />
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Kode Unik</label>
              <UInput v-model="nodeForm.code" placeholder="ODP-MWR-01" />
            </div>
          </div>
          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Total Port</label>
              <UInput v-model.number="nodeForm.total_ports" type="number" />
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Port Terpakai</label>
              <UInput v-model.number="nodeForm.used_ports" type="number" />
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Port Rusak</label>
              <UInput v-model.number="nodeForm.damaged_ports" type="number" />
            </div>
          </div>
          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Latitude</label>
              <UInput v-model="nodeForm.latitude" type="number" step="any" placeholder="-7.9..." />
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Longitude</label>
              <UInput v-model="nodeForm.longitude" type="number" step="any" placeholder="112.6..." />
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">IP (Opsional)</label>
              <UInput v-model="nodeForm.ip_address" placeholder="10.x.x.x" />
            </div>
          </div>
        </div>
        <template #footer>
          <div class="flex justify-end gap-2">
            <UButton color="gray" variant="ghost" @click="showNodeModal = false">Batal</UButton>
            <UButton color="primary" :loading="savingNode" @click="saveNode">Simpan</UButton>
          </div>
        </template>
      </UCard>
    </UModal>

    <!-- Ingest Optical Reading Modal -->
    <UModal v-model="showReadingModal">
      <UCard>
        <template #header>
          <h3 class="font-bold text-gray-900">Catat Pembacaan Redaman Optik ONU</h3>
        </template>
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Pelanggan</label>
            <select v-model="readingForm.customer_id" class="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm">
              <option value="">-- Pilih Pelanggan --</option>
              <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }} ({{ c.phone }})</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Rx Power (dBm)</label>
              <UInput v-model.number="readingForm.rx_power_dbm" type="number" step="0.1" />
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Sumber</label>
              <select v-model="readingForm.source" class="w-full rounded border border-gray-300 px-2.5 py-1.5 text-sm">
                <option value="manual">Manual OPM</option>
                <option value="snmp">SNMP OLT</option>
                <option value="genieacs">GenieACS</option>
              </select>
            </div>
          </div>
        </div>
        <template #footer>
          <div class="flex justify-end gap-2">
            <UButton color="gray" variant="ghost" @click="showReadingModal = false">Batal</UButton>
            <UButton color="primary" :loading="savingReading" @click="submitReading">Simpan</UButton>
          </div>
        </template>
      </UCard>
    </UModal>
  </div>
</template>
