<template>
  <div class="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h4 class="text-sm font-semibold text-gray-900">Tanda Tangan Pelanggan & Berita Acara (WO-07)</h4>
        <p class="text-xs text-gray-500">Pelanggan menandatangani langsung di layar lalu simpan atau cetak PDF Berita Acara.</p>
      </div>
      <span
        v-if="savedPath"
        class="px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
      >
        Tersimpan{{ ticket?.customer_signed_by ? ` (${ticket.customer_signed_by})` : '' }}
      </span>
    </div>

    <div v-if="savedImageUrl" class="flex items-center gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
      <img :src="savedImageUrl" alt="Tanda tangan pelanggan" class="h-16 bg-white border rounded p-1" />
      <div class="text-xs text-gray-600">
        <p class="font-medium text-gray-900">Ditandatangani oleh: {{ ticket?.customer_signed_by || '-' }}</p>
        <p v-if="ticket?.customer_signed_at">{{ new Date(ticket.customer_signed_at).toLocaleString('id-ID') }}</p>
      </div>
    </div>

    <div v-if="!readOnly" class="space-y-3">
      <div>
        <label class="block text-xs font-medium text-gray-700 mb-1">Nama Penanda Tangan (Pelanggan / Perwakilan) *</label>
        <input
          v-model.trim="signedBy"
          type="text"
          placeholder="Nama pelanggan..."
          class="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white text-gray-900"
        />
      </div>

      <div class="border-2 border-dashed border-gray-300 rounded-lg bg-white overflow-hidden">
        <canvas
          ref="canvasRef"
          width="520"
          height="170"
          class="w-full h-40 touch-none cursor-crosshair bg-white"
          @mousedown="startDraw"
          @mousemove="moveDraw"
          @mouseup="endDraw"
          @mouseleave="endDraw"
          @touchstart.prevent="startTouch"
          @touchmove.prevent="moveTouch"
          @touchend.prevent="endDraw"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          @click="clearCanvas"
          class="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50"
        >
          Hapus Coretan
        </button>
        <button
          type="button"
          @click="submitSignature"
          :disabled="saving || !hasDrawn || !signedBy"
          class="px-3.5 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {{ saving ? 'Menyimpan...' : 'Simpan Tanda Tangan' }}
        </button>
        <button
          type="button"
          @click="exportBeritaAcaraPDF"
          :disabled="exportingPdf"
          class="px-3.5 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
        >
          {{ exportingPdf ? 'Menyiapkan PDF...' : 'Cetak PDF Berita Acara' }}
        </button>
      </div>
    </div>

    <div v-else class="flex justify-end">
      <button
        type="button"
        @click="exportBeritaAcaraPDF"
        :disabled="exportingPdf"
        class="px-3.5 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
      >
        {{ exportingPdf ? 'Menyiapkan PDF...' : 'Cetak PDF Berita Acara' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { jsPDF } from 'jspdf'
import { ticketsApi } from '@/api/tickets'
import { useApiHost } from '@/composables/useApiHost'
import { useCustomToast } from '@/composables/useCustomToast'

const props = defineProps<{
  ticketId: number
  ticket?: Record<string, any> | null
  readOnly?: boolean
}>()

const emit = defineEmits<{
  saved: [payload: any]
}>()

const apiHost = useApiHost()
const toast = useCustomToast()
const canvasRef = ref<HTMLCanvasElement | null>(null)
const drawing = ref(false)
const hasDrawn = ref(false)
const saving = ref(false)
const exportingPdf = ref(false)
const signedBy = ref(props.ticket?.customer_name || props.ticket?.customer_signed_by || '')
const localSavedPath = ref('')

const savedPath = computed(() => localSavedPath.value || props.ticket?.customer_signature_path || '')
const savedImageUrl = computed(() => {
  if (!savedPath.value) return ''
  return savedPath.value.startsWith('http') ? savedPath.value : `${apiHost}${savedPath.value}`
})

function initCanvasBg() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 2.2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
}

function getPos(clientX: number, clientY: number) {
  const canvas = canvasRef.value!
  const rect = canvas.getBoundingClientRect()
  const scaleX = canvas.width / rect.width
  const scaleY = canvas.height / rect.height
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  }
}

function startDraw(e: MouseEvent) {
  const canvas = canvasRef.value
  const ctx = canvas?.getContext('2d')
  if (!ctx) return
  const pos = getPos(e.clientX, e.clientY)
  drawing.value = true
  hasDrawn.value = true
  ctx.beginPath()
  ctx.moveTo(pos.x, pos.y)
}

function moveDraw(e: MouseEvent) {
  if (!drawing.value) return
  const ctx = canvasRef.value?.getContext('2d')
  if (!ctx) return
  const pos = getPos(e.clientX, e.clientY)
  ctx.lineTo(pos.x, pos.y)
  ctx.stroke()
}

