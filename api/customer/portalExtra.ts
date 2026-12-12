export const portalExtraCustomerApi = () => {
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
    getActiveOutages: async () =>
      handle(await fetch(`${api}/api/customer/outages/active`, { headers: headers() }), 'Gagal memuat info gangguan area'),
    getBandwidth: async (range: '24h' | '7d' | '30d' = '24h') =>
      handle(await fetch(`${api}/api/customer/monitoring/bandwidth?range=${range}`, { headers: headers() }), 'Gagal memuat grafik pemakaian bandwidth'),
    listFAQ: async (params?: { category?: string; search?: string }) => {
      const qs = new URLSearchParams();
      if (params?.category) qs.append('category', params.category);
      if (params?.search) qs.append('search', params.search);
      const q = qs.toString();
      return handle(await fetch(`${api}/api/customer/faq${q ? `?${q}` : ''}`, { headers: headers() }), 'Gagal memuat FAQ');
    },
    askChatbot: async (message: string) =>
      handle(await fetch(`${api}/api/customer/faq/chatbot`, { method: 'POST', headers: headers(), body: JSON.stringify({ message }) }), 'Gagal memproses pertanyaan'),
    markFAQHelpful: async (id: string) =>
      handle(await fetch(`${api}/api/customer/faq/${id}/helpful`, { method: 'POST', headers: headers() }), 'Gagal mencatat masukan FAQ'),
  };
};
