export const topologyAdminApi = () => {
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
    getTree: async () => handle(await fetch(`${api}/api/admin/topology/tree`, { headers: headers() }), 'Gagal memuat pohon topologi'),
    listNodes: async (params?: { node_type?: string; area_id?: string; parent_id?: string; search?: string }) => {
      const qs = new URLSearchParams();
      if (params?.node_type) qs.append('node_type', params.node_type);
      if (params?.area_id) qs.append('area_id', params.area_id);
      if (params?.parent_id) qs.append('parent_id', params.parent_id);
      if (params?.search) qs.append('search', params.search);
      const q = qs.toString();
      return handle(await fetch(`${api}/api/admin/topology/nodes${q ? `?${q}` : ''}`, { headers: headers() }), 'Gagal memuat daftar node topologi');
    },
    createNode: async (body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/topology/nodes`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }), 'Gagal membuat node topologi'),
    updateNode: async (id: string, body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/topology/nodes/${id}`, { method: 'PUT', headers: headers(), body: JSON.stringify(body) }), 'Gagal memperbarui node topologi'),
    deleteNode: async (id: string) =>
      handle(await fetch(`${api}/api/admin/topology/nodes/${id}`, { method: 'DELETE', headers: headers() }), 'Gagal menghapus node topologi'),
    getODPCapacity: async (areaId?: string) => {
      const q = areaId ? `?area_id=${encodeURIComponent(areaId)}` : '';
      return handle(await fetch(`${api}/api/admin/topology/odp/capacity${q}`, { headers: headers() }), 'Gagal memuat kapasitas ODP');
    },
    assignServiceToODP: async (odpId: string, serviceId: string) =>
      handle(await fetch(`${api}/api/admin/topology/odp/${odpId}/assign-service`, { method: 'POST', headers: headers(), body: JSON.stringify({ service_id: serviceId }) }), 'Gagal mengunci port ODP'),
    releaseServiceFromODP: async (odpId: string, serviceId: string) =>
      handle(await fetch(`${api}/api/admin/topology/odp/${odpId}/release-service`, { method: 'POST', headers: headers(), body: JSON.stringify({ service_id: serviceId }) }), 'Gagal melepas port ODP'),
    listLinks: async (linkType?: string) => {
      const q = linkType ? `?link_type=${encodeURIComponent(linkType)}` : '';
      return handle(await fetch(`${api}/api/admin/topology/links${q}`, { headers: headers() }), 'Gagal memuat jalur kabel FO');
    },
    createLink: async (body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/topology/links`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }), 'Gagal menyimpan jalur kabel FO'),
    updateLink: async (id: string, body: Record<string, any>) =>
      handle(await fetch(`${api}/api/admin/topology/links/${id}`, { method: 'PUT', headers: headers(), body: JSON.stringify(body) }), 'Gagal memperbarui jalur kabel FO'),
    deleteLink: async (id: string) =>
      handle(await fetch(`${api}/api/admin/topology/links/${id}`, { method: 'DELETE', headers: headers() }), 'Gagal menghapus jalur kabel FO'),
    getMapOverlay: async () =>
      handle(await fetch(`${api}/api/admin/topology/map-overlay`, { headers: headers() }), 'Gagal memuat overlay GIS topologi'),
  };
};
