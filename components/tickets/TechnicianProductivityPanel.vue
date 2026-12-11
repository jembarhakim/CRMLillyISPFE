<template>
  <div class="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
      <div>
        <h2 class="text-lg font-bold text-gray-900">Rekap Produktivitas Teknisi Terpadu (PSB + Gangguan + SLA)</h2>
        <p class="text-xs text-gray-500">Gabungan laporan instalasi PSB dan tiket lapangan dengan Export Excel (.xlsx) & PDF.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          @click="exportXlsx"
          :disabled="exportingXlsx"
          class="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
        >
          {{ exportingXlsx ? 'Mengunduh...' : 'Export Excel (.xlsx)' }}
        </button>
        <button
          type="button"
          @click="exportPDF"
          class="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          Export PDF
        </button>
        <button
          v-if="canManageSLA"
          type="button"
          @click="showSLAConfig = !showSLAConfig"
          class="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
        >
          {{ showSLAConfig ? 'Tutup Konfig SLA' : 'Konfig SLA WO' }}
        </button>
      </div>
    </div>

    <!-- Filters -->
    <div class="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
      <div>
        <label class="block text-xs font-medium text-gray-700 mb-1">Tanggal Mulai</label>
        <input v-model="filters.start_date" type="date" class="w-full px-3 py-1.5 text-xs border border-gray-300 rounded-lg bg-white" />
      </div>
      <div>
        <label class="block text-xs font-medium text-gray-700 mb-1">Tanggal Selesai</label>
        <input v-model="filters.end_date" type="date" class="w-full px-3 py-1.5 text-xs border border-gray-300 rounded-lg bg-white" />
      </div>
      <div>
        <label class="block text-xs font-medium text-gray-700 mb-1">Area</label>
        <select v-model="filters.area_id" class="w-full px-3 py-1.5 text-xs border border-gray-300 rounded-lg bg-white">
          <option value="">Semua Area</option>
          <option v-for="a in areas" :key="a.id" :value="a.id">{{ a.code_name || a.name_village || a.id }}</option>
        </select>
      </div>
      <button
        type="button"
        @click="loadReport"
        :disabled="loading"
        class="px-4 py-2 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
        {{ loading ? 'Memuat...' : 'Terapkan Filter' }}
      </button>
    </div>

    <!-- Table -->
    <div class="overflow-x-auto border border-gray-200 rounded-lg">
      <table class="min-w-full divide-y divide-gray-200 text-xs">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-3 py-2 text-left font-semibold text-gray-700">Teknisi</th>
            <th class="px-3 py-2 text-right font-semibold text-gray-700">Total WO</th>
            <th class="px-3 py-2 text-right font-semibold text-gray-700">PSB</th>
            <th class="px-3 py-2 text-right font-semibold text-gray-700">Gangguan</th>
            <th class="px-3 py-2 text-right font-semibold text-gray-700">Dismantle</th>
            <th class="px-3 py-2 text-right font-semibold text-gray-700">Selesai</th>
            <th class="px-3 py-2 text-right font-semibold text-gray-700">Avg Durasi (Jam)</th>
            <th class="px-3 py-2 text-right font-semibold text-gray-700">Rasio SLA</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200 bg-white">
          <tr v-if="rows.length === 0">
            <td colspan="8" class="px-3 py-6 text-center text-gray-500">Belum ada data produktivitas teknisi pada periode ini.</td>
          </tr>
          <tr v-for="r in rows" :key="r.technician_id">
            <td class="px-3 py-2 font-medium text-gray-900">{{ r.technician_name }}</td>
            <td class="px-3 py-2 text-right font-semibold">{{ r.total_wo }}</td>
            <td class="px-3 py-2 text-right">{{ r.psb_count }}</td>
            <td class="px-3 py-2 text-right">{{ r.trouble_count }}</td>
            <td class="px-3 py-2 text-right">{{ r.dismantle_count }}</td>
            <td class="px-3 py-2 text-right text-green-700 font-semibold">{{ r.completed_count }}</td>
            <td class="px-3 py-2 text-right">{{ r.avg_duration_hours }}</td>
            <td class="px-3 py-2 text-right">
              <span
                class="px-2 py-0.5 rounded-full text-[11px] font-semibold"
                :class="r.sla_compliance_pct >= 80 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'"
              >
                {{ r.sla_compliance_pct }}%
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Collapsible SLA Config Panel (WO-11) -->
    <div v-if="showSLAConfig && canManageSLA" class="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-semibold text-gray-900">Konfigurasi Target SLA Work Order (WO-11)</h3>
        <button
          type="button"
          @click="runSLACheckNow"
          class="px-3 py-1 text-xs font-medium bg-amber-600 text-white rounded hover:bg-amber-700"
        >
          Cek & Eskalasi WO Terlambat Sekarang
        </button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
        <div
          v-for="cfg in slaConfigs"
          :key="cfg.id"
          class="p-2.5 rounded bg-white border border-gray-200 flex items-center justify-between gap-2 text-xs"
        >
          <div>
            <p class="font-semibold text-gray-900 uppercase">{{ cfg.classification_id }} ({{ cfg.priority }})</p>
            <p class="text-gray-500">Target: {{ cfg.target_hours }} jam</p>
          </div>
          <div class="flex items-center gap-1">
            <input
              v-model.number="cfg.target_hours"
              type="number"
              min="1"
              class="w-16 px-2 py-1 border rounded text-xs"
            />
            <button
              type="button"
              @click="saveSLA(cfg)"
              class="px-2 py-1 bg-blue-600 text-white rounded text-[11px] hover:bg-blue-700"
            >
              Simpan
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { jsPDF } from 'jspdf'
import { ticketsApi } from '@/api/tickets'
import { areaAdminApi } from '@/api/admin/area'
import { useCustomToast } from '@/composables/useCustomToast'
import { useRolePermissions } from '@/composables/useRolePermissions'

