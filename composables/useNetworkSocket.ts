import { onUnmounted, ref } from 'vue'

export type NetworkDeviceStatus = 'up' | 'down' | 'partially down' | 'unknown'

export interface NetworkStatusUpdate {
  device_name: string
  ip_address: string
  status: NetworkDeviceStatus
  map_name?: string
}

export function resolveNetworkWebSocketUrl(configuredUrl: string): string {
  if (typeof window === 'undefined') return configuredUrl
  const raw = (configuredUrl || '').trim()
  const isLocalHost = (hostname: string) => hostname === 'localhost' || hostname === '127.0.0.1'
  const pageIsLocal = isLocalHost(window.location.hostname)

  if (!raw || (!pageIsLocal && (raw.includes('127.0.0.1') || raw.includes('localhost')))) {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${wsProtocol}//${window.location.host}/api/webhook/dude-status/ws`
  }
  if (window.location.protocol === 'https:' && raw.startsWith('ws://') && !pageIsLocal) {
    return 'wss://' + raw.slice('ws://'.length)
  }
  return raw
}

function normalizeStatus(status: string): NetworkDeviceStatus | undefined {
  switch (status) {
    case 'up':
    case 'online':
    case 'ok':
      return 'up'
    case 'down':
    case 'offline':
      return 'down'
    case 'partial down':
    case 'partially down':
      return 'partially down'
    case 'unknown':
      return 'unknown'
    default:
      return undefined
  }
}

export function useNetworkSocket(url: string) {
  const socket = ref<WebSocket | null>(null)
  const isConnected = ref(false)
  const error = ref<string | null>(null)
  const latestUpdate = ref<NetworkStatusUpdate | null>(null)

  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let reconnectAttempts = 0
  let shouldReconnect = false

  const scheduleReconnect = () => {
    if (!shouldReconnect || reconnectTimer) return

    const delay = Math.min(1000 * 2 ** reconnectAttempts, 30000)
    reconnectAttempts += 1
    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined
      connect()
    }, delay)
  }

  const connect = () => {
    if (typeof window === 'undefined') return

    shouldReconnect = true
    if (socket.value && (socket.value.readyState === WebSocket.OPEN || socket.value.readyState === WebSocket.CONNECTING)) {
      return
    }

    try {
      const targetUrl = resolveNetworkWebSocketUrl(url)
      const currentSocket = new WebSocket(targetUrl)
      socket.value = currentSocket

      currentSocket.onopen = () => {
        isConnected.value = true
        error.value = null
        reconnectAttempts = 0
      }

      currentSocket.onmessage = (event: MessageEvent<string>) => {
        try {
          const update = JSON.parse(event.data) as Partial<NetworkStatusUpdate>
          const ipAddress = typeof update.ip_address === 'string' ? update.ip_address.trim() : ''
          const rawStatus = typeof update.status === 'string'
            ? update.status.trim().toLowerCase().replace(/[\s_-]+/g, ' ')
            : ''
          const status = normalizeStatus(rawStatus)

          if (!ipAddress || !status) {
            console.error('Invalid network status update received:', update)
            return
          }

          latestUpdate.value = {
            device_name: typeof update.device_name === 'string' ? update.device_name.trim() || ipAddress : ipAddress,
            ip_address: ipAddress,
            status,
            ...(typeof update.map_name === 'string' && update.map_name.trim()
              ? { map_name: update.map_name.trim() }
              : {})
          }
        } catch (parseError) {
          error.value = 'Received an invalid WebSocket message'
          console.error('Unable to parse network status update:', parseError)
        }
      }

      currentSocket.onerror = (event) => {
        error.value = 'Network monitoring connection error'
        console.error('Network monitoring WebSocket error:', event)
        currentSocket.close()
      }

      currentSocket.onclose = () => {
        if (socket.value === currentSocket) {
          socket.value = null
          isConnected.value = false
        }
        scheduleReconnect()
      }
    } catch (connectionError) {
      error.value = 'Unable to start network monitoring connection'
      console.error('Unable to create network monitoring WebSocket:', connectionError)
      scheduleReconnect()
    }
  }

  const disconnect = () => {
    shouldReconnect = false
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = undefined
    }

    socket.value?.close()
    socket.value = null
    isConnected.value = false
  }

  onUnmounted(disconnect)

  return {
    isConnected,
    error,
    latestUpdate,
    connect,
    disconnect
  }
}
