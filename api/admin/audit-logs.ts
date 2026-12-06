import { useApiHost } from '@/composables/useApiHost'
import { useCookie } from '#app'

export interface AuditLogUser {
  id: string
  name: string
  email: string
}

export interface AuditLogItem {
  id: string
  user_id?: string
  actor_name: string
  actor_role?: string
  action: 'create' | 'update' | 'delete' | string
  entity: string
  record_id: string
  old_value?: string | null
  new_value?: string | null
  ip_address?: string
  metadata?: string | null
  created_at: string
  user?: AuditLogUser | null
}

export interface AuditLogListResponse {
  items: AuditLogItem[]
  total: number
  page: number
  limit: number
  total_pages: number
}

export interface AuditLogQuery {
  entity?: string
  user_id?: string
  action?: string
  record_id?: string
  date_from?: string
  date_to?: string
  search?: string
  page?: number
  limit?: number
}

interface APIResponse<T> {
  success: boolean
  message: string
  data: T
}

export const auditLogAdminApi = () => {
  const api = useApiHost()
  const headers = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${useCookie('token').value}`,
  })

  const request = async <T>(path: string): Promise<APIResponse<T>> => {
    const response = await fetch(`${api}/api/admin/audit-logs${path}`, {
      method: 'GET',
      headers: headers(),
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok || payload.success === false) {
      throw new Error(payload.message || `Gagal memuat audit log (HTTP ${response.status})`)
    }
    return payload
  }

  return {
    list: (params: AuditLogQuery = {}) => {
      const qs = new URLSearchParams()
      if (params.entity) qs.set('entity', params.entity)
      if (params.user_id) qs.set('user_id', params.user_id)
      if (params.action) qs.set('action', params.action)
      if (params.record_id) qs.set('record_id', params.record_id)
      if (params.date_from) qs.set('date_from', params.date_from)
      if (params.date_to) qs.set('date_to', params.date_to)
      if (params.search) qs.set('search', params.search)
      if (params.page) qs.set('page', String(params.page))
      if (params.limit) qs.set('limit', String(params.limit))
      const query = qs.toString()
      return request<AuditLogListResponse>(query ? `/?${query}` : '/')
    },
    getById: (id: string) => request<AuditLogItem>(`/${encodeURIComponent(id)}`),
  }
}
