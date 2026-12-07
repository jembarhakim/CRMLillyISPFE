<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { fieldPaymentAdminApi } from '@/api/admin/field-payment'
import { accountAdminApi } from '@/api/admin/account'
import { uploadFileAdminApi } from '@/api/admin/file-upload'
import { formatIDR } from '@/helper/currency'
import { useRolePermissions } from '@/composables/useRolePermissions'
import { useCustomToast } from '@/composables/useCustomToast'
import { useApiHost } from '@/composables/useApiHost'

definePageMeta({
  middleware: ['auth', 'role-guard'],
  ssr: false,
})

useHead({ title: 'Setoran & Penagihan Lapangan - CRM System' })

const { isAdmin, isFinance, isTechnician } = useRolePermissions()
const canCollect = computed(() => isAdmin.value || isTechnician.value)
const canClose = computed(() => isAdmin.value || isFinance.value)

const apiHost = useApiHost()
const fpApi = fieldPaymentAdminApi()
const toast = useCustomToast()

const activeTab = ref<'collect' | 'closing'>('collect')

// Collector state (TECHNICIAN)
const invoiceSearch = ref('')
const openInvoices = ref<any[]>([])
const loadingInvoices = ref(false)
const selectedInvoice = ref<any | null>(null)
const paymentAmount = ref<number>(0)
const receiptPath = ref('')
const uploadingReceipt = ref(false)
const submittingCollect = ref(false)
const myPendingBalance = ref(0)
const myPayments = ref<any[]>([])

// Cashier closing state (FINANCE / SUPERADMIN)
const pendingPayments = ref<any[]>([])
const loadingPending = ref(false)
const accounts = ref<any[]>([])
const selectedCollectorId = ref('')
const selectedAccountId = ref('')
const selectedPaymentIds = ref<string[]>([])
const submittingClosing = ref(false)

const collectors = computed(() => {
  const map = new Map<string, { id: string; name: string; count: number; total: number }>()
  for (const p of pendingPayments.value) {
    const existing = map.get(p.collector_id) || {
      id: p.collector_id,
      name: p.collector_name || p.collector_id,
      count: 0,
      total: 0,
    }
    existing.count += 1
    existing.total += Number(p.amount || 0)
    map.set(p.collector_id, existing)
  }
  return Array.from(map.values())
})

const collectorPayments = computed(() => {
  if (!selectedCollectorId.value) return pendingPayments.value
  return pendingPayments.value.filter((p) => p.collector_id === selectedCollectorId.value)
})

const selectedClosingTotal = computed(() => {
  const idSet = new Set(selectedPaymentIds.value)
  return pendingPayments.value
    .filter((p) => idSet.has(p.id))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0)
})

const loadOpenInvoices = async () => {
  if (!canCollect.value) return
  loadingInvoices.value = true
  try {
    const res = await fpApi.getOpenInvoices(invoiceSearch.value.trim())
    openInvoices.value = res?.data || []
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal memuat tagihan', color: 'red' })
  } finally {
    loadingInvoices.value = false
  }
}

const loadMyPayments = async () => {
  if (!canCollect.value) return
  try {
    const res = await fpApi.getMyPayments()
    myPendingBalance.value = Number(res?.data?.pending_balance || 0)
    myPayments.value = res?.data?.items || []
  } catch {
    // non-fatal
  }
}

const loadClosingData = async () => {
  if (!canClose.value) return
  loadingPending.value = true
  try {
    const [pendingRes, accRes] = await Promise.all([
      fpApi.getPendingPayments(),
      accountAdminApi().getAllAccount(),
    ])
    pendingPayments.value = pendingRes?.data || []
    accounts.value = accRes?.data || []
    if (!selectedCollectorId.value && collectors.value.length > 0) {
      selectedCollectorId.value = collectors.value[0].id
    }
    if (!selectedAccountId.value && accounts.value.length > 0) {
      selectedAccountId.value = accounts.value[0].id
    }
    selectedPaymentIds.value = []
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal memuat data closing kasir', color: 'red' })
  } finally {
    loadingPending.value = false
  }
}

const selectInvoice = (inv: any) => {
  selectedInvoice.value = inv
  paymentAmount.value = Number(inv.outstanding || inv.amount || 0)
  receiptPath.value = ''
}

