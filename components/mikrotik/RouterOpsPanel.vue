<template>
  <div v-if="canViewCredentials || canViewAutoIsolation" class="space-y-6">
    <!-- NET-01: Encrypted Router / RADIUS Credentials -->
    <div v-if="canViewCredentials" class="bg-white rounded-lg shadow-sm border border-gray-200">
      <div class="px-6 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Kredensial Router Terenkripsi</h3>
          <p class="text-xs text-gray-500">
            Simpan kredensial MikroTik RouterOS atau RADIUS secara terenkripsi untuk otomasi jaringan.
          </p>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="loadCredentials"
            :disabled="loadingCredentials"
            class="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            {{ loadingCredentials ? 'Memuat...' : 'Muat Ulang' }}
          </button>
          <button
            v-if="canManageCredentials"
            type="button"
            @click="toggleCredentialForm"
            class="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            {{ showCredentialForm ? 'Tutup Form' : '+ Tambah Kredensial' }}
          </button>
        </div>
      </div>

      <div class="p-6 space-y-4">
        <form
          v-if="showCredentialForm && canManageCredentials"
          @submit.prevent="saveCredential"
          class="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200"
        >
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Nama Router *</label>
            <input
              v-model.trim="credentialForm.name"
              type="text"
              placeholder="mis: Core MikroTik SDYU"
              class="w-full px-3 py-2 text-xs border border-gray-300 rounded bg-white"
              required
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Vendor *</label>
            <select
              v-model="credentialForm.vendor"
              class="w-full px-3 py-2 text-xs border border-gray-300 rounded bg-white"
            >
              <option value="mikrotik">MikroTik (RouterOS API)</option>
              <option value="radius">RADIUS</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Host / IP *</label>
            <input
              v-model.trim="credentialForm.host"
              type="text"
              placeholder="mis: 103.148.18.248"
              class="w-full px-3 py-2 text-xs border border-gray-300 rounded bg-white"
              required
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Port *</label>
            <input
              v-model.number="credentialForm.port"
              type="number"
              min="1"
              max="65535"
              class="w-full px-3 py-2 text-xs border border-gray-300 rounded bg-white"
              required
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Username *</label>
            <input
              v-model.trim="credentialForm.username"
              type="text"
              placeholder="admin"
              class="w-full px-3 py-2 text-xs border border-gray-300 rounded bg-white"
              required
            />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Password *</label>
            <input
              v-model="credentialForm.password"
              type="password"
              placeholder="••••••••"
              class="w-full px-3 py-2 text-xs border border-gray-300 rounded bg-white"
              required
            />
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-medium text-gray-700 mb-1">Catatan</label>
            <input
              v-model.trim="credentialForm.notes"
              type="text"
              placeholder="Opsional (lokasi POP / catatan router)"
              class="w-full px-3 py-2 text-xs border border-gray-300 rounded bg-white"
            />
          </div>
          <div class="flex items-end gap-4 pb-1">
            <label class="inline-flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
              <input v-model="credentialForm.use_tls" type="checkbox" class="rounded border-gray-300" />
              Gunakan TLS
            </label>
            <label class="inline-flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
              <input v-model="credentialForm.is_default" type="checkbox" class="rounded border-gray-300" />
              Jadikan Default
            </label>
          </div>
          <div class="md:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              @click="resetCredentialForm"
              class="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded text-gray-700 bg-white hover:bg-gray-50"
            >
              Reset
            </button>
            <button
              type="submit"
              :disabled="savingCredential"
              class="px-4 py-1.5 text-xs font-medium bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              {{ savingCredential ? 'Menyimpan...' : 'Simpan Kredensial' }}
            </button>
          </div>
        </form>

        <div v-if="loadingCredentials && credentials.length === 0" class="text-xs text-gray-500 py-4 text-center">
          Memuat daftar kredensial router...
        </div>
        <div v-else-if="credentials.length === 0" class="text-xs text-gray-500 py-4 text-center">
          Belum ada kredensial router tersimpan.
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            v-for="cred in credentials"
            :key="cred.id"
            class="p-4 rounded-lg border border-gray-200 bg-slate-50 flex items-start justify-between gap-3"
          >
            <div class="space-y-1 text-xs min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-semibold text-gray-900">{{ cred.name }}</span>
                <span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 uppercase text-[10px] font-medium">
                  {{ cred.vendor }}
                </span>
                <span
                  v-if="cred.is_default"
                  class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-medium"
                >
                  Default
                </span>
                <span
                  v-if="cred.use_tls"
                  class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-medium"
                >
                  TLS
                </span>
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-medium"
                  :class="cred.is_active !== false ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'"
                >
                  {{ cred.is_active !== false ? 'Aktif' : 'Nonaktif' }}
                </span>
              </div>
              <p class="font-mono text-gray-700">{{ cred.host }}:{{ cred.port }}</p>
              <p class="text-gray-600">Username: <span class="font-medium">{{ cred.username }}</span></p>
              <p v-if="cred.notes" class="text-gray-500">{{ cred.notes }}</p>
            </div>
            <button
              v-if="canDeleteCredentials"
              type="button"
              @click="removeCredential(cred)"
              :disabled="deletingId === cred.id"
              class="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100 disabled:opacity-50 shrink-0"
            >
              {{ deletingId === cred.id ? 'Menghapus...' : 'Hapus' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- PAY-05: Auto-Isolation & Dry-Run Simulation -->
    <div v-if="canViewAutoIsolation" class="bg-white rounded-lg shadow-sm border border-gray-200">
      <div class="px-6 py-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">Auto-Isolir &amp; Simulasi Dry-Run</h3>
          <p class="text-xs text-gray-500">
            Pantau konfigurasi auto-isolir tagihan jatuh tempo serta jalankan simulasi atau eksekusi langsung ke router.
          </p>
        </div>
        <button
          type="button"
          @click="loadAutoIsolationConfig"
          :disabled="loadingConfig"
          class="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
        >
          {{ loadingConfig ? 'Memuat...' : 'Muat Ulang Konfigurasi' }}
        </button>
      </div>

      <div class="p-6 space-y-5">
        <div v-if="autoConfig" class="flex flex-wrap items-center gap-2 text-xs">
          <span
            class="px-2.5 py-1 rounded-full font-medium"
            :class="autoConfig.auto_enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'"
          >
            Auto Harian: {{ autoConfig.auto_enabled ? 'Aktif' : 'Nonaktif' }}
          </span>
          <span class="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-medium">
            Grace Period Default: {{ autoConfig.grace_period_days }} hari
          </span>
          <span class="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 font-medium">
            Address-List: {{ autoConfig.address_list || 'ISOLIR' }}
          </span>
          <span class="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-medium">
            PPP Profile: {{ autoConfig.ppp_profile || 'ISOLIR' }}
          </span>
        </div>

        <div v-if="canRunAutoIsolation" class="flex flex-wrap items-end gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Grace Period (Hari)</label>
            <input
              v-model.number="graceDays"
              type="number"
              min="0"
              class="w-32 px-3 py-2 text-xs border border-gray-300 rounded bg-white"
            />
          </div>
          <button
            type="button"
            @click="executeAutoIsolation(true)"
            :disabled="runningIsolation"
            class="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
          >
            {{ runningIsolation ? 'Memproses...' : 'Simulasi (Dry-Run)' }}
          </button>
          <button
            type="button"
            @click="executeAutoIsolation(false)"
            :disabled="runningIsolation"
            class="px-4 py-2 text-xs font-medium bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
          >
            {{ runningIsolation ? 'Memproses...' : 'Jalankan Isolir Live' }}
          </button>
        </div>

        <!-- Run Report -->
        <div v-if="isolationReport" class="space-y-3">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div class="p-3 rounded-lg border bg-slate-50">
              <p class="text-gray-500">Mode</p>
              <p class="font-semibold text-gray-900 mt-0.5">
                {{ isolationReport.dry_run ? 'Simulasi (Dry-Run)' : 'Live Execution' }}
              </p>
            </div>
            <div class="p-3 rounded-lg border bg-slate-50">
              <p class="text-gray-500">Kandidat</p>
              <p class="font-semibold text-gray-900 mt-0.5">{{ isolationReport.candidate_count ?? 0 }}</p>
            </div>
            <div class="p-3 rounded-lg border bg-green-50 border-green-200">
              <p class="text-green-700">Berhasil Diisolir</p>
              <p class="font-semibold text-green-900 mt-0.5">{{ isolationReport.isolated_count ?? 0 }}</p>
            </div>
            <div class="p-3 rounded-lg border bg-red-50 border-red-200">
              <p class="text-red-700">Gagal</p>
              <p class="font-semibold text-red-900 mt-0.5">{{ isolationReport.failed_count ?? 0 }}</p>
            </div>
          </div>

          <div
            v-if="Array.isArray(isolationReport.candidates) && isolationReport.candidates.length > 0"
            class="overflow-x-auto border border-gray-200 rounded-lg"
          >
            <table class="min-w-full divide-y divide-gray-200 text-xs">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-3 py-2 text-left font-semibold text-gray-700">Pelanggan</th>
                  <th class="px-3 py-2 text-left font-semibold text-gray-700">Terlambat</th>
                  <th class="px-3 py-2 text-left font-semibold text-gray-700">IP Address</th>
                  <th class="px-3 py-2 text-left font-semibold text-gray-700">Akun PPPoE</th>
                  <th class="px-3 py-2 text-left font-semibold text-gray-700">Hasil</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200 bg-white">
                <tr v-for="(item, idx) in isolationReport.candidates" :key="`${item.customer_id}-${idx}`">
                  <td class="px-3 py-2 font-medium text-gray-900">{{ item.customer_name || item.customer_id }}</td>
                  <td class="px-3 py-2 text-gray-700">{{ item.days_overdue }} hari</td>
                  <td class="px-3 py-2 font-mono text-gray-700">{{ (item.ip_addresses || []).join(', ') || '-' }}</td>
                  <td class="px-3 py-2 font-mono text-gray-700">{{ (item.pppoe_accounts || []).join(', ') || '-' }}</td>
                  <td class="px-3 py-2 text-gray-700">{{ item.outcome || item.action || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="text-xs text-gray-500">Tidak ada pelanggan menunggak yang memenuhi kriteria isolir.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { mikrotikAdminApi } from '@/api/admin/mikrotik'
import { useCustomToast } from '@/composables/useCustomToast'
import { useRolePermissions } from '@/composables/useRolePermissions'

interface RouterCredentialItem {
  id: string
  name: string
  vendor: 'mikrotik' | 'radius' | string
  host: string
  port: number
  username: string
  use_tls?: boolean
  is_default?: boolean
  is_active?: boolean
  notes?: string
}

interface AutoIsolationConfig {
  auto_enabled: boolean
  grace_period_days: number
  address_list: string
  ppp_profile: string
}

interface IsolationCandidate {
  customer_id: string
  customer_name: string
  invoice_id: string
  amount: number
  days_overdue: number
  ip_addresses?: string[]
  mac_addresses?: string[]
  pppoe_accounts?: string[]
  action: string
  outcome: string
}

interface IsolationRunReport {
  dry_run: boolean
  grace_period_days: number
  address_list: string
  candidate_count: number
  isolated_count: number
  failed_count: number
  candidates: IsolationCandidate[]
}

const toast = useCustomToast()
const { isAdmin, isFinance, isNOC, isManagement } = useRolePermissions()

const canViewCredentials = computed(() => isAdmin.value || isNOC.value || isManagement.value)
const canManageCredentials = computed(() => isAdmin.value || isNOC.value)
const canDeleteCredentials = computed(() => isAdmin.value)
const canViewAutoIsolation = computed(() => isAdmin.value || isFinance.value || isNOC.value || isManagement.value)
const canRunAutoIsolation = computed(() => isAdmin.value || isFinance.value || isNOC.value)

const credentials = ref<RouterCredentialItem[]>([])
const loadingCredentials = ref(false)
const showCredentialForm = ref(false)
const savingCredential = ref(false)
const deletingId = ref<string | null>(null)

const credentialForm = ref<{
  name: string
  vendor: 'mikrotik' | 'radius'
  host: string
  port: number
  username: string
  password: string
  use_tls: boolean
  is_default: boolean
  notes: string
}>({
  name: '',
  vendor: 'mikrotik',
  host: '',
  port: 8728,
  username: '',
  password: '',
  use_tls: false,
  is_default: false,
  notes: ''
})

const autoConfig = ref<AutoIsolationConfig | null>(null)
const loadingConfig = ref(false)
const graceDays = ref<number>(3)
const runningIsolation = ref(false)
const isolationReport = ref<IsolationRunReport | null>(null)

const resetCredentialForm = () => {
  credentialForm.value = {
    name: '',
    vendor: 'mikrotik',
    host: '',
    port: 8728,
    username: '',
    password: '',
    use_tls: false,
    is_default: false,
    notes: ''
  }
}

const toggleCredentialForm = () => {
  showCredentialForm.value = !showCredentialForm.value
}

const loadCredentials = async () => {
  if (!canViewCredentials.value) return
  loadingCredentials.value = true
  try {
    const res: any = await mikrotikAdminApi().credentials.list()
    credentials.value = Array.isArray(res?.data) ? res.data : []
  } catch (err: any) {
    toast.error('Gagal', err?.message || 'Gagal memuat kredensial router')
  } finally {
    loadingCredentials.value = false
  }
}

const saveCredential = async () => {
  const f = credentialForm.value
  if (!f.name || !f.host || !f.username || !f.password || !f.port || f.port < 1) {
    toast.warning('Validasi', 'Nama, host, port, username, dan password wajib diisi')
    return
  }

  savingCredential.value = true
  try {
    await mikrotikAdminApi().credentials.upsert({
      name: f.name,
      vendor: f.vendor,
      host: f.host,
      port: Number(f.port),
      username: f.username,
      password: f.password,
      use_tls: f.use_tls,
      is_default: f.is_default,
      notes: f.notes || undefined
    })
    toast.success('Berhasil', 'Kredensial router terenkripsi berhasil disimpan')
    resetCredentialForm()
    showCredentialForm.value = false
    await loadCredentials()
  } catch (err: any) {
    toast.error('Gagal', err?.message || 'Gagal menyimpan kredensial router')
  } finally {
    savingCredential.value = false
  }
}

const removeCredential = async (cred: RouterCredentialItem) => {
  if (!canDeleteCredentials.value) return
  if (!window.confirm(`Hapus kredensial router "${cred.name}"?`)) return

  deletingId.value = cred.id
  try {
    await mikrotikAdminApi().credentials.remove(cred.id)
    toast.success('Berhasil', 'Kredensial router berhasil dihapus')
    await loadCredentials()
  } catch (err: any) {
    toast.error('Gagal', err?.message || 'Gagal menghapus kredensial router')
  } finally {
    deletingId.value = null
  }
}

const loadAutoIsolationConfig = async () => {
  if (!canViewAutoIsolation.value) return
  loadingConfig.value = true
  try {
    const res: any = await mikrotikAdminApi().autoIsolation.getConfig()
    if (res?.data) {
      autoConfig.value = res.data as AutoIsolationConfig
      if (typeof res.data.grace_period_days === 'number') {
        graceDays.value = res.data.grace_period_days
      }
    }
  } catch (err: any) {
    toast.error('Gagal', err?.message || 'Gagal memuat konfigurasi auto-isolir')
  } finally {
    loadingConfig.value = false
  }
}

const executeAutoIsolation = async (dryRun: boolean) => {
  if (!canRunAutoIsolation.value) return
  const normalizedGrace = Math.max(0, Number(graceDays.value) || 0)

  if (!dryRun) {
    const confirmed = window.confirm(
      `Jalankan auto-isolir LIVE untuk tagihan melewati grace period ${normalizedGrace} hari? Pelanggan menunggak akan diisolir di router.`
    )
    if (!confirmed) return
  }

  runningIsolation.value = true
  try {
    const res: any = await mikrotikAdminApi().autoIsolation.run({
      dry_run: dryRun,
      grace_period_days: normalizedGrace
    })
    isolationReport.value = res?.data || null
    toast.success(
      dryRun ? 'Simulasi Selesai' : 'Auto-Isolir Selesai',
      res?.message || (dryRun ? 'Simulasi dry-run selesai' : 'Eksekusi auto-isolir selesai')
    )
  } catch (err: any) {
    toast.error('Gagal', err?.message || 'Gagal menjalankan auto-isolir')
  } finally {
    runningIsolation.value = false
  }
}

onMounted(() => {
  void loadCredentials()
  void loadAutoIsolationConfig()
})
</script>
