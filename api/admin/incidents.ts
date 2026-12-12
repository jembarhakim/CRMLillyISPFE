export const incidentsAdminApi = () => {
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
    list: async (status?: string) => {
      const q = status ? `?status=${encodeURIComponent(status)}` : '';
      return handle(await fetch(`${api}/api/admin/incidents${q}`, { headers: headers() }), 'Gagal memuat daftar insiden massal');
    },
    getDetail: async (id: string) =>
      handle(await fetch(`${api}/api/admin/incidents/${id}`, { headers: headers() }), 'Gagal memuat detail insiden'),
    create: async (body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/incidents`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }), 'Gagal membuat insiden massal'),
    update: async (id: string, body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/incidents/${id}`, { method: 'PUT', headers: headers(), body: JSON.stringify(body) }), 'Gagal memperbarui insiden massal'),
    resolve: async (id: string) =>
      handle(await fetch(`${api}/api/admin/incidents/${id}/resolve`, { method: 'POST', headers: headers() }), 'Gagal menyelesaikan insiden'),
    broadcast: async (id: string) =>
      handle(await fetch(`${api}/api/admin/incidents/${id}/broadcast`, { method: 'POST', headers: headers() }), 'Gagal mengirim broadcast WA'),
    detectNow: async (opts?: { threshold?: number; window_minutes?: number }) =>
      handle(await fetch(`${api}/api/admin/incidents/detect`, { method: 'POST', headers: headers(), body: JSON.stringify(opts || {}) }), 'Gagal menjalankan deteksi insiden massal'),
  };
};