const handleReceiptUpload = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  uploadingReceipt.value = true
  try {
    const name = `field-${selectedInvoice.value?.id?.slice(0, 8) || 'receipt'}-${Date.now()}`
    const res = await uploadFileAdminApi().createUploadFile({
      name,
      path: 'cs-images/payment-receipts',
      file,
    })
    const filename = res?.data?.filename
    if (!filename) {
      throw new Error('Respon upload kwitansi tidak valid')
    }
    receiptPath.value = `cs-images/payment-receipts/${filename}`
    toast.add({ title: 'Berhasil', description: 'Foto kwitansi berhasil diunggah', color: 'green' })
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal mengunggah kwitansi', color: 'red' })
  } finally {
    uploadingReceipt.value = false
  }
}

const submitFieldPayment = async () => {
  if (!selectedInvoice.value) return
  if (!receiptPath.value) {
    toast.add({ title: 'Kwitansi Wajib', description: 'Unggah foto bukti kwitansi terlebih dahulu', color: 'red' })
    return
  }
  submittingCollect.value = true
  try {
    await fpApi.createFieldPayment({
      invoice_id: selectedInvoice.value.id,
      amount: Number(paymentAmount.value),
      receipt_path: receiptPath.value,
    })
    toast.add({
      title: 'Pembayaran Tercatat',
      description: 'Tagihan lunas dan saldo gantung kolektor diperbarui',
      color: 'green',
    })
    selectedInvoice.value = null
    paymentAmount.value = 0
    receiptPath.value = ''
    await Promise.all([loadOpenInvoices(), loadMyPayments()])
    if (canClose.value) await loadClosingData()
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal menyimpan penagihan', color: 'red' })
  } finally {
    submittingCollect.value = false
  }
}

const selectAllForCollector = () => {
  selectedPaymentIds.value = collectorPayments.value.map((p) => p.id)
}

const submitClosing = async () => {
  if (!selectedCollectorId.value || !selectedAccountId.value || selectedPaymentIds.value.length === 0) {
    toast.add({ title: 'Data Belum Lengkap', description: 'Pilih kolektor, akun kas, dan minimal 1 setoran', color: 'red' })
    return
  }
  submittingClosing.value = true
  try {
    await fpApi.closeCollectorPayments({
      collector_id: selectedCollectorId.value,
      account_id: selectedAccountId.value,
      payment_ids: selectedPaymentIds.value,
    })
    toast.add({
      title: 'Closing Berhasil',
      description: `Setoran sebesar ${formatIDR(selectedClosingTotal.value)} berhasil masuk kas perusahaan`,
      color: 'green',
    })
    await loadClosingData()
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal memproses closing setoran', color: 'red' })
  } finally {
    submittingClosing.value = false
  }
}

