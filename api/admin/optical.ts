export const opticalAdminApi = () => {
  const api = useApiHost();
  const headers = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${useCookie('token').value}`,
  });
  const handle = async (res: Response, fallback: string) => {
    const payload = await res.json().catch(() => ({}));
    if (!res.ok || payload?.success === false) {
      throw new Error(payload?.message || fallback);
    }
    return payload;
  };
  return {
    getRules: async () => handle(await fetch(`${api}/api/admin/optical/rules`, { headers: headers() }), 'Gagal memuat aturan ambang batas optik'),
    updateRules: async (body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/optical/rules`, { method: 'PUT', headers: headers(), body: JSON.stringify(body) }), 'Gagal menyimpan aturan ambang batas'),
    listLatest: async (params?: { status?: string; node_id?: string }) => {
      const qs = new URLSearchParams();
      if (params?.status) qs.append('status', params.status);
      if (params?.node_id) qs.append('node_id', params.node_id);
      const q = qs.toString();
      return handle(await fetch(`${api}/api/admin/optical/readings/latest${q ? `?${q}` : ''}`, { headers: headers() }), 'Gagal memuat pembacaan optik terbaru');
    },
    ingestReading: async (body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/optical/readings`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }), 'Gagal menyimpan pembacaan optik'),
    pollDevices: async () =>
      handle(await fetch(`${api}/api/admin/optical/poll`, { method: 'POST', headers: headers() }), 'Gagal polling perangkat optik'),
    evaluateAlerts: async () =>
      handle(await fetch(`${api}/api/admin/optical/alerts/evaluate`, { method: 'POST', headers: headers() }), 'Gagal mengevaluasi alert optik'),
    getCustomerTrend: async (customerId: string, days = 30) =>
      handle(await fetch(`${api}/api/admin/optical/customers/${customerId}/readings?days=${days}`, { headers: headers() }), 'Gagal memuat tren redaman pelanggan'),
  };
};
