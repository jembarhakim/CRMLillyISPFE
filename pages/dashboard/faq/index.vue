<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { faqAdminApi } from '@/api/admin/faq'
import { useCustomToast } from '@/composables/useCustomToast'

definePageMeta({
  middleware: ['auth', 'role-guard'],
  ssr: false,
})

useHead({ title: 'Manajemen FAQ & Penanganan Mandiri - CRM System' })

const toast = useCustomToast()
const api = faqAdminApi()

const loading = ref(false)
const items = ref<any[]>([])
const showModal = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)

const form = ref({
  category: 'Koneksi',
  title: '',
  content: '',
  keywords: '',
  stepsText: '',
  sort_order: 1,
  is_active: true,
})

async function loadFAQ() {
  loading.value = true
  try {
    const res = await api.list()
    items.value = res?.data || []
  } catch (err: any) {
    toast.error('Gagal memuat daftar FAQ', err?.message)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = { category: 'Koneksi', title: '', content: '', keywords: '', stepsText: '', sort_order: items.value.length + 1, is_active: true }
  showModal.value = true
}

function openEdit(item: any) {
  editingId.value = item.id
  form.value = {
    category: item.category || 'Umum',
    title: item.title || '',
    content: item.content || '',
    keywords: item.keywords || '',
    stepsText: Array.isArray(item.steps) ? item.steps.join('\n') : '',
    sort_order: item.sort_order || 0,
    is_active: !!item.is_active,
  }
  showModal.value = true
}

async function saveArticle() {
  saving.value = true
  try {
    const steps = form.value.stepsText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean)
    const payload = {
      category: form.value.category,
      title: form.value.title,
      content: form.value.content,
      keywords: form.value.keywords,
      troubleshooting_steps: steps,
      sort_order: Number(form.value.sort_order || 0),
      is_active: form.value.is_active,
    }
    if (editingId.value) {
      await api.update(editingId.value, payload)
      toast.success('Artikel FAQ diperbarui')
    } else {
      await api.create(payload)
      toast.success('Artikel FAQ ditambahkan')
    }
    showModal.value = false
    await loadFAQ()
  } catch (err: any) {
    toast.error('Gagal menyimpan FAQ', err?.message)
  } finally {
    saving.value = false
  }
}

async function removeArticle(item: any) {
  if (!confirm(`Hapus artikel "${item.title}"?`)) return
  try {
    await api.remove(item.id)
    toast.success('Artikel FAQ dihapus')
    await loadFAQ()
  } catch (err: any) {
    toast.error('Gagal menghapus FAQ', err?.message)
  }
}

onMounted(() => { void loadFAQ() })
</script>

<template>
  <div class="space-y-5">
    <AdminPageHeader
      title="Pusat Bantuan FAQ & Penanganan Mandiri"
      description="Kelola artikel Knowledge Base dan langkah troubleshooting otomatis untuk Chatbot Portal Pelanggan sebelum eskalasi ke tiket."
    >
      <template #actions>
        <UButton color="primary" icon="i-heroicons-plus" @click="openCreate">Tambah Artikel FAQ</UButton>
      </template>
    </AdminPageHeader>

    <div class="rounded-xl border border-gray-200 bg-white overflow-x-auto">
      <table class="min-w-full divide-y divide-gray-200 text-sm">
        <thead class="bg-gray-50 text-xs uppercase text-gray-600">
          <tr>
            <th class="px-4 py-3 text-left">Kategori</th>
            <th class="px-4 py-3 text-left">Judul & Ringkasan</th>
            <th class="px-4 py-3 text-left">Keywords Chatbot</th>
            <th class="px-4 py-3 text-left">Membantu</th>
            <th class="px-4 py-3 text-left">Status</th>
            <th class="px-4 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          <tr v-for="it in items" :key="it.id">
            <td class="px-4 py-3 font-medium text-indigo-700">{{ it.category }}</td>
            <td class="px-4 py-3">
              <p class="font-semibold text-gray-900">{{ it.title }}</p>
              <p class="text-xs text-gray-500 line-clamp-1">{{ it.content }}</p>
            </td>
            <td class="px-4 py-3 text-xs font-mono text-gray-600">{{ it.keywords }}</td>
            <td class="px-4 py-3 font-semibold">{{ it.helpful_count }}</td>
            <td class="px-4 py-3">
              <UBadge :color="it.is_active ? 'emerald' : 'gray'" size="xs">{{ it.is_active ? 'AKTIF' : 'NONAKTIF' }}</UBadge>
            </td>
            <td class="px-4 py-3 text-right space-x-1">
              <UButton size="xs" color="blue" variant="soft" @click="openEdit(it)">Ubah</UButton>
              <UButton size="xs" color="red" variant="ghost" @click="removeArticle(it)">Hapus</UButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <UModal v-model="showModal">
      <UCard>
        <template #header>
          <h3 class="font-bold text-gray-900">{{ editingId ? 'Ubah Artikel FAQ' : 'Tambah Artikel FAQ Baru' }}</h3>
        </template>
        <div class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Kategori</label>
              <UInput v-model="form.category" placeholder="Koneksi / Pembayaran / Perangkat" />
            </div>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Urutan Tampil</label>
              <UInput v-model.number="form.sort_order" type="number" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Judul Panduan</label>
            <UInput v-model="form.title" placeholder="Lampu LOS Merah Berkedip..." />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Penjelasan Singkat</label>
            <UTextarea v-model="form.content" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Kata Kunci Chatbot (pisahkan koma)</label>
            <UInput v-model="form.keywords" placeholder="los,merah,offline,putus,ont" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1">Langkah Penanganan Mandiri (1 baris per langkah)</label>
            <UTextarea v-model="form.stepsText" :rows="4" placeholder="1. Periksa kabel fiber...&#10;2. Restart modem 30 detik..." />
          </div>
          <label class="flex items-center gap-2 text-xs text-gray-700">
            <input v-model="form.is_active" type="checkbox" class="rounded border-gray-300" />
            Aktif di Portal Pelanggan
          </label>
        </div>
        <template #footer>
          <div class="flex justify-end gap-2">
            <UButton color="gray" variant="ghost" @click="showModal = false">Batal</UButton>
            <UButton color="primary" :loading="saving" @click="saveArticle">Simpan</UButton>
          </div>
        </template>
      </UCard>
    </UModal>
  </div>
</template>