onMounted(async () => {
  if (!canCollect.value && canClose.value) {
    activeTab.value = 'closing'
  }
  await Promise.all([loadOpenInvoices(), loadMyPayments(), loadClosingData()])
})
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <AdminPageHeader
      class="w-full"
      title="Setoran & Penagihan Lapangan"
      description="Penerimaan uang tunai pelanggan oleh teknisi dan rekonsiliasi closing kasir harian oleh Finance."
      icon="banknotes"
      eyebrow="Keuangan Lapangan"
    />

    <div class="w-full py-6 px-4 sm:px-6 space-y-6">
      <!-- Tabs -->
      <div class="flex flex-wrap gap-2">
        <button
          v-if="canCollect"
          type="button"
          @click="activeTab = 'collect'"
          class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          :class="activeTab === 'collect' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'"
        >
          Terima Uang Tunai Pelanggan
        </button>
        <button
          v-if="canClose"
          type="button"
          @click="activeTab = 'closing'"
          class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          :class="activeTab === 'closing' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'"
        >
          Closing Setoran Lapangan ({{ pendingPayments.length }})
        </button>
      </div>

      <!-- TAB 1: TEKNISI / KOLEKTOR -->
      <div v-if="activeTab === 'collect' && canCollect" class="space-y-6">
        <!-- Saldo Gantung Card -->
        <div class="bg-white rounded-xl border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p class="text-xs font-medium uppercase text-amber-700">Saldo Gantung Dompet Kolektor Saya</p>
            <p class="text-2xl font-bold text-gray-900">{{ formatIDR(myPendingBalance) }}</p>
            <p class="text-xs text-gray-500">Total tunai pelanggan yang belum di-closing ke kasir Finance.</p>
          </div>
          <button
            type="button"
            @click="loadMyPayments"
            class="self-start sm:self-center px-3 py-1.5 text-xs border rounded-md bg-white hover:bg-gray-50"
          >
            Muat Ulang Saldo
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- Cari Tagihan Terbuka -->
          <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h3 class="text-base font-semibold text-gray-900">1. Pilih Tagihan Pelanggan</h3>
            <form @submit.prevent="loadOpenInvoices" class="flex gap-2">
              <input
                v-model.trim="invoiceSearch"
                type="text"
                placeholder="Cari No Invoice, Nama Pelanggan, atau No HP"
                class="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                :disabled="loadingInvoices"
                class="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {{ loadingInvoices ? '...' : 'Cari' }}
              </button>
            </form>

            <div v-if="openInvoices.length === 0" class="text-sm text-gray-500 py-6 text-center">
              Tidak ada tagihan terbuka yang cocok.
            </div>
            <div v-else class="divide-y border rounded-lg max-h-96 overflow-y-auto">
              <div
                v-for="inv in openInvoices"
                :key="inv.id"
                @click="selectInvoice(inv)"
                class="p-3 cursor-pointer hover:bg-blue-50 transition-colors flex items-center justify-between gap-3"
                :class="selectedInvoice?.id === inv.id ? 'bg-blue-50 border-l-4 border-blue-600' : ''"
              >
                <div class="min-w-0">
                  <p class="font-medium text-sm text-gray-900 truncate">{{ inv.customer_name || 'Pelanggan' }}</p>
                  <p class="text-xs text-gray-500">{{ inv.customer_phone || '-' }} · <span class="font-mono">{{ inv.id.slice(0, 8) }}...</span></p>
                </div>
                <div class="text-right shrink-0">
                  <p class="text-sm font-semibold text-gray-900">{{ formatIDR(inv.outstanding) }}</p>
                  <span class="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">{{ inv.status }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Form Input Tunai & Kwitansi -->
          <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <h3 class="text-base font-semibold text-gray-900">2. Terima Tunai &amp; Upload Kwitansi</h3>
            <div v-if="!selectedInvoice" class="text-sm text-gray-500 py-8 text-center">
              Pilih salah satu tagihan di sebelah kiri untuk memproses penagihan tunai.
            </div>
            <form v-else @submit.prevent="submitFieldPayment" class="space-y-4">
              <div class="p-3 rounded-lg bg-gray-50 text-sm space-y-1">
                <div class="flex justify-between">
                  <span class="text-gray-600">Pelanggan:</span>
                  <span class="font-medium">{{ selectedInvoice.customer_name }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">ID Invoice:</span>
                  <span class="font-mono text-xs">{{ selectedInvoice.id }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-gray-600">Sisa Tagihan (Wajib Lunas):</span>
                  <span class="font-bold text-red-600">{{ formatIDR(selectedInvoice.outstanding) }}</span>
                </div>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Nominal Diterima (Rp)</label>
                <input
                  v-model.number="paymentAmount"
                  type="number"
                  min="1"
                  required
                  class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  Foto Bukti Kwitansi <span class="text-red-500">*</span>
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  capture="environment"
                  @change="handleReceiptUpload"
                  class="block w-full text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-gray-300 file:text-xs file:bg-gray-50"
                />
                <p v-if="uploadingReceipt" class="mt-1 text-xs text-blue-600">Mengunggah foto kwitansi...</p>
                <p v-else-if="receiptPath" class="mt-1 text-xs text-green-700">Kwitansi tersimpan: {{ receiptPath }}</p>
              </div>

              <button
                type="submit"
                :disabled="submittingCollect || uploadingReceipt || !receiptPath"
                class="w-full py-2.5 px-4 text-sm font-medium bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {{ submittingCollect ? 'Menyimpan...' : 'Catat Pembayaran Tunai' }}
              </button>
            </form>
          </div>
        </div>

        <!-- Riwayat Kolektor Saya -->
        <div class="bg-white rounded-xl border border-gray-200 p-5">
          <h3 class="text-base font-semibold text-gray-900 mb-3">Riwayat Penagihan Saya</h3>
          <div class="overflow-x-auto">
            <table class="min-w-full text-sm text-left">
              <thead class="bg-gray-50 text-gray-600 text-xs">
                <tr>
                  <th class="px-3 py-2">Tanggal</th>
                  <th class="px-3 py-2">Pelanggan</th>
                  <th class="px-3 py-2">Invoice</th>
                  <th class="px-3 py-2">Nominal</th>
                  <th class="px-3 py-2">Status Closing</th>
                  <th class="px-3 py-2">Kwitansi</th>
                </tr>
              </thead>
              <tbody class="divide-y">
                <tr v-for="item in myPayments" :key="item.id">
                  <td class="px-3 py-2 text-xs text-gray-500">{{ new Date(item.created_at).toLocaleString('id-ID') }}</td>
                  <td class="px-3 py-2">{{ item.invoice?.customer?.name || '-' }}</td>
                  <td class="px-3 py-2 font-mono text-xs">{{ item.invoice_id }}</td>
                  <td class="px-3 py-2 font-medium">{{ formatIDR(item.amount) }}</td>
                  <td class="px-3 py-2">
                    <span
                      class="px-2 py-0.5 rounded-full text-xs"
                      :class="item.closing_id ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'"
                    >
                      {{ item.closing_id ? 'Sudah Closing' : 'Menunggu Closing' }}
                    </span>
                  </td>
                  <td class="px-3 py-2">
                    <a
                      v-if="item.receipt_path"
                      :href="`${apiHost}/uploads/${item.receipt_path}`"
                      target="_blank"
                      class="text-xs text-blue-600 hover:underline"
                    >
                      Lihat
                    </a>
                  </td>
                </tr>
                <tr v-if="myPayments.length === 0">
                  <td colspan="6" class="px-3 py-6 text-center text-gray-500 text-sm">Belum ada riwayat penagihan lapangan.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 2: FINANCE CLOSING -->
      <div v-if="activeTab === 'closing' && canClose" class="bg-white rounded-xl border border-gray-200 p-5 space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Kolektor / Teknisi</label>
              <select
                v-model="selectedCollectorId"
                @change="selectedPaymentIds = []"
                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white"
              >
                <option value="" disabled>Pilih kolektor</option>
                <option v-for="c in collectors" :key="c.id" :value="c.id">
                  {{ c.name }} ({{ c.count }} transaksi · {{ formatIDR(c.total) }})
                </option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Akun Kas Bank Tujuan</label>
              <select v-model="selectedAccountId" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white">
                <option value="" disabled>Pilih akun kas</option>
                <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
                  {{ acc.name }} ({{ formatIDR(acc.saldo || 0) }})
                </option>
              </select>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="selectAllForCollector"
              class="px-3 py-2 text-xs border rounded-md hover:bg-gray-50"
            >
              Pilih Semua
            </button>
            <button
              type="button"
              :disabled="submittingClosing || selectedPaymentIds.length === 0"
              @click="submitClosing"
              class="px-4 py-2 text-sm font-medium bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
            >
              {{ submittingClosing ? 'Memproses...' : `Closing Terpilih (${formatIDR(selectedClosingTotal)})` }}
            </button>
          </div>
        </div>

        <div class="overflow-x-auto border rounded-lg">
          <table class="min-w-full text-sm text-left">
            <thead class="bg-gray-50 text-gray-600 text-xs">
              <tr>
                <th class="px-3 py-2 w-10">Pilih</th>
                <th class="px-3 py-2">Waktu</th>
                <th class="px-3 py-2">Kolektor</th>
                <th class="px-3 py-2">Pelanggan</th>
                <th class="px-3 py-2">Invoice</th>
                <th class="px-3 py-2">Nominal</th>
                <th class="px-3 py-2">Kwitansi</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              <tr v-for="p in collectorPayments" :key="p.id">
                <td class="px-3 py-2">
                  <input type="checkbox" :value="p.id" v-model="selectedPaymentIds" class="rounded border-gray-300" />
                </td>
                <td class="px-3 py-2 text-xs text-gray-500">{{ new Date(p.created_at).toLocaleString('id-ID') }}</td>
                <td class="px-3 py-2 font-medium">{{ p.collector_name || p.collector_id }}</td>
                <td class="px-3 py-2">{{ p.customer_name || '-' }}</td>
                <td class="px-3 py-2 font-mono text-xs">{{ p.invoice_id }}</td>
                <td class="px-3 py-2 font-semibold">{{ formatIDR(p.amount) }}</td>
                <td class="px-3 py-2">
                  <a
                    v-if="p.receipt_path"
                    :href="`${apiHost}/uploads/${p.receipt_path}`"
                    target="_blank"
                    class="text-xs text-blue-600 hover:underline"
                  >
                    Lihat Bukti
                  </a>
                </td>
              </tr>
              <tr v-if="!loadingPending && collectorPayments.length === 0">
                <td colspan="7" class="px-3 py-8 text-center text-gray-500">
                  Tidak ada setoran tunai lapangan yang menunggu closing.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
