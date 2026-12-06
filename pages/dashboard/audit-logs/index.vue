<script setup lang="ts">
import { auditLogAdminApi, type AuditLogItem } from '@/api/admin/audit-logs'
import { userManagementAdminApi } from '@/api/admin/user-management'
import LucideIcon from '@/components/LucideIcon.vue'

definePageMeta({
  middleware: ['auth', 'role-guard'],
  ssr: false,
})

useHead({ title: 'Audit Log Perubahan Data - CRM System' })

const api = auditLogAdminApi()
const loading = ref(false)
const errorMessage = ref('')
const items = ref<AuditLogItem[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const totalPages = ref(1)

const entityFilter = ref('')
const actionFilter = ref('')
const userIdFilter = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const searchQuery = ref('')

const users = ref<Array<{ label: string; value: string }>>([])
const detailOpen = ref(false)
const selectedLog = ref<AuditLogItem | null>(null)

const entityOptions = [
  { label: 'Semua Entitas', value: '' },
  { label: 'Invoice', value: 'invoice' },
  { label: 'Transaksi Kas', value: 'transaction' },
  { label: 'Work Order / Tiket', value: 'work_order' },
  { label: 'Status Layanan / Isolir', value: 'service_status' },
  { label: 'Akun Kas / Bank', value: 'account' },
]

const actionOptions = [
  { label: 'Semua Aksi', value: '' },
  { label: 'Create', value: 'create' },
  { label: 'Update', value: 'update' },
  { label: 'Delete', value: 'delete' },
]

const actionBadgeClass = (action: string) => {
  switch (action) {
    case 'create':
      return 'bg-emerald-100 text-emerald-800'
    case 'update':
      return 'bg-amber-100 text-amber-800'
    case 'delete':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const formatTimestamp = (iso: string) => {
  if (!iso) return '-'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

const formatJSON = (raw?: string | null) => {
  if (!raw) return '-'
  try {
    return JSON.stringify(JSON.parse(raw), null, 2)
  } catch {
    return raw
  }
}

async function loadUsers() {
  try {
    const res: any = await userManagementAdminApi().getAllUsers()
    const list = Array.isArray(res?.data) ? res.data : []
    users.value = [
      { label: 'Semua User', value: '' },
      ...list.map((u: any) => ({
        label: `${u.name || u.email} (${u.role?.name || '-'})`,
        value: u.id,
      })),
    ]
  } catch {
    users.value = [{ label: 'Semua User', value: '' }]
  }
}

async function fetchLogs() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await api.list({
      entity: entityFilter.value || undefined,
      action: actionFilter.value || undefined,
      user_id: userIdFilter.value || undefined,
      date_from: dateFrom.value || undefined,
      date_to: dateTo.value || undefined,
      search: searchQuery.value.trim() || undefined,
      page: page.value,
      limit: limit.value,
    })
    items.value = res.data?.items || []
    total.value = res.data?.total || 0
    totalPages.value = res.data?.total_pages || 1
  } catch (err: any) {
    errorMessage.value = err?.message || 'Gagal memuat riwayat audit.'
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  page.value = 1
  void fetchLogs()
}

function resetFilters() {
  entityFilter.value = ''
  actionFilter.value = ''
  userIdFilter.value = ''
  dateFrom.value = ''
  dateTo.value = ''
  searchQuery.value = ''
  page.value = 1
  void fetchLogs()
}

function openDetail(row: AuditLogItem) {
  selectedLog.value = row
  detailOpen.value = true
}

watch(page, () => {
  void fetchLogs()
})

onMounted(() => {
  void loadUsers()
  void fetchLogs()
})
</script>

<template>
  <div class="space-y-5">
    <AdminPageHeader
      title="Audit Log Perubahan Data"
      description="Riwayat append-only (immutable) untuk invoice, transaksi kas, work order, akun, dan status layanan."
      icon="clipboard-list"
      eyebrow="Keamanan & Kepatuhan"
    />

    <!-- Filter Panel -->
    <div class="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label class="block text-xs font-semibold text-gray-600 mb-1">Entitas</label>
          <select
            v-model="entityFilter"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white text-gray-800"
          >
            <option v-for="opt in entityOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-gray-600 mb-1">Aksi</label>
          <select
            v-model="actionFilter"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white text-gray-800"
          >
            <option v-for="opt in actionOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-gray-600 mb-1">User / Aktor</label>
          <select
            v-model="userIdFilter"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white text-gray-800"
          >
            <option v-for="opt in users" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-semibold text-gray-600 mb-1">Dari Tanggal</label>
          <input
            v-model="dateFrom"
            type="date"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white text-gray-800"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-gray-600 mb-1">Sampai Tanggal</label>
          <input
            v-model="dateTo"
            type="date"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white text-gray-800"
          />
        </div>
      </div>

      <div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div class="flex-1">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari record ID, nama aktor, atau isi perubahan..."
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white text-gray-800"
            @keydown.enter="applyFilters"
          />
        </div>
        <div class="flex gap-2">
          <UButton color="primary" @click="applyFilters" :loading="loading">
            <template #leading>
              <LucideIcon name="search" :size="15" />
            </template>
            Terapkan Filter
          </UButton>
          <UButton color="gray" variant="outline" @click="resetFilters">
            Reset
          </UButton>
        </div>
      </div>
    </div>

    <div v-if="errorMessage" class="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
      {{ errorMessage }}
    </div>

    <!-- Read-only Table -->
    <div class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div class="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
        <span class="text-sm font-semibold text-gray-700">
          Total Catatan Audit: <span class="text-gray-900">{{ total }}</span>
        </span>
        <span class="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
          Mode Append-Only (Read-Only)
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200 text-sm">
          <thead class="bg-gray-50 text-gray-600">
            <tr>
              <th class="px-4 py-3 text-left font-semibold">Waktu</th>
              <th class="px-4 py-3 text-left font-semibold">Aktor</th>
              <th class="px-4 py-3 text-left font-semibold">Aksi</th>
              <th class="px-4 py-3 text-left font-semibold">Entitas</th>
              <th class="px-4 py-3 text-left font-semibold">Record ID</th>
              <th class="px-4 py-3 text-left font-semibold">IP</th>
              <th class="px-4 py-3 text-right font-semibold">Detail</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 bg-white">
            <tr v-if="loading">
              <td colspan="7" class="px-4 py-10 text-center text-gray-500">Memuat riwayat audit...</td>
            </tr>
            <tr v-else-if="items.length === 0">
              <td colspan="7" class="px-4 py-10 text-center text-gray-500">Belum ada catatan audit yang cocok.</td>
            </tr>
            <tr v-for="row in items" :key="row.id" class="hover:bg-gray-50">
              <td class="px-4 py-3 whitespace-nowrap text-gray-700">{{ formatTimestamp(row.created_at) }}</td>
              <td class="px-4 py-3">
                <div class="font-medium text-gray-900">{{ row.actor_name || row.user?.name || 'system' }}</div>
                <div class="text-xs text-gray-500">{{ row.actor_role || '-' }}</div>
              </td>
              <td class="px-4 py-3 whitespace-nowrap">
                <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase" :class="actionBadgeClass(row.action)">
                  {{ row.action }}
                </span>
              </td>
              <td class="px-4 py-3 whitespace-nowrap font-mono text-xs text-gray-800">{{ row.entity }}</td>
              <td class="px-4 py-3 font-mono text-xs text-gray-700 max-w-[200px] truncate">{{ row.record_id }}</td>
              <td class="px-4 py-3 whitespace-nowrap text-xs text-gray-500">{{ row.ip_address || '-' }}</td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <UButton size="xs" color="gray" variant="outline" @click="openDetail(row)">
                  Lihat Perubahan
                </UButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-sm text-gray-600">
        <span>Halaman {{ page }} dari {{ totalPages }}</span>
        <div class="flex gap-2">
          <UButton size="xs" color="gray" variant="outline" :disabled="page <= 1" @click="page--">
            Sebelumnya
          </UButton>
          <UButton size="xs" color="gray" variant="outline" :disabled="page >= totalPages" @click="page++">
            Berikutnya
          </UButton>
        </div>
      </div>
    </div>

    <!-- Detail Modal -->
    <UModal v-model="detailOpen" :ui="{ width: 'sm:max-w-3xl' }">
      <div v-if="selectedLog" class="p-6 space-y-4">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <h3 class="text-lg font-bold text-gray-900">Detail Audit Log</h3>
            <p class="text-xs text-gray-500 mt-0.5">
              {{ formatTimestamp(selectedLog.created_at) }} · {{ selectedLog.actor_name }} ({{ selectedLog.actor_role || 'system' }})
            </p>
          </div>
          <UButton color="gray" variant="ghost" icon="i-heroicons-x-mark" @click="detailOpen = false" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-gray-50 p-3 rounded-lg border">
          <div>
            <span class="text-gray-500 block">Entitas</span>
            <span class="font-mono font-semibold text-gray-900">{{ selectedLog.entity }}</span>
          </div>
          <div>
            <span class="text-gray-500 block">Aksi</span>
            <span class="font-semibold uppercase text-gray-900">{{ selectedLog.action }}</span>
          </div>
          <div>
            <span class="text-gray-500 block">Record ID</span>
            <span class="font-mono font-semibold text-gray-900 break-all">{{ selectedLog.record_id }}</span>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 class="text-xs font-bold uppercase text-gray-500 mb-1">Old Value</h4>
            <pre class="bg-gray-900 text-gray-100 rounded-lg p-3 text-xs overflow-auto max-h-72">{{ formatJSON(selectedLog.old_value) }}</pre>
          </div>
          <div>
            <h4 class="text-xs font-bold uppercase text-gray-500 mb-1">New Value</h4>
            <pre class="bg-gray-900 text-emerald-200 rounded-lg p-3 text-xs overflow-auto max-h-72">{{ formatJSON(selectedLog.new_value) }}</pre>
          </div>
        </div>

        <div v-if="selectedLog.metadata">
          <h4 class="text-xs font-bold uppercase text-gray-500 mb-1">Metadata</h4>
          <pre class="bg-gray-100 text-gray-800 rounded-lg p-3 text-xs overflow-auto max-h-40">{{ formatJSON(selectedLog.metadata) }}</pre>
        </div>
      </div>
    </UModal>
  </div>
</template>
