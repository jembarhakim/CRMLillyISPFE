<script setup lang="ts">
import { authApi } from '@/api/auth'
import LoginNotification from '@/components/LoginNotification.vue'

// Set page title and preload logo
useHead({
  title: 'Employee Login - CRM System',
  link: [
    {
      rel: 'preload',
      as: 'image',
      href: '/statics/images/logolilly.png'
    }
  ]
})

// Apply guest middleware to prevent logged-in users from accessing login page
definePageMeta({
  middleware: 'guest',
  layout: false,  // Disable layout to prevent navbar/sidebar from showing
  ssr: false  // Disable SSR to prevent Icon component infinite recursion
})

const state = reactive({
  email: '',
  password: ''
})

const showError = ref(false)
const errorMessage = ref('')

async function onSubmitEmployee() {
  const authStore = useAuthStore()
  
  try {
    const response = await authApi().loginAuth(state.email, state.password)
    
    // Use role name instead of role ID
    authStore.login({ 
      token: response.data.token, 
      role_id: response.data.user.role.name,
      name: response.data.user.name,
      email: response.data.user.email,
      userType: 'employee'
    })
    
    navigateTo('/dashboard')
  } catch (error: any) {
    console.error('Login error:', error)
    
    // Show generic error message for all login errors
    errorMessage.value = 'Wrong email or password'
    showError.value = true
  }
}

function closeError() {
  showError.value = false
  errorMessage.value = ''
}
</script>

<template>
  <div class="portal-auth-shell" style="font-family: 'Poppins', sans-serif;">
    <div class="portal-auth-topbar">
      <div class="portal-auth-topbar-inner">
        <span class="portal-auth-topbar-text">Layanan internet rumah &amp; bisnis</span>
        <a href="/landing" class="portal-auth-back">
          <i class="fas fa-arrow-left" style="font-size:10px"></i> Kembali ke beranda
        </a>
      </div>
    </div>

    <main class="portal-auth-main">
      <div class="portal-auth-box">
        <div class="portal-auth-brand">
          <img
            src="/statics/images/logolilly.png"
            alt="Lilly ISP"
            class="portal-auth-logo"
            fetchpriority="high"
            loading="eager"
          />
          <h1 class="portal-auth-title">Employee Sign In</h1>
          <p class="portal-auth-subtitle">Access your employee dashboard</p>
        </div>

        <div class="portal-auth-card">
          <LoginNotification
            :show="showError"
            :message="errorMessage"
            @close="closeError"
          />

          <form class="portal-form" @submit.prevent="onSubmitEmployee">
            <label class="portal-form-row">
              <span class="portal-field-label">Email</span>
              <input
                v-model="state.email"
                type="email"
                autocomplete="username"
                placeholder="employee@lillyisp.com"
                class="portal-field"
                required
              />
            </label>

            <label class="portal-form-row">
              <span class="portal-field-label">Password</span>
              <input
                v-model="state.password"
                type="password"
                autocomplete="current-password"
                class="portal-field"
                required
              />
            </label>

            <button type="submit" class="portal-btn-primary">Sign In</button>
          </form>
        </div>

        <p class="portal-auth-footnote">Employee Access Only</p>
      </div>
    </main>
  </div>
</template>
