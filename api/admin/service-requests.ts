const parseJson = async (response: Response, fallback: string) => {
  const payload = await response.json().catch(() => ({} as Record<string, any>))
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || `${fallback} (HTTP ${response.status})`)
  }
  return payload
}

export interface AdminServiceRequestItem {
  id: string
  customer_id?: string
  customer_name?: string
  customer_phone?: string
  request_type: string
  type_label: string
  status: string
  status_label: string
  current_product_id: string
  current_product_name: string
  requested_product_id: string
  requested_product_name: string
  new_address?: string
  new_area_id?: string
  note?: string
  attachment_url?: string
  review_note?: string
  reviewed_at?: string
  created_at: string
  updated_at?: string
}

export const serviceRequestsAdminApi = () => {
  const api = useApiHost()
  const headers = (json = false): HeadersInit => ({
    Authorization: `Bearer ${useCookie('token').value}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  })

  return {
    list: async (status: 'pending' | 'approved' | 'rejected' | 'all' = 'pending') => {
      const res = await fetch(`${api}/api/admin/service-requests?status=${encodeURIComponent(status)}`, {
        method: 'GET',
        headers: headers(),
      })
      return parseJson(res, 'Gagal memuat pengajuan ubah layanan')
    },

    review: async (id: string, payload: { action: 'approve' | 'reject'; review_note: string }) => {
      const res = await fetch(`${api}/api/admin/service-requests/${encodeURIComponent(id)}/review`, {
        method: 'POST',
        headers: headers(true),
        body: JSON.stringify(payload),
      })
      return parseJson(res, 'Gagal memproses pengajuan layanan')
    },
  }
}
