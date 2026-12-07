<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { itemsTransactionAdminApi } from '@/api/admin/items-transaction'
import { itemsCatalogAdminApi } from '@/api/admin/items-catalog'
import { userManagementAdminApi } from '@/api/admin/user-management'
import { useRolePermissions } from '@/composables/useRolePermissions'
import { useCustomToast } from '@/composables/useCustomToast'

definePageMeta({
  middleware: ['auth', 'role-guard'],
  ssr: false,
})

useHead({ title: 'Mutasi Stok Multi-Lokasi - CRM System' })

const { isAdmin, isCustomerService, isTechnician } = useRolePermissions()
const canTransfer = computed(() => isAdmin.value || isCustomerService.value || isTechnician.value)

const txApi = itemsTransactionAdminApi()
const catalogApi = itemsCatalogAdminApi()
const userApi = userManagementAdminApi()
const toast = useCustomToast()

const activeTab = ref<'balance' | 'transfer' | 'mutations'>('balance')

const itemsCatalog = ref<any[]>([])
const technicians = ref<any[]>([])

// Balance tab
const balances = ref<any[]>([])
const balanceHolderFilter = ref('')
const balanceItemFilter = ref('')
const includeZero = ref(false)
const loadingBalance = ref(false)

// Transfer tab
const sourceHolderId = ref('') // '' = warehouse
const destinationHolderId = ref('')
const transferDate = ref(new Date().toISOString().slice(0, 10))
const transferNotes = ref('')
const transferItems = ref<Array<{ id_items: string; quantity: number; unit: string; notes: string }>>([
  { id_items: '', quantity: 1, unit: 'PCS', notes: '' },
])
const submittingTransfer = ref(false)

// Mutations tab
const mutations = ref<any[]>([])
const mutHolderFilter = ref('')
const mutKindFilter = ref('')
const mutDateFrom = ref('')
const mutDateTo = ref('')
const loadingMutations = ref(false)

const loadReferenceData = async () => {
  try {
    const [itemsRes, techRes] = await Promise.allSettled([
      catalogApi.getItems(),
      userApi.getAllUsers({ query: { role: 'TECHNICIAN' } }),
    ])
    if (itemsRes.status === 'fulfilled') {
      itemsCatalog.value = itemsRes.value?.data || []
    }
    if (techRes.status === 'fulfilled') {
      const users = techRes.value?.data || []
      technicians.value = Array.isArray(users) ? users : []
    }
  } catch {
    // non-fatal
  }
}

const loadBalances = async () => {
  loadingBalance.value = true
  try {
    const res = await txApi.getStockBalance({
      holder_id: balanceHolderFilter.value || undefined,
      item_id: balanceItemFilter.value || undefined,
      include_zero: includeZero.value,
    })
    balances.value = res?.data || []
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal memuat saldo stok', color: 'red' })
  } finally {
    loadingBalance.value = false
  }
}

const loadMutations = async () => {
  loadingMutations.value = true
  try {
    const res = await txApi.getStockMutations({
      holder_id: mutHolderFilter.value || undefined,
      kind: mutKindFilter.value || undefined,
      date_from: mutDateFrom.value || undefined,
      date_to: mutDateTo.value || undefined,
      limit: 50,
    })
    mutations.value = res?.data || []
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal memuat riwayat mutasi', color: 'red' })
  } finally {
    loadingMutations.value = false
  }
}

const addTransferRow = () => {
  transferItems.value.push({ id_items: '', quantity: 1, unit: 'PCS', notes: '' })
}

const removeTransferRow = (idx: number) => {
  if (transferItems.value.length > 1) {
    transferItems.value.splice(idx, 1)
  }
}

const onSelectCatalogItem = (row: { id_items: string; unit: string }) => {
  const found = itemsCatalog.value.find((i) => i.id === row.id_items)
  if (found?.default_unit) {
    row.unit = found.default_unit
  }
}

const submitTransfer = async () => {
  if (!destinationHolderId.value) {
    toast.add({ title: 'Tujuan Wajib', description: 'Pilih teknisi tujuan transfer stok', color: 'red' })
    return
  }
  const cleanItems = transferItems.value.filter((i) => i.id_items && i.quantity > 0)
  if (cleanItems.length === 0) {
    toast.add({ title: 'Item Kosong', description: 'Pilih minimal 1 item dan jumlah yang valid', color: 'red' })
    return
  }

  submittingTransfer.value = true
  try {
    await txApi.createTransfer({
      source_holder_id: sourceHolderId.value || null,
      destination_holder_id: destinationHolderId.value,
      date: transferDate.value,
      notes: transferNotes.value.trim() || undefined,
      items: cleanItems.map((i) => ({
        id_items: i.id_items,
        quantity: Number(i.quantity),
        unit: i.unit,
        notes: i.notes?.trim() || undefined,
      })),
    })
    toast.add({ title: 'Berhasil', description: 'Transfer stok multi-lokasi berhasil dicatat', color: 'green' })
    transferNotes.value = ''
    transferItems.value = [{ id_items: '', quantity: 1, unit: 'PCS', notes: '' }]
    await Promise.all([loadBalances(), loadMutations()])
    activeTab.value = 'balance'
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal memproses transfer stok', color: 'red' })
  } finally {
    submittingTransfer.value = false
  }
}