function startTouch(e: TouchEvent) {
  const touch = e.touches[0]
  if (!touch) return
  const ctx = canvasRef.value?.getContext('2d')
  if (!ctx) return
  const pos = getPos(touch.clientX, touch.clientY)
  drawing.value = true
  hasDrawn.value = true
  ctx.beginPath()
  ctx.moveTo(pos.x, pos.y)
}

function moveTouch(e: TouchEvent) {
  if (!drawing.value) return
  const touch = e.touches[0]
  if (!touch) return
  const ctx = canvasRef.value?.getContext('2d')
  if (!ctx) return
  const pos = getPos(touch.clientX, touch.clientY)
  ctx.lineTo(pos.x, pos.y)
  ctx.stroke()
}

function endDraw() {
  drawing.value = false
}

function clearCanvas() {
  hasDrawn.value = false
  initCanvasBg()
}

async function submitSignature() {
  if (!canvasRef.value || !hasDrawn.value || !signedBy.value) return
  saving.value = true
  try {
    const dataUrl = canvasRef.value.toDataURL('image/png')
    const res: any = await ticketsApi().saveSignature(props.ticketId, {
      signature_data_url: dataUrl,
      signed_by: signedBy.value,
    })
    localSavedPath.value = res?.data?.customer_signature_path || ''
    toast.success('Tersimpan', 'Tanda tangan pelanggan berhasil disimpan')
    emit('saved', res?.data)
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Gagal menyimpan tanda tangan')
  } finally {
    saving.value = false
  }
}

async function exportBeritaAcaraPDF() {
  exportingPdf.value = true
  try {
    const res: any = await ticketsApi().getBeritaAcara(props.ticketId)
    const ba = res?.data || {}
    const t = ba.ticket || props.ticket || {}
    const cust = ba.customer || {}
    const materials: any[] = Array.isArray(ba.materials) ? ba.materials : []

    const doc = new jsPDF()
    doc.setFontSize(15)
    doc.text(`BERITA ACARA WORK ORDER #${t.id || props.ticketId}`, 14, 18)
    doc.setFontSize(10)
    let y = 28
    const lines = [
      `Pelanggan      : ${cust.name || t.customer_name || '-'}`,
      `Alamat         : ${cust.address || '-'}`,
      `Judul Pekerjaan: ${t.title || '-'}`,
      `Klasifikasi    : ${(t.classification_id || 'gangguan').toUpperCase()} | Stage: ${t.wo_stage || t.status || '-'}`,
      `Redaman Optik  : ${t.optical_power_dbm != null ? `${t.optical_power_dbm} dBm` : '-'}`,
      `Koordinat GPS  : ${t.report_latitude != null && t.report_longitude != null ? `${t.report_latitude}, ${t.report_longitude}` : '-'}`,
      `Catatan Teknisi: ${t.technician_note || '-'}`,
    ]
    for (const ln of lines) {
      const wrapped = doc.splitTextToSize(ln, 180)
      doc.text(wrapped, 14, y)
      y += wrapped.length * 6
    }

    if (materials.length > 0) {
      y += 4
      doc.setFontSize(11)
      doc.text('Material Habis Pakai:', 14, y)
      y += 6
      doc.setFontSize(10)
      for (const m of materials) {
        doc.text(`- ${m.item?.name || m.item_id}: ${m.qty} ${m.unit}`, 18, y)
        y += 5
      }
    }

    y += 8
    doc.setFontSize(10)
    doc.text(`Ditandatangani oleh: ${t.customer_signed_by || signedBy.value || '-'}`, 14, y)
    y += 4

    const sigUrl = t.customer_signature_path
      ? (t.customer_signature_path.startsWith('http') ? t.customer_signature_path : `${apiHost}${t.customer_signature_path}`)
      : savedImageUrl.value

    if (sigUrl) {
      try {
        const resp = await fetch(sigUrl)
        const blob = await resp.blob()
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onloadend = () => resolve(reader.result as string)
          reader.readAsDataURL(blob)
        })
        doc.addImage(base64, 'PNG', 14, y + 2, 70, 28)
      } catch (_) {
        // Skip image embed if remote asset unavailable
      }
    } else if (canvasRef.value && hasDrawn.value) {
      doc.addImage(canvasRef.value.toDataURL('image/png'), 'PNG', 14, y + 2, 70, 28)
    }

    doc.save(`Berita_Acara_WO_${t.id || props.ticketId}.pdf`)
    toast.success('PDF Siap', 'Berita Acara PDF berhasil diunduh')
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Gagal mencetak PDF Berita Acara')
  } finally {
    exportingPdf.value = false
  }
}

onMounted(() => {
  initCanvasBg()
})
</script>

