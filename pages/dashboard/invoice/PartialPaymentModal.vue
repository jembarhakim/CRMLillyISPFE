<template>
  <div class="fixed inset-0 z-50 overflow-y-auto">
    <div class="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
      <div class="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" @click="$emit('close')"></div>

      <div class="inline-block overflow-hidden text-left align-bottom bg-white rounded-lg shadow-xl transition-all transform sm:my-8 sm:align-middle sm:max-w-xl sm:w-full">
        <div class="px-6 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h3 class="text-lg font-medium text-gray-900">Pembayaran Manual &amp; Cicilan</h3>
            <p class="text-xs text-gray-500">Pembayaran sebagian akan mengubah status menjadi Dibayar Sebagian.</p>
          </div>
          <button
            @click="$emit('close')"
            class="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>

        <div class="px-6 py-4 max-h-[80vh] overflow-y-auto space-y-5">
          <div class="p-4 bg-gray-50 rounded-lg">
            <h4 class="font-medium text-gray-900 mb-2">Detail Tagihan</h4>
            <div class="space-y-1 text-sm text-gray-600">
              <div class="flex justify-between">
                <span>ID Tagihan:</span>
                <span class="font-mono text-xs">{{ invoice.id }}</span>
              </div>
              <div class="flex justify-between">
                <span>Total Tagihan:</span>
                <span class="font-medium">{{ formatIDR(invoice.amount) }}</span>
              </div>
              <div class="flex justify-between">
                <span>Total Dibayar:</span>
                <span class="font-medium">{{ formatIDR(totalPaid) }}</span>
              </div>
              <div class="flex justify-between">
                <span>Sisa Tagihan:</span>
                <span class="font-medium text-red-600">{{ formatIDR(outstandingAmount) }}</span>
              </div>
            </div>
          </div>

          <form @submit.prevent="submitPayment" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="method" class="block text-sm font-medium text-gray-700 mb-1">Metode Pembayaran</label>
                <select
                  id="method"
                  v-model="method"
                  class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                >
                  <option value="cash">Tunai (Cash)</option>
                  <option value="transfer">Transfer Bank Manual</option>
                  <option value="manual">Lainnya (Manual)</option>
                </select>
              </div>
              <div>
                <label for="accountId" class="block text-sm font-medium text-gray-700 mb-1">Akun Kas Tujuan</label>
                <select
                  id="accountId"
                  v-model="selectedAccountId"
                  class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-white text-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                >
                  <option value="">Default Perusahaan</option>
                  <option v-for="acc in accounts" :key="acc.id" :value="acc.id">
                    {{ acc.name }} ({{ formatIDR(acc.saldo || 0) }})
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label for="amount" class="block text-sm font-medium text-gray-700 mb-1">Jumlah Pembayaran</label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">Rp</span>
                <input
                  id="amount"
                  v-model.number="paymentAmount"
                  type="number"
                  min="1"
                  :max="outstandingAmount"
                  class="block w-full pl-12 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                  placeholder="Masukkan jumlah pembayaran"
                  required
                />
              </div>
              <p class="mt-1 text-xs text-gray-500">Maksimum: {{ formatIDR(outstandingAmount) }}</p>
            </div>

            <div>
              <label for="receipt" class="block text-sm font-medium text-gray-700 mb-1">
                Upload Bukti Struk / Transfer (Opsional)
              </label>
              <input
                id="receipt"
                type="file"
                accept="image/*,.pdf"
                @change="handleReceiptChange"
                class="block w-full text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border file:border-gray-300 file:text-xs file:font-medium file:bg-gray-50 hover:file:bg-gray-100"
              />
              <p v-if="uploadingReceipt" class="mt-1 text-xs text-blue-600">Mengunggah bukti pembayaran...</p>
              <p v-else-if="receiptPath" class="mt-1 text-xs text-green-700">Bukti siap dilampirkan: {{ receiptPath }}</p>
            </div>

            <div>
              <label for="reason" class="block text-sm font-medium text-gray-700 mb-1">
                Alasan / Catatan <span class="text-red-500">*</span>
              </label>
              <textarea
                id="reason"
                v-model="reason"
                rows="2"
                class="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                placeholder="Tambahkan catatan pembayaran / cicilan"
                required
              />
            </div>

            <div v-if="errorMessage" class="p-3 bg-red-50 border border-red-200 rounded-md">
              <p class="text-sm text-red-600">{{ errorMessage }}</p>
            </div>

            <div class="flex justify-end space-x-3">
              <button
                type="button"
                @click="$emit('close')"
                class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Batal
              </button>
              <button
                type="submit"
                :disabled="loading || uploadingReceipt || !paymentAmount || paymentAmount > outstandingAmount"
                class="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {{ loading ? 'Memproses...' : 'Simpan Pembayaran' }}
              </button>
            </div>
          </form>

          <div v-if="paymentHistory.length > 0" class="border-t pt-4">
            <h4 class="text-sm font-medium text-gray-900 mb-2">Riwayat Pembayaran Tercatat</h4>
            <div class="space-y-2 max-h-40 overflow-y-auto">
              <div v-for="item in paymentHistory" :key="item.id" class="flex items-center justify-between text-xs p-2 rounded bg-gray-50 border">
                <div>
                  <p class="font-medium text-gray-800">{{ formatIDR(item.amount) }} · {{ item.method }} ({{ item.payment_type }})</p>
                  <p class="text-gray-500">{{ item.collector?.name || '-' }} · {{ item.reason || '-' }}</p>
                </div>
                <a
                  v-if="item.receipt_path"
                  :href="`${apiHost}/uploads/${item.receipt_path}`"
                  target="_blank"
                  class="text-blue-600 hover:underline font-medium"
                >
                  Lihat Bukti
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { formatIDR } from '@/helper/currency'
import { invoiceAdminApi } from '@/api/admin/invoice'
import { accountAdminApi } from '@/api/admin/account'
import { uploadFileAdminApi } from '@/api/admin/file-upload'

