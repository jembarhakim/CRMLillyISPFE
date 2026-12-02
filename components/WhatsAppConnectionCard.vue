<script setup lang="ts">
import QRCode from 'qrcode'
import { notificationsAdminApi } from '@/api/admin/notifications'
import LucideIcon from '@/components/LucideIcon.vue'

const api = notificationsAdminApi()
const POLL_MS = 4000

const loading = ref(true)
const serviceDown = ref(false)
const errorText = ref('')
const connected = ref(false)
const qrRequired = ref(false)
const driver = ref('')
const message = ref('')
const qrImage = ref('')
const lastQr = ref('')

let timer: ReturnType<typeof setTimeout> | undefined
let busy = false

async function load() {
  if (busy) return
  busy = true
  try {
    const res = await api.getWhatsAppConnection()
    const d = res.data
    serviceDown.value = false
    errorText.value = ''
    driver.value = d.driver || ''
    connected.value = !!d.connected
    qrRequired.value = !!d.qr_required
    message.value = d.message || ''

    if (d.qr && !connected.value) {
      if (d.qr !== lastQr.value) {
        lastQr.value = d.qr
        qrImage.value = await QRCode.toDataURL(d.qr, { width: 280, margin: 1 })
      }
    } else {
      qrImage.value = ''
      lastQr.value = ''
    }
  } catch (error) {
    serviceDown.value = true
    errorText.value = error instanceof Error ? error.message : ''
    connected.value = false
    qrImage.value = ''
    lastQr.value = ''
  } finally {
    loading.value = false
    busy = false
    schedule()
  }
}

function schedule() {
  if (timer) clearTimeout(timer)
  // Berhenti polling saat sudah terhubung; tombol "Muat ulang" tetap bisa dipakai.
  if (connected.value) return
  timer = setTimeout(load, POLL_MS)
}

function refresh() {
  loading.value = true
  void load()
}

onMounted(load)
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <section class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
    <div class="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
      <div class="flex items-start gap-3">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F9EBEB] text-[#A93133]">
          <LucideIcon name="message-circle" :size="18" />
        </div>
        <div>
          <h2 class="font-semibold text-gray-900">Koneksi WhatsApp</h2>
          <p class="mt-1 text-xs text-gray-500">
            Hubungkan nomor pengirim dengan scan QR dari halaman ini.
            <span v-if="driver">Driver: {{ driver }}.</span>
          </p>
        </div>
      </div>
      <button
        class="inline-flex shrink-0 items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="loading"
        @click="refresh"
      >
        <LucideIcon name="refresh-cw" :size="16" :class="loading ? 'animate-spin' : ''" />
        {{ loading ? 'Memuat...' : 'Muat ulang' }}
      </button>
    </div>

    <div class="px-5 py-5">
      <div v-if="serviceDown" class="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
        <LucideIcon name="alert-triangle" :size="18" class="mt-0.5 shrink-0" />
        <span>
          Layanan WhatsApp belum berjalan atau tidak dapat dihubungi.
          <span v-if="errorText" class="block text-xs text-red-700/80">{{ errorText }}</span>
        </span>
      </div>

      <div v-else-if="connected" class="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">
        <LucideIcon name="check-circle" :size="18" class="mt-0.5 shrink-0" />
        <span><strong>Terhubung.</strong> Notifikasi dikirim otomatis dari nomor yang sudah di-scan.</span>
      </div>

      <div v-else-if="driver && driver !== 'local'" class="rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
        Driver ini tidak memakai QR.
      </div>

      <div v-else-if="qrRequired && qrImage" class="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        <img
          :src="qrImage"
          alt="QR WhatsApp"
          width="280"
          height="280"
          class="rounded-xl border border-gray-200 bg-white p-2"
        >
        <div class="text-sm text-gray-700">
          <p class="font-semibold text-gray-900">Cara menghubungkan</p>
          <ol class="mt-2 list-decimal space-y-1 pl-5">
            <li>Buka WhatsApp di ponsel.</li>
            <li>Buka Pengaturan, lalu Perangkat tertaut.</li>
            <li>Ketuk Tautkan perangkat, lalu scan QR ini.</li>
          </ol>
          <p class="mt-3 text-xs text-gray-500">QR berganti otomatis dan halaman ini memperbaruinya sendiri.</p>
        </div>
      </div>

      <div v-else class="rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
        {{ message || 'Menunggu QR dari layanan WhatsApp...' }}
      </div>
    </div>
  </section>
</template>