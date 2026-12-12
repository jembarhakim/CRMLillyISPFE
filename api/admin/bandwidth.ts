export const bandwidthAdminApi = () => {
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
    getCustomerBandwidth: async (customerId: string, range: '24h' | '7d' | '30d' = '24h') =>
      handle(await fetch(`${api}/api/admin/bandwidth/customers/${customerId}?range=${range}`, { headers: headers() }), 'Gagal memuat grafik bandwidth MRTG'),
    ingestSamples: async (body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/bandwidth/samples`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }), 'Gagal menyimpan sampel bandwidth'),
    pollMikroTik: async () =>
      handle(await fetch(`${api}/api/admin/bandwidth/poll-mikrotik`, { method: 'POST', headers: headers() }), 'Gagal mengecek polling MikroTik'),
    pruneSamples: async (retentionDays = 30) =>
      handle(await fetch(`${api}/api/admin/bandwidth/prune`, { method: 'POST', headers: headers(), body: JSON.stringify({ retention_days: retentionDays }) }), 'Gagal membersihkan sampel lama'),
  };
};