interface Props {
  invoice: {
    id: string
    amount: number
    status: string
    transaction?: {
      amount: number
    }
  }
}

const props = defineProps<Props>()
const emit = defineEmits(['close', 'success'])

const apiHost = useApiHost()
const paymentAmount = ref<number>()
const reason = ref('')
const method = ref('cash')
const selectedAccountId = ref('')
const accounts = ref<any[]>([])
const paymentHistory = ref<any[]>([])
const receiptPath = ref('')
const uploadingReceipt = ref(false)
const loading = ref(false)
const errorMessage = ref('')

const totalPaid = computed(() => {
  if (paymentHistory.value.length > 0) {
    return paymentHistory.value.reduce((acc, item) => acc + Number(item.amount || 0), 0)
  }
  return props.invoice.transaction?.amount || 0
})

const outstandingAmount = computed(() => {
  return Math.max(0, props.invoice.amount - totalPaid.value)
})

onMounted(async () => {
  try {
    const [accRes, payRes] = await Promise.allSettled([
      accountAdminApi().getAllAccount(),
      invoiceAdminApi().getInvoicePayments(props.invoice.id),
    ])
    if (accRes.status === 'fulfilled') {
      accounts.value = accRes.value?.data || []
    }
    if (payRes.status === 'fulfilled') {
      paymentHistory.value = payRes.value?.data || []
    }
  } catch {
    // non-fatal on modal init
  }
})

const handleReceiptChange = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  uploadingReceipt.value = true
  errorMessage.value = ''
  try {
    const cleanName = `receipt-${props.invoice.id.slice(0, 8)}-${Date.now()}`
    const res = await uploadFileAdminApi().createUploadFile({
      name: cleanName,
      path: 'cs-images/payment-receipts',
      file,
    })
    const uploadedFilename = res?.data?.filename
    if (!uploadedFilename) {
      throw new Error('Respon upload bukti pembayaran tidak valid')
    }
    receiptPath.value = `cs-images/payment-receipts/${uploadedFilename}`
  } catch (error: any) {
    errorMessage.value = error.message || 'Gagal mengunggah bukti pembayaran'
  } finally {
    uploadingReceipt.value = false
  }
}

const submitPayment = async () => {
  if (!paymentAmount.value || paymentAmount.value <= 0) {
    errorMessage.value = 'Masukkan jumlah pembayaran yang valid'
    return
  }
  if (paymentAmount.value > outstandingAmount.value) {
    errorMessage.value = 'Jumlah pembayaran tidak boleh melebihi sisa tagihan'
    return
  }
  if (!reason.value || reason.value.trim() === '') {
    errorMessage.value = 'Alasan wajib diisi untuk pembayaran manual/cicilan'
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    await invoiceAdminApi().processPartialPayment(
      props.invoice.id,
      paymentAmount.value,
      reason.value.trim(),
      {
        account_id: selectedAccountId.value || undefined,
        method: method.value,
        receipt_path: receiptPath.value || undefined,
      }
    )
    emit('success')
    emit('close')
  } catch (error: any) {
    errorMessage.value = error.message || 'Gagal memproses pembayaran'
  } finally {
    loading.value = false
  }
}
</script>