const toast = useCustomToast()
const { isAdmin, isNOC, isManagement } = useRolePermissions()
const canManageSLA = computed(() => isAdmin.value || isNOC.value || isManagement.value)

const loading = ref(false)
const exportingXlsx = ref(false)
const showSLAConfig = ref(false)
const rows = ref<any[]>([])
const areas = ref<any[]>([])
const slaConfigs = ref<any[]>([])

const filters = reactive({
  start_date: '',
  end_date: '',
  area_id: '',
})

async function loadReport() {
  loading.value = true
  try {
    const res: any = await ticketsApi().productivityReport({
      start_date: filters.start_date || undefined,
      end_date: filters.end_date || undefined,
      area_id: filters.area_id || undefined,
    })
    rows.value = Array.isArray(res?.data?.items) ? res.data.items : []
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Gagal memuat rekap produktivitas teknisi')
  } finally {
    loading.value = false
  }
}

async function loadAreasAndSLA() {
  try {
    const aRes: any = await areaAdminApi().getAllAreas()
    areas.value = Array.isArray(aRes?.data) ? aRes.data : []
  } catch (_) {}
  if (canManageSLA.value) {
    try {
      const sRes: any = await ticketsApi().getSLAConfigs()
      slaConfigs.value = Array.isArray(sRes?.data) ? sRes.data : []
    } catch (_) {}
  }
}

async function exportXlsx() {
  exportingXlsx.value = true
  try {
    const blob = await ticketsApi().downloadProductivityXlsx({
      start_date: filters.start_date || undefined,
      end_date: filters.end_date || undefined,
      area_id: filters.area_id || undefined,
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rekap_produktivitas_teknisi_${new Date().toISOString().slice(0, 10)}.xlsx`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Berhasil', 'File Excel produktivitas teknisi diunduh')
  } catch (err: any) {
    toast.error('Gagal', err?.message || 'Gagal mengunduh Excel')
  } finally {
    exportingXlsx.value = false
  }
}

function exportPDF() {
  const doc = new jsPDF()
  doc.setFontSize(14)
  doc.text('REKAP PRODUKTIVITAS TEKNISI', 14, 18)
  doc.setFontSize(10)
  doc.text(`Periode: ${filters.start_date || 'Awal'} s/d ${filters.end_date || 'Sekarang'}`, 14, 25)
  let y = 35
  doc.text('Teknisi | Total | PSB | Gangguan | Selesai | Avg Jam | SLA %', 14, y)
  y += 6
  for (const r of rows.value) {
    doc.text(
      `${r.technician_name} | ${r.total_wo} | ${r.psb_count} | ${r.trouble_count} | ${r.completed_count} | ${r.avg_duration_hours} | ${r.sla_compliance_pct}%`,
      14,
      y
    )
    y += 6
    if (y > 280) {
      doc.addPage()
      y = 20
    }
  }
  doc.save(`rekap_produktivitas_teknisi_${new Date().toISOString().slice(0, 10)}.pdf`)
}

async function saveSLA(cfg: any) {
  try {
    await ticketsApi().upsertSLAConfig({
      id: cfg.id,
      classification_id: cfg.classification_id,
      priority: cfg.priority,
      target_hours: Number(cfg.target_hours) || 24,
      escalate_before_minutes: Number(cfg.escalate_before_minutes) || 60,
      is_active: cfg.is_active !== false,
    })
    toast.success('Tersimpan', `Target SLA ${cfg.classification_id} (${cfg.priority}) diperbarui`)
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Gagal menyimpan konfigurasi SLA')
  }
}

async function runSLACheckNow() {
  try {
    const res: any = await ticketsApi().triggerSLACheck()
    toast.success('SLA Dicek', `${res?.data?.escalated_count ?? 0} WO terlambat dieskalasi`)
  } catch (err: any) {
    toast.error('Gagal', err?.data?.message || err?.message || 'Gagal menjalankan pengecekan SLA')
  }
}

onMounted(() => {
  void loadReport()
  void loadAreasAndSLA()
})
</script>

