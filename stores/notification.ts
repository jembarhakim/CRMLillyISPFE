import { defineStore } from 'pinia'

export interface NotificationData {
  id: string
  title: string
  message?: string
  type: 'success' | 'error' | 'info' | 'warning'
  duration?: number
}

const buildNotificationKey = (n: { type: string; title: string; message?: string }) =>
  `${n.type}|${n.title}|${n.message || ''}`

export const useNotificationStore = defineStore('notification', {
  state: () => ({
    notifications: [] as NotificationData[],
    currentNotification: null as NotificationData | null,
    isVisible: false,
    lastShownKey: '' as string,
    lastShownAt: 0 as number,
    nextTimeoutId: null as ReturnType<typeof setTimeout> | null
  }),

  getters: {
    hasNotifications: (state) => state.notifications.length > 0,
    currentTitle: (state) => state.currentNotification?.title || '',
    currentMessage: (state) => state.currentNotification?.message || '',
    currentType: (state) => state.currentNotification?.type || 'info',
    currentDuration: (state) => state.currentNotification?.duration || 2000
  },

  actions: {
    // Add notification to queue
    addNotification(notification: Omit<NotificationData, 'id'>) {
      const key = buildNotificationKey(notification)

      // Skip if identical notification is currently visible or already queued
      if (
        this.isVisible &&
        this.currentNotification &&
        buildNotificationKey(this.currentNotification) === key
      ) {
        return
      }
      if (this.notifications.some((item) => buildNotificationKey(item) === key)) {
        return
      }
      // Cooldown check to prevent immediate re-spam right after auto-close
      if (key === this.lastShownKey && Date.now() - this.lastShownAt < 2500) {
        return
      }

      // Cap queue size to prevent unbounded backlog during outages
      if (this.notifications.length >= 3) {
        return
      }

      const id = Date.now().toString() + Math.random().toString(36).substr(2, 9)
      const newNotification: NotificationData = {
        id,
        duration: 2000,
        ...notification
      }

      this.notifications.push(newNotification)

      // If no notification is currently showing, show this one
      if (!this.isVisible) {
        this.showNext()
      }
    },

    // Show next notification in queue
    showNext() {
      if (this.notifications.length === 0) {
        this.isVisible = false
        this.currentNotification = null
        return
      }

      const next = this.notifications.shift()!
      this.currentNotification = next
      this.lastShownKey = buildNotificationKey(next)
      this.lastShownAt = Date.now()
      this.isVisible = true
    },

    // Close current notification
    closeCurrent() {
      this.isVisible = false
      this.currentNotification = null

      if (this.nextTimeoutId) {
        clearTimeout(this.nextTimeoutId)
        this.nextTimeoutId = null
      }

      // Show next notification after a short delay
      this.nextTimeoutId = setTimeout(() => {
        this.nextTimeoutId = null
        this.showNext()
      }, 300)
    },

    // Clear all notifications
    clearAll() {
      if (this.nextTimeoutId) {
        clearTimeout(this.nextTimeoutId)
        this.nextTimeoutId = null
      }
      this.notifications = []
      this.isVisible = false
      this.currentNotification = null
    },

    // Convenience methods for different notification types
    success(title: string, message?: string, duration?: number) {
      this.addNotification({
        title,
        message,
        type: 'success',
        duration
      })
    },

    error(title: string, message?: string, duration?: number) {
      this.addNotification({
        title,
        message,
        type: 'error',
        duration: duration || 5000 // Error notifications stay longer by default
      })
    },

    info(title: string, message?: string, duration?: number) {
      this.addNotification({
        title,
        message,
        type: 'info',
        duration
      })
    },

    warning(title: string, message?: string, duration?: number) {
      this.addNotification({
        title,
        message,
        type: 'warning',
        duration
      })
    }
  }
})
