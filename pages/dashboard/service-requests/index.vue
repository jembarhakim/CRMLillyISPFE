<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { serviceRequestsAdminApi, type AdminServiceRequestItem } from '@/api/admin/service-requests'
import { useRolePermissions } from '@/composables/useRolePermissions'
import { useCustomToast } from '@/composables/useCustomToast'

definePageMeta({
  middleware: ['auth', 'role-guard'],
  ssr: false,
})

useHead({ title: 'Antrean Pengajuan Ubah Layanan - CRM System' })

const { isAdmin, isCustomerService } = useRolePermissions()
const canApprove = computed(() => isAdmin.value || isCustomerService.value)

const api = serviceRequestsAdminApi()
const toast = useCustomToast()

const statusFilter = ref<'pending' | 'approved' | 'rejected' | 'all'>('pending')
const items = ref<AdminServiceRequestItem[]>([])
const loading = ref(false)

const reviewModalOpen = ref(false)
const selectedItem = ref<AdminServiceRequestItem | null>(null)
const reviewAction = ref<'approve' | 'reject'>('approve')
const reviewNote = ref('')
const submitting = ref(false)

const loadRequests = async () => {
  loading.value = true
  try {
    const res = await api.list(statusFilter.value)
    items.value = res?.data || []
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal memuat pengajuan layanan', color: 'red' })
  } finally {
    loading.value = false
  }
}

const openReviewModal = (item: AdminServiceRequestItem, action: 'approve' | 'reject') => {
  selectedItem.value = item
  reviewAction.value = action
  reviewNote.value = ''
  reviewModalOpen.value = true
}

const submitReview = async () => {
  if (!selectedItem.value) return
  submitting.value = true
  try {
    await api.review(selectedItem.value.id, {
      action: reviewAction.value,
      review_note: reviewNote.value.trim(),
    })
    toast.add({
      title: 'Berhasil',
      description: `Pengajuan berhasil ${reviewAction.value === 'approve' ? 'disetujui' : 'ditolak'}`,
      color: 'green',
    })
    reviewModalOpen.value = false
    await loadRequests()
  } catch (err: any) {
    toast.add({ title: 'Gagal', description: err.message || 'Gagal memproses pengajuan', color: 'red' })
  } finally {
    submitting.value = false
  }
}

const badgeClass = (status: string) => {
  switch (status) {
    case 'approved':
      return 'bg-green-100 text-green-800'
    case 'rejected':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-amber-100 text-amber-800'
  }
}

onMounted(loadRequests)
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <AdminPageHeader
      class="w-full"
      title="Antrean Pengajuan Ubah Layanan"
      description="Persetujuan permohonan upgrade paket, downgrade, dan relokasi alamat dari portal pelanggan."
      icon="arrows-right-left"
      eyebrow="Customer Portal"
    />

    <div class="w-full py-6 px-4 sm:px-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2">
          <button
            v-for="tab in [
              { id: 'pending', label: 'Menunggu' },
              { id: 'approved', label: 'Disetujui' },
              { id: 'rejected', label: 'Ditolak' },
              { id: 'all', label: 'Semua' },
            ]"
            :key="tab.id"
            type="button"
            @click="statusFilter = tab.id as any; loadRequests()"
            class="px-3 py-1.5 text-sm rounded-lg font-medium transition-colors"
            :class="statusFilter === tab.id ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'"
          >
            {{ tab.label }}
          </button>
        </div>

        <button
          type="button"
          @click="loadRequests"
          :disabled="loading"
          class="px-3 py-1.5 text-xs border rounded-md bg-white hover:bg-gray-50"
        >
          {{ loading ? 'Memuat...' : 'Muat Ulang' }}
        </button>
      </div>

      <div class="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table class="min-w-full text-sm text-left">
          <thead class="bg-gray-50 text-gray-600 text-xs">
            <tr>
              <th class="px-4 py-3">Tanggal</th>
              <th class="px-4 py-3">Pelanggan</th>
              <th class="px-4 py-3">Jenis Pengajuan</th>
              <th class="px-4 py-3">Detail Perubahan</th>
              <th class="px-4 py-3">Catatan Pelanggan</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            <tr v-for="item in items" :key="item.id">
              <td class="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{{ item.created_at }}</td>
              <td class="px-4 py-3">
                <p class="font-medium text-gray-900">{{ item.customer_name || item.customer_id }}</p>
                <p class="text-xs text-gray-500">{{ item.customer_phone || '-' }}</p>
              </td>
              <td class="px-4 py-3 font-medium">{{ item.type_label || item.request_type }}</td>
              <td class="px-4 py-3 text-xs text-gray-700">
                <div v-if="item.request_type === 'relocation'">
                  <p>Alamat baru: {{ item.new_address || '-' }}</p>
                </div>
                <div v-else>
                  <p>Dari: {{ item.current_product_name || item.current_product_id || '-' }}</p>
                  <p class="font-medium text-blue-700">Ke: {{ item.requested_product_name || item.requested_product_id }}</p>
                </div>
              </td>
              <td class="px-4 py-3 text-xs text-gray-600 max-w-xs">{{ item.note || '-' }}</td>
              <td class="px-4 py-3">
                <span class="px-2 py-1 rounded-full text-xs font-medium" :class="badgeClass(item.status)">
                  {{ item.status_label || item.status }}
                </span>
                <p v-if="item.review_note" class="mt-1 text-xs text-gray-500">{{ item.review_note }}</p>
              </td>
              <td class="px-4 py-3 whitespace-nowrap">
                <div v-if="item.status === 'pending' && canApprove" class="flex gap-2">
                  <button
                    type="button"
                    @click="openReviewModal(item, 'approve')"
                    class="px-2.5 py-1 text-xs font-medium bg-green-600 text-white rounded hover:bg-green-700"
                  >
                    Setujui
                  </button>
                  <button
                    type="button"
                    @click="openReviewModal(item, 'reject')"
                    class="px-2.5 py-1 text-xs font-medium bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Tolak
                  </button>
                </div>
                <span v-else class="text-xs text-gray-400">
                  {{ item.reviewed_at || 'Hanya lihat' }}
                </span>
              </td>
            </tr>
            <tr v-if="!loading && items.length === 0">
              <td colspan="7" class="px-4 py-10 text-center text-gray-500">
                Tidak ada pengajuan ubah layanan pada status ini.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Review -->
    <div v-if="reviewModalOpen && selectedItem" class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div class="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
        <h3 class="text-base font-semibold text-gray-900">
          {{ reviewAction === 'approve' ? 'Setujui Pengajuan Layanan' : 'Tolak Pengajuan Layanan' }}
        </h3>
        <p class="text-sm text-gray-600">
          Pelanggan: <strong>{{ selectedItem.customer_name || selectedItem.customer_id }}</strong> ·
          {{ selectedItem.type_label }}
        </p>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Catatan Persetujuan / Penolakan</label>
          <textarea
            v-model="reviewNote"
            rows="3"
            placeholder="Tambahkan catatan admin untuk pelanggan (opsional)"
            class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md"
          />
        </div>
        <div class="flex justify-end gap-2">
          <button
            type="button"
            @click="reviewModalOpen = false"
            class="px-3 py-1.5 text-sm border rounded-md hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="button"
            :disabled="submitting"
            @click="submitReview"
            class="px-4 py-1.5 text-sm text-white rounded-md disabled:opacity-50"
            :class="reviewAction === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'"
          >
            {{ submitting ? 'Menyimpan...' : reviewAction === 'approve' ? 'Konfirmasi Setujui' : 'Konfirmasi Tolak' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
