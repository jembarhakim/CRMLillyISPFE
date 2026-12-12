<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Bar } from 'vue-chartjs'
import { Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale } from 'chart.js'
import { dashboardAdminApi } from '@/api/admin/dashboard'
import { formatIDR } from '@/helper/currency'
import { useCustomToast } from '@/composables/useCustomToast'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

definePageMeta({
  middleware: ['auth', 'role-guard'],
  ssr: false,
})

useHead({ title: 'Dashboard Eksekutif & KPI Bisnis ISP - CRM System' })

const toast = useCustomToast()
const loading = ref(false)
const months = ref(6)
const areaId = ref('')
const oltId = ref('')

const kpi = ref<any>({
  mrr: 0,
  arpu: 0,
  active_customers: 0,
  churn_rate_pct: 0,
  monthly_trend: [],
  revenue_by_area: [],
  revenue_by_olt: [],
  filter_options: { areas: [], olts: [] },
})

async function loadKpi() {
  loading.value = true
  try {
    const res = await dashboardAdminApi().getExecutiveKpi({
      months: months.value,
      area_id: areaId.value || undefined,
      olt_id: oltId.value || undefined,
    })
    kpi.value = res?.data || kpi.value
  } catch (err: any) {
    toast.error('Gagal memuat KPI Eksekutif', err?.message)
  } finally {
    loading.value = false
  }
}

const growthChartData = computed(() => {
  const rows = kpi.value.monthly_trend || []
  return {
    labels: rows.map((r: any) => r.month),
    datasets: [
      { label: 'Pelanggan Baru', data: rows.map((r: any) => r.new_customers), backgroundColor: '#16a34a' },
      { label: 'Churn (Berhenti)', data: rows.map((r: any) => r.churned_customers), backgroundColor: '#dc2626' },
    ],
  }
})

const revenueChartData = computed(() => {
  const rows = kpi.value.monthly_trend || []
  return {
    labels: rows.map((r: any) => r.month),
    datasets: [
      { label: 'Pendapatan Tagihan Lunas (IDR)', data: rows.map((r: any) => r.revenue), backgroundColor: '#4f46e5' },
    ],
  }
})

const chartOptions = { responsive: true, maintainAspectRatio: false }

onMounted(() => { void loadKpi() })
</script>

<template>
  <div class="space-y-5">
    <AdminPageHeader
      title="Dashboard Eksekutif & KPI Bisnis ISP"
      description="Ringkasan MRR, ARPU, Churn Rate, pertumbuhan pelanggan baru, serta pemetaan pendapatan per Kecamatan/Area dan OLT."
    >
      <template #actions>
        <div class="flex flex-wrap items-center gap-2">
          <select v-model.number="months" class="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs" @change="loadKpi">
            <option :value="3">3 Bulan</option>
            <option :value="6">6 Bulan</option>
            <option :value="12">12 Bulan</option>
          </select>
          <select v-model="areaId" class="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs" @change="loadKpi">
            <option value="">Semua Area/Kecamatan</option>
            <option v-for="a in (kpi.filter_options?.areas || [])" :key="a.id" :value="a.id">{{ a.name }}</option>
          </select>
          <select v-model="oltId" class="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs" @change="loadKpi">
            <option value="">Semua OLT</option>
            <option v-for="o in (kpi.filter_options?.olts || [])" :key="o.id" :value="o.id">{{ o.name }} ({{ o.code }})</option>
          </select>
        </div>
      </template>
    </AdminPageHeader>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
        <p class="text-xs font-medium text-indigo-700">MRR (Monthly Recurring Revenue)</p>
        <p class="text-2xl font-bold text-indigo-950">{{ formatIDR(kpi.mrr || 0) }}</p>
      </div>
      <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <p class="text-xs font-medium text-emerald-700">ARPU (Avg Revenue Per User)</p>
        <p class="text-2xl font-bold text-emerald-950">{{ formatIDR(kpi.arpu || 0) }}</p>
      </div>
      <div class="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <p class="text-xs font-medium text-blue-700">Pelanggan Internet Aktif</p>
        <p class="text-2xl font-bold text-blue-950">{{ kpi.active_customers || 0 }}</p>
      </div>
      <div class="rounded-xl border border-rose-200 bg-rose-50 p-4">
        <p class="text-xs font-medium text-rose-700">Churn Rate Bulan Ini</p>
        <p class="text-2xl font-bold text-rose-950">{{ kpi.churn_rate_pct || 0 }}%</p>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div class="rounded-xl border border-gray-200 bg-white p-4">
        <h3 class="font-bold text-sm text-gray-900 mb-3">Tren Pelanggan Baru vs Churn Bulanan</h3>
        <div class="h-64">
          <Bar :data="growthChartData" :options="chartOptions" />
        </div>
      </div>
      <div class="rounded-xl border border-gray-200 bg-white p-4">
        <h3 class="font-bold text-sm text-gray-900 mb-3">Tren Pendapatan Tagihan Lunas Bulanan</h3>
        <div class="h-64">
          <Bar :data="revenueChartData" :options="chartOptions" />
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div class="rounded-xl border border-gray-200 bg-white p-4 overflow-x-auto">
        <h3 class="font-bold text-sm text-gray-900 mb-3">Pendapatan & Pelanggan per Kecamatan/Area</h3>
        <table class="min-w-full divide-y divide-gray-200 text-sm">
          <thead class="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              <th class="px-3 py-2 text-left">Area / Kecamatan</th>
              <th class="px-3 py-2 text-right">Pelanggan</th>
              <th class="px-3 py-2 text-right">MRR</th>
              <th class="px-3 py-2 text-right">Total Lunas</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="a in (kpi.revenue_by_area || [])" :key="a.area_id">
              <td class="px-3 py-2 font-medium text-gray-900">{{ a.area_name }}</td>
              <td class="px-3 py-2 text-right">{{ a.customer_count }}</td>
              <td class="px-3 py-2 text-right">{{ formatIDR(a.mrr || 0) }}</td>
              <td class="px-3 py-2 text-right font-semibold">{{ formatIDR(a.revenue_total || 0) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="rounded-xl border border-gray-200 bg-white p-4 overflow-x-auto">
        <h3 class="font-bold text-sm text-gray-900 mb-3">Pelanggan & MRR per Perangkat OLT</h3>
        <table class="min-w-full divide-y divide-gray-200 text-sm">
          <thead class="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              <th class="px-3 py-2 text-left">Node OLT</th>
              <th class="px-3 py-2 text-right">Pelanggan</th>
              <th class="px-3 py-2 text-right">MRR Terpetakan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="o in (kpi.revenue_by_olt || [])" :key="o.olt_id">
              <td class="px-3 py-2 font-medium text-gray-900">{{ o.olt_name }}</td>
              <td class="px-3 py-2 text-right">{{ o.customer_count }}</td>
              <td class="px-3 py-2 text-right font-semibold">{{ formatIDR(o.mrr || 0) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
