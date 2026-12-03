<script setup lang="ts">
import { authCustomerApi } from '@/api/customer/auth'

useHead({ title: 'Ganti Password - Portal Pelanggan Lilly ISP' })

const authStore = useAuthStore()
const newPassword = ref('')
const confirmPassword = ref('')
const errorMessage = ref('')
const isSubmitting = ref(false)

async function submitPasswordChange() {
  errorMessage.value = ''

  if (newPassword.value.length < 8) {
    errorMessage.value = 'Password baru minimal 8 karakter.'
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = 'Konfirmasi password tidak sama.'
    return
  }

  isSubmitting.value = true
  try {
    const response = await authCustomerApi().changePassword(newPassword.value)
    if (!response?.success) {
      throw new Error(response?.message || 'Gagal mengganti password.')
    }

    authStore.setMustChangePassword(false)
    await navigateTo('/customer')
  } catch (error: unknown) {
    errorMessage.value = error instanceof Error ? error.message : 'Gagal mengganti password.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <PortalShell title="Ganti Password" subtitle="Keamanan akun">
    <div class="portal-container">
      <section class="portal-card">
        <h2 class="portal-heading">Buat password baru</h2>
        <p class="portal-body mt-2">
          Demi keamanan, ganti password awal sebelum menggunakan portal pelanggan.
          Gunakan minimal 8 karakter dan pilih password yang mudah Anda ingat.
        </p>

        <form class="mt-5 space-y-4" @submit.prevent="submitPasswordChange">
          <label class="block">
            <span class="portal-body mb-1 block font-medium">Password baru</span>
            <input
              v-model="newPassword"
              type="password"
              autocomplete="new-password"
              minlength="8"
              required
              class="portal-field"
              placeholder="Minimal 8 karakter"
            />
          </label>

          <label class="block">
            <span class="portal-body mb-1 block font-medium">Konfirmasi password baru</span>
            <input
              v-model="confirmPassword"
              type="password"
              autocomplete="new-password"
              minlength="8"
              required
              class="portal-field"
              placeholder="Ketik ulang password baru"
            />
          </label>

          <p v-if="errorMessage" class="portal-alert" role="alert">
            <LucideIcon name="alert-triangle" :size="14" />
            <span>{{ errorMessage }}</span>
          </p>

          <button type="submit" :disabled="isSubmitting" class="portal-btn-primary w-full">
            {{ isSubmitting ? 'Menyimpan...' : 'Simpan password baru' }}
          </button>
        </form>
      </section>
    </div>
  </PortalShell>
</template>