onMounted(async () => {
  await loadReferenceData()
  await Promise.all([loadBalances(), loadMutations()])
})
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <AdminPageHeader
      class="w-full"
      title="Mutasi Stok Multi-Lokasi"
      description="Pantau saldo barang Gudang Utama vs saldo yang dibawa teknisi serta catat transfer stok."
      icon="truck"
      eyebrow="Inventory & Stok"
    />

    <div class="w-full py-6 px-4 sm:px-6 space-y-5">
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          @click="activeTab = 'balance'"
          class="px-4 py-2 text-sm font-medium rounded-lg"
          :class="activeTab === 'balance' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-700'"
        >
          Saldo per Lokasi ({{ balances.length }})
        </button>
        <button
          v-if="canTransfer"
          type="button"
          @click="activeTab = 'transfer'"
          class="px-4 py-2 text-sm font-medium rounded-lg"
          :class="activeTab === 'transfer' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-700'"
        >
          Transfer Stok (Gudang → Teknisi)
        </button>
        <button
          type="button"
          @click="activeTab = 'mutations'"
          class="px-4 py-2 text-sm font-medium rounded-lg"
          :class="activeTab === 'mutations' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-700'"
        >
          Riwayat Mutasi ({{ mutations.length }})
        </button>
      </div>

      <!-- TAB 1: BALANCE -->
      <div v-if="activeTab === 'balance'" class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <div class="flex flex-wrap items-end gap-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Lokasi Pemegang</label>
            <select v-model="balanceHolderFilter" @change="loadBalances" class="px-3 py-2 text-sm border rounded-md bg-white">
              <option value="">Semua Lokasi</option>
              <option value="warehouse">Gudang Utama</option>
              <option v-for="t in technicians" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Filter Barang</label>
            <select v-model="balanceItemFilter" @change="loadBalances" class="px-3 py-2 text-sm border rounded-md bg-white">
              <option value="">Semua Barang</option>
              <option v-for="item in itemsCatalog" :key="item.id" :value="item.id">{{ item.name }}</option>
            </select>
          </div>
          <label class="flex items-center gap-2 text-sm text-gray-700 pb-2">
            <input type="checkbox" v-model="includeZero" @change="loadBalances" />
            Tampilkan saldo 0
          </label>
        </div>

        <div class="overflow-x-auto border rounded-lg">
          <table class="min-w-full text-sm text-left">
            <thead class="bg-gray-50 text-gray-600 text-xs">
              <tr>
                <th class="px-4 py-2.5">Lokasi / Pemegang</th>
                <th class="px-4 py-2.5">Nama Barang</th>
                <th class="px-4 py-2.5">Unit</th>
                <th class="px-4 py-2.5 text-right">Saldo</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              <tr v-for="(b, idx) in balances" :key="idx">
                <td class="px-4 py-2.5 font-medium">
                  <span
                    class="px-2 py-0.5 rounded-full text-xs"
                    :class="b.holder_id ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'"
                  >
                    {{ b.holder_name || (b.holder_id || 'Gudang Utama') }}
                  </span>
                </td>
                <td class="px-4 py-2.5">{{ b.item_name || b.item_id }}</td>
                <td class="px-4 py-2.5">{{ b.unit }}</td>
                <td class="px-4 py-2.5 text-right font-bold">{{ b.balance }}</td>
              </tr>
              <tr v-if="!loadingBalance && balances.length === 0">
                <td colspan="4" class="px-4 py-8 text-center text-gray-500">Belum ada saldo stok tercatat.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 2: TRANSFER FORM -->
      <div v-if="activeTab === 'transfer' && canTransfer" class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <form @submit.prevent="submitTransfer" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Dari Lokasi Asal</label>
              <select v-model="sourceHolderId" class="w-full px-3 py-2 text-sm border rounded-md bg-white">
                <option value="">Gudang Utama</option>
                <option v-for="t in technicians" :key="t.id" :value="t.id">Teknisi: {{ t.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Ke Teknisi Tujuan <span class="text-red-500">*</span></label>
              <select v-model="destinationHolderId" required class="w-full px-3 py-2 text-sm border rounded-md bg-white">
                <option value="" disabled>Pilih teknisi tujuan</option>
                <option v-for="t in technicians" :key="t.id" :value="t.id">{{ t.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Tanggal Transfer <span class="text-red-500">*</span></label>
              <input v-model="transferDate" type="date" required class="w-full px-3 py-2 text-sm border rounded-md" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Catatan</label>
            <input
              v-model="transferNotes"
              type="text"
              placeholder="Misal: Pembekalan stok tim pasang baru area SDYU"
              class="w-full px-3 py-2 text-sm border rounded-md"
            />
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label class="text-sm font-medium text-gray-800">Daftar Barang</label>
              <button type="button" @click="addTransferRow" class="text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded hover:bg-blue-100">
                + Tambah Baris
              </button>
            </div>
            <div v-for="(row, idx) in transferItems" :key="idx" class="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
              <div class="md:col-span-5">
                <select
                  v-model="row.id_items"
                  @change="onSelectCatalogItem(row)"
                  required
                  class="w-full px-3 py-2 text-sm border rounded-md bg-white"
                >
                  <option value="" disabled>Pilih item</option>
                  <option v-for="item in itemsCatalog" :key="item.id" :value="item.id">{{ item.name }}</option>
                </select>
              </div>
              <div class="md:col-span-2">
                <input v-model.number="row.quantity" type="number" min="1" required class="w-full px-3 py-2 text-sm border rounded-md" />
              </div>
              <div class="md:col-span-2">
                <select v-model="row.unit" required class="w-full px-3 py-2 text-sm border rounded-md bg-white">
                  <option value="PCS">PCS</option>
                  <option value="M">M</option>
                  <option value="KG">KG</option>
                  <option value="BOX">BOX</option>
                  <option value="ROLL">ROLL</option>
                </select>
              </div>
              <div class="md:col-span-2">
                <input v-model="row.notes" type="text" placeholder="Catatan item" class="w-full px-3 py-2 text-sm border rounded-md" />
              </div>
              <div class="md:col-span-1 text-right">
                <button type="button" @click="removeTransferRow(idx)" class="text-xs text-red-600 hover:underline">Hapus</button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            :disabled="submittingTransfer"
            class="px-5 py-2 text-sm font-medium bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            {{ submittingTransfer ? 'Memproses...' : 'Simpan Transfer Stok' }}
          </button>
        </form>
      </div>

      <!-- TAB 3: MUTATIONS -->
      <div v-if="activeTab === 'mutations'" class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <div class="flex flex-wrap items-end gap-3">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Pemegang</label>
            <select v-model="mutHolderFilter" @change="loadMutations" class="px-3 py-2 text-sm border rounded-md bg-white">
              <option value="">Semua</option>
              <option value="warehouse">Gudang Utama</option>
              <option v-for="t in technicians" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Jenis Mutasi</label>
            <select v-model="mutKindFilter" @change="loadMutations" class="px-3 py-2 text-sm border rounded-md bg-white">
              <option value="">Semua Jenis</option>
              <option value="in">Masuk (Restock)</option>
              <option value="out">Keluar (Pemakaian)</option>
              <option value="transfer_in">Transfer Masuk</option>
              <option value="transfer_out">Transfer Keluar</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Dari Tanggal</label>
            <input v-model="mutDateFrom" type="date" @change="loadMutations" class="px-3 py-2 text-sm border rounded-md" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Sampai Tanggal</label>
            <input v-model="mutDateTo" type="date" @change="loadMutations" class="px-3 py-2 text-sm border rounded-md" />
          </div>
        </div>

        <div class="overflow-x-auto border rounded-lg">
          <table class="min-w-full text-sm text-left">
            <thead class="bg-gray-50 text-gray-600 text-xs">
              <tr>
                <th class="px-4 py-2.5">Tanggal</th>
                <th class="px-4 py-2.5">Ref</th>
                <th class="px-4 py-2.5">Jenis</th>
                <th class="px-4 py-2.5">Pemegang</th>
                <th class="px-4 py-2.5">Barang</th>
                <th class="px-4 py-2.5 text-right">Qty</th>
                <th class="px-4 py-2.5">Penanggung Jawab</th>
                <th class="px-4 py-2.5">Catatan</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              <tr v-for="(m, idx) in mutations" :key="idx">
                <td class="px-4 py-2.5 text-xs text-gray-500">{{ m.date }}</td>
                <td class="px-4 py-2.5 font-mono text-xs">{{ m.ref }}</td>
                <td class="px-4 py-2.5">
                  <span class="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700">{{ m.kind }}</span>
                </td>
                <td class="px-4 py-2.5">{{ m.holder_name || 'Gudang Utama' }}</td>
                <td class="px-4 py-2.5 font-medium">{{ m.item_name || m.item_id }}</td>
                <td class="px-4 py-2.5 text-right font-semibold">{{ m.quantity }} {{ m.unit }}</td>
                <td class="px-4 py-2.5 text-xs text-gray-700">{{ m.recorded_by_name || m.recorded_by_id || '-' }}</td>
                <td class="px-4 py-2.5 text-xs text-gray-600">{{ m.notes || m.item_notes || '-' }}</td>
              </tr>
              <tr v-if="!loadingMutations && mutations.length === 0">
                <td colspan="8" class="px-4 py-8 text-center text-gray-500">Belum ada riwayat mutasi stok.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
