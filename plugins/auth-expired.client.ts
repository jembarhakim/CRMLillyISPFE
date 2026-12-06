export default defineNuxtPlugin((nuxtApp) => {
    // Prevent multiple concurrent logout flows and debounce repeated 401s
    let isHandling = false
    let lastHandledAt = 0
    let hasShownNotification = false
    let hasValidToken = false
    let isInitialLoad = true
    let initialLoadTimeout: NodeJS.Timeout | null = null

    // Check if user has a valid token on app start
    const checkInitialToken = () => {
        if (process.client) {
            const token = useCookie('token').value
            // More thorough token validation
            hasValidToken = !!(token && 
                token !== '' && 
                token !== 'null' && 
                token !== 'undefined' && 
                token.length > 10)
        }
    }

    const handleOnce = async () => {
        const now = Date.now()
        
        // Enhanced debouncing logic:
        // 1. Prevent multiple calls within 5 seconds (reduced from 10)
        // 2. Prevent if already handling
        // 3. Prevent if notification already shown
        // 4. During initial load (first 3 seconds), be more aggressive about preventing duplicates
        const isInitialLoadPeriod = isInitialLoad && now - lastHandledAt < 3000
        
        if (isHandling || 
            now - lastHandledAt < 5000 || 
            hasShownNotification || 
            isInitialLoadPeriod) {
            console.log('Auth error handling skipped - debounced or already handled')
            return
        }
        
        isHandling = true
        lastHandledAt = now

        let userType = ''
        let wasLoggedIn = false
        
        try {
            const { useAuthStore } = await import('@/stores/auth')
            const auth = useAuthStore()
            
            // Store user type and login state before logout
            userType = auth.userType || ''
            wasLoggedIn = auth.isLoggedIn
            
            // Only logout if user was actually logged in
            if (auth.isLoggedIn) {
                console.log('Logging out user due to 401 error, userType:', userType)
                auth.logout()
            }
        } catch (error) {
            console.error('Error during logout:', error)
        }
        
        const isAuthPage = process.client && (
            location.pathname.startsWith('/login') ||
            location.pathname.startsWith('/employee') ||
            location.pathname.startsWith('/customer/login')
        )
        const isPublicPage = process.client && (
            isAuthPage ||
            location.pathname === '/' ||
            location.pathname === '/landing' ||
            location.pathname.startsWith('/invoice')
        )

        try {
            if (process.client) {
                const { useNotificationStore } = await import('@/stores/notification')
                const notification = useNotificationStore()
                // Clear any queued request errors before showing session-expired notice
                notification.clearAll()

                if (!isPublicPage && !hasShownNotification && (hasValidToken || wasLoggedIn)) {
                    notification.error('Sesi Berakhir', 'Sesi Anda telah berakhir. Silakan login kembali.', 4000)
                    hasShownNotification = true // Mark as shown to prevent duplicates
                    console.log('Token expired notification shown')
                }
            }
        } catch (error) {
            console.error('Error showing notification:', error)
        }
        
        try {
            // Redirect away from protected routes whenever an active session expires
            if (process.client && !isPublicPage && (hasValidToken || wasLoggedIn)) {
                // Redirect based on user type; customers go back to the portal login
                const redirectPath = location.pathname.startsWith('/customer')
                    ? '/customer/login'
                    : (userType === 'employee' ? '/employee' : '/login')
                console.log('Redirecting to', redirectPath, 'due to 401 error')
                await navigateTo(redirectPath)
            }
        } catch (error) {
            console.error('Error redirecting to login:', error)
        }

        setTimeout(() => { isHandling = false }, 2000)
    }

    // Reset notification flag when user logs in successfully
    const resetNotificationFlag = () => {
        hasShownNotification = false
        hasValidToken = true // User is now logged in with valid token
        isInitialLoad = false // Exit initial load period
    }

    // End initial load period after 3 seconds
    const endInitialLoadPeriod = () => {
        if (initialLoadTimeout) {
            clearTimeout(initialLoadTimeout)
        }
        initialLoadTimeout = setTimeout(() => {
            isInitialLoad = false
            console.log('Initial load period ended')
        }, 3000)
    }

    // Listen for successful login events to reset the notification flag
    if (process.client) {
        // Reset when navigating to dashboard (successful login)
        const originalPushState = history.pushState
        history.pushState = function(...args) {
            const url = args[2]
            if (url && typeof url === 'string' && url.includes('/dashboard')) {
                resetNotificationFlag()
            }
            return originalPushState.apply(history, args)
        }

        // Also reset on successful login via store
        nuxtApp.hook('app:mounted', () => {
            const authStore = useAuthStore()
            if (authStore.isLoggedIn) {
                resetNotificationFlag()
            } else {
                // If user is not logged in, ensure token flag is false
                hasValidToken = false
            }
            // End initial load period
            endInitialLoadPeriod()
        })
    }

    // Wrap $fetch to capture 401
    const wrapped = $fetch.create({
        onResponseError: async (ctx) => {
            const status = ctx.response?.status
            if (status === 401 && process.client) {
                console.log('401 error detected via $fetch interceptor')
                await handleOnce()
            }
        }
    })

    nuxtApp.$fetch = wrapped as any

    // Patch native fetch (used by some libs) - but only if not already patched
    if (process.client && !(window.fetch as any)._authPatched) {
        const originalFetch = window.fetch
        window.fetch = async (...args) => {
            const response = await originalFetch(...args)
            if (response?.status === 401 && process.client) {
                console.log('401 error detected via native fetch interceptor')
                await handleOnce()
            }
            return response
        }
        // Mark as patched to prevent double patching
        ;(window.fetch as any)._authPatched = true
    }

    // Initialize token check on app start
    if (process.client) {
        checkInitialToken()
        // Start the initial load period timer
        endInitialLoadPeriod()
    }
})
