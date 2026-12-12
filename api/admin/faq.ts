export const faqAdminApi = () => {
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
    list: async (params?: { category?: string; search?: string; active_only?: boolean }) => {
      const qs = new URLSearchParams();
      if (params?.category) qs.append('category', params.category);
      if (params?.search) qs.append('search', params.search);
      if (params?.active_only) qs.append('active_only', 'true');
      const q = qs.toString();
      return handle(await fetch(`${api}/api/admin/faq${q ? `?${q}` : ''}`, { headers: headers() }), 'Gagal memuat daftar FAQ');
    },
    create: async (body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/faq`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }), 'Gagal menambahkan FAQ'),
    update: async (id: string, body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/faq/${id}`, { method: 'PUT', headers: headers(), body: JSON.stringify(body) }), 'Gagal memperbarui FAQ'),
    remove: async (id: string) =>
      handle(await fetch(`${api}/api/admin/faq/${id}`, { method: 'DELETE', headers: headers() }), 'Gagal menghapus FAQ'),
  };
};
