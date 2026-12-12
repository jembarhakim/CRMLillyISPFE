import type { CreateInvoiceRequest, UpdateStatusInvoiceRequest } from "@/types/requests/invoice";

const createHttpError = async (response: Response, fallback: string) => {
  const errorData = await response.json().catch(() => ({} as Record<string, any>));
  const err: any = new Error(errorData?.message || fallback);
  err.status = response.status;
  err.statusCode = response.status;
  return err;
};

export const invoiceAdminApi = () => {
  const api = useApiHost();
  return {
    getInvoice: async (invoiceId: string) => {
      const response = await fetch(`${api}/api/admin/invoice/${invoiceId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to load invoice');
      }
      return response.json();
    },

    getAllInvoices: async () => {
      const response = await fetch(`${api}/api/admin/invoice`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to load invoice');
      }
      return response.json();
    },

    createInvoice: async (
      data: CreateInvoiceRequest
    ) => {
      const response = await fetch(`${api}/api/admin/invoice`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to load invoice');
      }
      return response.json();
    },

    editInvoice: async (
      invoiceId: string,
      data: CreateInvoiceRequest
    ) => {
      const response = await fetch(`${api}/api/admin/invoice/${invoiceId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to load invoice');
      }
      return response.json();
    },

    deleteInvoice: async (invoiceId: string) => {
      const response = await fetch(`${api}/api/admin/invoice/${invoiceId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to load invoice');
      }
      return response.json();
    },

    updateStatusInvoice: async (
      invoiceId: string,
      data: UpdateStatusInvoiceRequest
    ) => {
      const response = await fetch(`${api}/api/admin/invoice/${invoiceId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to load invoice');
      }
      return response.json();
    },

    // Router job helpers
    getRouterJobsByInvoice: async (invoiceId: string) => {
      const response = await fetch(`${api}/api/admin/invoice/${invoiceId}/router-jobs`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get router jobs');
      }
      return response.json();
    },

    retryRouterJobsByInvoice: async (invoiceId: string) => {
      const response = await fetch(`${api}/api/admin/invoice/${invoiceId}/router-jobs/retry`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to retry router jobs');
      }
      return response.json();
    },

    processPartialPayment: async (
      invoiceId: string,
      amount: number,
      reason?: string,
      options?: { account_id?: string; method?: string; receipt_path?: string }
    ) => {
      const response = await fetch(`${api}/api/admin/invoice/${invoiceId}/partial-payment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify({
          amount,
          reason,
          account_id: options?.account_id,
          method: options?.method,
          receipt_path: options?.receipt_path,
        }),
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to process manual payment');
      }
      return response.json();
    },

    getInvoicePayments: async (invoiceId: string) => {
      const response = await fetch(`${api}/api/admin/invoice/${invoiceId}/payments`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to load invoice payments');
      }
      return response.json();
    },

    markPdfViewed: async (invoiceId: string) => {
      const response = await fetch(`${api}/api/admin/invoice/${invoiceId}/mark-pdf-viewed`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        let errorMessage = 'Failed to mark PDF as viewed';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (jsonError) {
          // If response is not JSON (e.g., HTML error page), use status text
          errorMessage = `Server error: ${response.status} ${response.statusText}`;
        }
        const err: any = new Error(errorMessage);
        err.status = response.status;
        err.statusCode = response.status;
        throw err;
      }
      return response.json();
    },

    printAllUnpaidInvoices: async () => {
      const response = await fetch(`${api}/api/admin/invoice/print-all-unpaid`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Print failed');
      }
      return response.json();
    },

    getLateFeeConfig: async () => {
      const response = await fetch(`${api}/api/admin/invoice/late-fee/config`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Gagal memuat konfigurasi denda');
      }
      return response.json();
    },

    updateLateFeeConfig: async (body: {
      fee_type: 'fixed' | 'percent';
      fee_value: number;
      grace_days: number;
      max_fee: number;
      per_day: boolean;
      is_active: boolean;
    }) => {
      const response = await fetch(`${api}/api/admin/invoice/late-fee/config`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Gagal menyimpan konfigurasi denda');
      }
      return response.json();
    },

    runLateFee: async (body?: { dry_run?: boolean; as_of?: string; force?: boolean }) => {
      const response = await fetch(`${api}/api/admin/invoice/late-fee/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(body || {}),
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Gagal menjalankan perhitungan denda');
      }
      return response.json();
    },
  };
};
