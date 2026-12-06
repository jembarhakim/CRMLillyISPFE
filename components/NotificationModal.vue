<template>
  <Teleport to="body">
    <div class="fixed top-4 right-4 z-[10000] max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      <Transition
        name="notification-toast"
        enter-active-class="transition-all duration-300 ease-out"
        enter-from-class="opacity-0 translate-x-4 scale-95"
        enter-to-class="opacity-100 translate-x-0 scale-100"
        leave-active-class="transition-all duration-200 ease-in"
        leave-from-class="opacity-100 translate-x-0 scale-100"
        leave-to-class="opacity-0 translate-x-4 scale-95"
      >
        <div
          v-if="isVisible"
          role="status"
          aria-live="polite"
          class="pointer-events-auto relative overflow-hidden bg-slate-900/95 text-white rounded-xl shadow-2xl border border-slate-700/80 backdrop-blur-md p-4"
          @click.stop
        >
          <!-- Close Button -->
          <button
            type="button"
            @click="closeModal"
            aria-label="Close notification"
            class="absolute top-3 right-3 text-gray-400 hover:text-white transition-colors duration-200"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>

          <!-- Icon & Content -->
          <div class="flex items-start space-x-3 pr-6">
            <div class="flex-shrink-0 mt-0.5">
              <div
                v-if="type === 'success'"
                class="w-7 h-7 bg-green-500 rounded-full flex items-center justify-center"
              >
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <div
                v-else-if="type === 'error'"
                class="w-7 h-7 bg-red-500 rounded-full flex items-center justify-center"
              >
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
              </div>
              <div
                v-else-if="type === 'info'"
                class="w-7 h-7 bg-blue-500 rounded-full flex items-center justify-center"
              >
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </div>
              <div
                v-else-if="type === 'warning'"
                class="w-7 h-7 bg-amber-500 rounded-full flex items-center justify-center"
              >
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"></path>
                </svg>
              </div>
              <div
                v-else
                class="w-7 h-7 bg-gray-500 rounded-full flex items-center justify-center"
              >
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </div>
            </div>

            <!-- Message Content -->
            <div class="flex-1 min-w-0">
              <h3 class="text-sm font-semibold text-white leading-snug">
                {{ title }}
              </h3>
              <p v-if="message" class="mt-0.5 text-gray-300 text-xs leading-relaxed break-words">
                {{ message }}
              </p>
            </div>
          </div>

          <!-- Progress Bar -->
          <div v-if="showProgress" class="mt-3 w-full bg-slate-700/80 rounded-full h-1 overflow-hidden">
            <div
              :class="[
                'h-1 rounded-full transition-all duration-100 ease-linear',
                progressBarColor
              ]"
              :style="{ width: `${progress}%` }"
            ></div>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
interface Props {
  isVisible: boolean
  title: string
  message?: string
  type?: 'success' | 'error' | 'info' | 'warning'
  duration?: number
}

const props = withDefaults(defineProps<Props>(), {
  type: 'info',
  duration: 2000,
  message: ''
})

const emit = defineEmits<{
  close: []
}>()

const isVisible = ref(false)
const showProgress = ref(false)
const progress = ref(100)
let progressInterval: ReturnType<typeof setInterval> | null = null

const progressBarColor = computed(() => {
  switch (props.type) {
    case 'success':
      return 'bg-green-500'
    case 'error':
      return 'bg-red-500'
    case 'warning':
      return 'bg-amber-500'
    case 'info':
    default:
      return 'bg-blue-500'
  }
})

// Start progress bar animation
function startProgress() {
  stopProgress()
  if (props.duration <= 0) return

  showProgress.value = true
  progress.value = 100

  const interval = 50 // Update every 50ms
  const decrement = (interval / props.duration) * 100

  progressInterval = setInterval(() => {
    progress.value -= decrement
    if (progress.value <= 0) {
      closeModal()
    }
  }, interval)
}

// Stop progress bar animation
function stopProgress() {
  if (progressInterval) {
    clearInterval(progressInterval)
    progressInterval = null
  }
  showProgress.value = false
  progress.value = 100
}

// Close toast
function closeModal() {
  stopProgress()
  isVisible.value = false
  emit('close')
}

// Watch for visibility changes
watch(
  () => props.isVisible,
  (newValue) => {
    isVisible.value = newValue
    if (newValue) {
      startProgress()
    } else {
      stopProgress()
    }
  },
  { immediate: true }
)

// Restart progress cleanly if content changes while visible
watch([() => props.title, () => props.message, () => props.type], () => {
  if (props.isVisible) {
    startProgress()
  }
})

const handleEscape = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isVisible.value) {
    closeModal()
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleEscape)
})

onUnmounted(() => {
  stopProgress()
  document.removeEventListener('keydown', handleEscape)
})
</script>

<style scoped>
.notification-toast-enter-active,
.notification-toast-leave-active {
  transition: all 0.25s ease;
}

.notification-toast-enter-from,
.notification-toast-leave-to {
  opacity: 0;
  transform: translateX(1rem) scale(0.95);
}
</style>
