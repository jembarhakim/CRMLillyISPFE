<template>
  <div class="space-y-6">
    <AdminPageHeader
      title="Peta Pelanggan"
      description="Peta sebaran lokasi instalasi pelanggan."
      icon="map"
      eyebrow="Manajemen Pelanggan"
    />

    <div class="rounded-2xl border border-gray-200 bg-white p-3 sm:p-5">
      <CustomerMap @view-detail="openCustomerDetail" />
    </div>

    <CustomerDetailModal
      v-if="selectedCustomerId"
      :customer-id="selectedCustomerId"
      @close="selectedCustomerId = null"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import CustomerMap from '@/components/dashboard/customer/CustomerMap.vue'
import CustomerDetailModal from '@/pages/dashboard/customer/CustomerDetailModal.vue'

useHead({
  title: 'Peta Pelanggan - CRM System',
})

const selectedCustomerId = ref<string | null>(null)

function openCustomerDetail(customerId: string) {
  selectedCustomerId.value = customerId
}
</script>
