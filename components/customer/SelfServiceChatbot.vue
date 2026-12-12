<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { portalExtraCustomerApi } from '@/api/customer/portalExtra'
import LucideIcon from '@/components/LucideIcon.vue'

const emit = defineEmits<{
  (e: 'prefill-ticket', payload: { title: string; description: string }): void
}>()

const faqs = ref<any[]>([])
const loadingFaq = ref(false)
const search = ref('')
const selectedCat = ref('all')
const expandedId = ref<string | null>(null)

const chatInput = ref('')
const chatLoading = ref(false)
const chatResponse = ref<any | null>(null)
const chatError = ref('')

const categories = computed(() => {
  const set = new Set<string>(['all'])
  for (const f of faqs.value) {
    if (f.category) set.add(f.category)
  }
  return Array.from(set)
})

const filteredFaqs = computed(() => {
  return faqs.value.filter((f) => {
    const matchCat = selectedCat.value === 'all' || f.category === selectedCat.value
    const q = search.value.trim().toLowerCase()
    const matchQ = !q ||
      f.title?.toLowerCase().includes(q) ||
      f.content?.toLowerCase().includes(q) ||
      f.keywords?.toLowerCase().includes(q)
    return matchCat && matchQ
  })
})

async function loadFAQ() {
  loadingFaq.value = true
  try {
    const res = await portalExtraCustomerApi().listFAQ()
    faqs.value = Array.isArray(res?.data) ? res.data : []
  } catch {
    faqs.value = []
  } finally {
    loadingFaq.value = false
  }
}

async function askBot(preset?: string) {
  const msg = (preset || chatInput.value).trim()
  if (!msg) return
  if (preset) chatInput.value = preset
  chatLoading.value = true
  chatError.value = ''
  try {
    const res = await portalExtraCustomerApi().askChatbot(msg)
    chatResponse.value = res?.data || null
  } catch (err: any) {
    chatError.value = err?.message || 'Gagal menghubungi asisten mandiri'
  } finally {
    chatLoading.value = false
  }
}

async function markHelpful(item: any) {
  try {
    const res = await portalExtraCustomerApi().markFAQHelpful(item.id)
    item.helpful_count = res?.data?.helpful_count ?? (item.helpful_count || 0) + 1
  } catch {
    // ignore
  }
}

onMounted(() => {
  void loadFAQ()
})
</script>

<template>
  <div class="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/60 p-4 sm:p-5 shadow-sm mb-5">
    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div>
        <h3 class="text-base font-bold text-gray-900 flex items-center gap-2">
          <LucideIcon name="Bot" :size="18" class="text-indigo-600" />
          Pusat Bantuan FAQ & Asisten Mandiri
        </h3>
        <p class="text-xs text-gray-600">Coba langkah penanganan cepat sebelum membuat tiket gangguan.</p>
      </div>
    </div>

    <!-- Self-service chatbot -->
    <div class="rounded-xl border border-indigo-200 bg-white p-3.5 mb-4">
      <form class="flex flex-col sm:flex-row gap-2" @submit.prevent="askBot()">
        <UInput
          v-model="chatInput"
          placeholder="Tanyakan kendala Anda, misal: lampu LOS merah atau WiFi lemot..."
          class="flex-1"
        />
        <UButton type="submit" color="indigo" :loading="chatLoading">Tanya Asisten</UButton>
      </form>

      <div class="mt-2 flex flex-wrap gap-1.5">
        <button
          v-for="q in ['Lampu LOS merah', 'WiFi lemot', 'Cara bayar tagihan', 'Restart modem']"
          :key="q"
          type="button"
          class="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
          @click="askBot(q)"
        >
          {{ q }}
        </button>
      </div>

      <p v-if="chatError" class="mt-2 text-xs text-red-600">{{ chatError }}</p>

      <div v-if="chatResponse" class="mt-3 space-y-2.5 border-t border-gray-100 pt-3">
        <div
          v-for="(al, idx) in (chatResponse.diagnostic_alerts || [])"
          :key="idx"
          class="rounded-lg border px-3 py-2 text-xs"
          :class="al.severity === 'critical' ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-900'"
        >
          <p class="font-bold">{{ al.title }}</p>
          <p>{{ al.detail }}</p>
        </div>

        <p class="text-sm text-gray-800 whitespace-pre-line">{{ chatResponse.reply }}</p>

        <ol v-if="chatResponse.suggested_steps?.length" class="list-decimal pl-5 space-y-1 text-xs text-gray-700">
          <li v-for="(st, i) in chatResponse.suggested_steps" :key="i">{{ st }}</li>
        </ol>

        <div class="pt-1 flex justify-end">
          <UButton
            size="xs"
            color="rose"
            variant="soft"
            @click="emit('prefill-ticket', chatResponse.prefill_ticket || { title: chatInput, description: chatInput })"
          >
            Masalah Belum Teratasi? Lanjut Buat Tiket
          </UButton>
        </div>
      </div>
    </div>

    <!-- Search & FAQ Accordion -->
    <div class="flex flex-wrap items-center gap-2 mb-2.5">
      <UInput v-model="search" placeholder="Cari artikel FAQ..." size="xs" class="w-full sm:w-56" />
      <div class="flex flex-wrap gap-1">
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium border"
          :class="selectedCat === cat ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-200'"
          @click="selectedCat = cat"
        >
          {{ cat === 'all' ? 'Semua' : cat }}
        </button>
      </div>
    </div>

    <div v-if="loadingFaq" class="text-xs text-gray-500 py-3">Memuat panduan FAQ...</div>
    <div v-else class="space-y-2 max-h-64 overflow-y-auto pr-1">
      <div
        v-for="item in filteredFaqs"
        :key="item.id"
        class="rounded-lg border border-gray-200 bg-white p-3"
      >
        <button
          type="button"
          class="w-full flex items-center justify-between text-left"
          @click="expandedId = expandedId === item.id ? null : item.id"
        >
          <div>
            <span class="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 mr-2">{{ item.category }}</span>
            <span class="font-semibold text-xs sm:text-sm text-gray-900">{{ item.title }}</span>
          </div>
          <LucideIcon :name="expandedId === item.id ? 'ChevronUp' : 'ChevronDown'" :size="16" class="text-gray-400 shrink-0" />
        </button>
        <div v-if="expandedId === item.id" class="mt-2 pt-2 border-t border-gray-100 text-xs text-gray-700 space-y-2">
          <p>{{ item.content }}</p>
          <ol v-if="item.steps?.length" class="list-decimal pl-4 space-y-1 text-gray-700">
            <li v-for="(s, idx) in item.steps" :key="idx">{{ s }}</li>
          </ol>
          <div class="flex items-center justify-between pt-1">
            <button
              type="button"
              class="text-[11px] font-medium text-indigo-600 hover:underline"
              @click="markHelpful(item)"
            >
              👍 Membantu ({{ item.helpful_count || 0 }})
            </button>
            <button
              type="button"
              class="text-[11px] font-medium text-rose-600 hover:underline"
              @click="emit('prefill-ticket', { title: item.title, description: 'Sudah mencoba panduan FAQ tetapi kendala berlanjut.' })"
            >
              Buat Tiket Terkait
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
