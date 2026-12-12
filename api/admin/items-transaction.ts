import type { CreateItemsTransactionRequest, ItemsTransactionResponse } from "@/types/requests/items-transaction";

export const itemsTransactionAdminApi = () => {
  const api = useApiHost();
  return {
    getItemsTransactions: async (params?: {
      transaction_type?: string;
      date_from?: string;
      date_to?: string;
      asset_id?: string;
    }) => {
      const queryParams = new URLSearchParams();
      if (params?.transaction_type) queryParams.append('transaction_type', params.transaction_type);
      if (params?.date_from) queryParams.append('date_from', params.date_from);
      if (params?.date_to) queryParams.append('date_to', params.date_to);
      if (params?.asset_id) queryParams.append('asset_id', params.asset_id);

      const response = await fetch(`${api}/api/admin/items-transaction?${queryParams.toString()}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch items transactions');
      }
      return response.json();
    },

    getItemsTransaction: async (id: string, transactionType: string = 'out') => {
      const response = await fetch(`${api}/api/admin/items-transaction/${id}?transaction_type=${transactionType}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch items transaction');
      }
      return response.json();
    },

    createItemsTransaction: async (data: CreateItemsTransactionRequest) => {
      const response = await fetch(`${api}/api/admin/items-transaction`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create items transaction');
      }
      return response.json();
    },

    editItemsTransaction: async (id: string, data: CreateItemsTransactionRequest) => {
      const response = await fetch(`${api}/api/admin/items-transaction/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update items transaction');
      }
      return response.json();
    },

    deleteItemsTransaction: async (id: string, transactionType: string = 'out') => {
      const response = await fetch(`${api}/api/admin/items-transaction/${id}?transaction_type=${transactionType}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete items transaction');
      }
      return response.json();
    },

    createTransfer: async (data: {
      source_holder_id?: string | null;
      destination_holder_id: string;
      date: string;
      notes?: string;
      items: Array<{ id_items: string; quantity: number; unit: string; notes?: string }>;
    }) => {
      const response = await fetch(`${api}/api/admin/items-transaction/transfers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.success === false) {
        throw new Error(payload?.message || 'Gagal mencatat transfer stok');
      }
      return payload;
    },

    getStockBalance: async (params?: {
      item_id?: string;
      holder_id?: string;
      unit?: string;
      include_zero?: boolean;
    }) => {
      const qs = new URLSearchParams();
      if (params?.item_id) qs.append('item_id', params.item_id);
      if (params?.holder_id) qs.append('holder_id', params.holder_id);
      if (params?.unit) qs.append('unit', params.unit);
      if (params?.include_zero) qs.append('include_zero', 'true');
      const query = qs.toString();
      const response = await fetch(`${api}/api/admin/items-transaction/stock/balance${query ? `?${query}` : ''}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.success === false) {
        throw new Error(payload?.message || 'Gagal memuat saldo stok per lokasi');
      }
      return payload;
    },

    getStockMutations: async (params?: {
      item_id?: string;
      holder_id?: string;
      kind?: string;
      date_from?: string;
      date_to?: string;
      limit?: number;
      offset?: number;
    }) => {
      const qs = new URLSearchParams();
      if (params?.item_id) qs.append('item_id', params.item_id);
      if (params?.holder_id) qs.append('holder_id', params.holder_id);
      if (params?.kind) qs.append('kind', params.kind);
      if (params?.date_from) qs.append('date_from', params.date_from);
      if (params?.date_to) qs.append('date_to', params.date_to);
      if (params?.limit) qs.append('limit', String(params.limit));
      if (params?.offset !== undefined) qs.append('offset', String(params.offset));
      const query = qs.toString();
      const response = await fetch(`${api}/api/admin/items-transaction/stock/mutations${query ? `?${query}` : ''}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.success === false) {
        throw new Error(payload?.message || 'Gagal memuat riwayat mutasi stok');
      }
      return payload;
    },

    getReorderList: async (includeHealthy = false) => {
      const q = includeHealthy ? '?include_healthy=true' : '';
      const response = await fetch(`${api}/api/admin/items-transaction/stock/reorder-list${q}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.success === false) {
        throw new Error(payload?.message || 'Gagal memuat daftar pengadaan stok');
      }
      return payload;
    },

    checkLowStockAlerts: async () => {
      const response = await fetch(`${api}/api/admin/items-transaction/stock/check-low-alerts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.success === false) {
        throw new Error(payload?.message || 'Gagal menjalankan pengecekan alert stok minimum');
      }
      return payload;
    },
  };
};

