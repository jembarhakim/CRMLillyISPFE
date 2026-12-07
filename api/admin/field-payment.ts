const parseJson = async (response: Response, fallback: string) => {
  const payload = await response.json().catch(() => ({} as Record<string, any>))
  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || `${fallback} (HTTP ${response.status})`)
  }
  return payload
}

export const fieldPaymentAdminApi = () => {
  const api = useApiHost()
  const headers = (json = false): HeadersInit => ({
    Authorization: `Bearer ${useCookie('token').value}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  })

  return {
    getOpenInvoices: async (query = '') => {
      const qs = query ? `?query=${encodeURIComponent(query)}` : ''
      const res = await fetch(`${api}/api/admin/field-payments/invoices${qs}`, {
        method: 'GET',
        headers: headers(),
      })
      return parseJson(res, 'Gagal memuat tagihan terbuka')
    },

    getMyPayments: async () => {
      const res = await fetch(`${api}/api/admin/field-payments/my-payments`, {
        method: 'GET',
        headers: headers(),
      })
      return parseJson(res, 'Gagal memuat setoran lapangan saya')
    },

    createFieldPayment: async (payload: { invoice_id: string; amount: number; receipt_path: string }) => {
      const res = await fetch(`${api}/api/admin/field-payments/payments`, {
        method: 'POST',
        headers: headers(true),
        body: JSON.stringify(payload),
      })
      return parseJson(res, 'Gagal mencatat pembayaran tunai lapangan')
    },

    getPendingPayments: async () => {
      const res = await fetch(`${api}/api/admin/field-payments/payments`, {
        method: 'GET',
        headers: headers(),
      })
      return parseJson(res, 'Gagal memuat setoran menunggu closing')
    },

    closeCollectorPayments: async (payload: { collector_id: string; account_id: string; payment_ids: string[] }) => {
      const res = await fetch(`${api}/api/admin/field-payments/closings`, {
        method: 'POST',
        headers: headers(true),
        body: JSON.stringify(payload),
      })
      return parseJson(res, 'Gagal memproses closing setoran lapangan')
    },
  }
}
