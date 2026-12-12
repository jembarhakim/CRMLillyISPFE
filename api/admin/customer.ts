import type { CreateCustomerInstallationRequest, CreateCustomerRequest, UpdateCustomerRequest } from "@/types/requests/customer";

const createApiError = (status: number, message: string) => {
  const err: any = new Error(message);
  err.status = status;
  err.statusCode = status;
  return err;
};

export const customerAdminApi = () => {
  const api = useApiHost();
  return {
    getCustomer: async (customerId: string) => {
      const response = await fetch(`${api}/api/admin/customer/${customerId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Login failed');
      }
      return response.json();
    },

    getAllCustomers: async () => {
      const response = await fetch(`${api}/api/admin/customer`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Login failed');
      }
      return response.json();
    },

    getAllCustomersWithFilter: async (isInternet?: string, isCollaborator?: string) => {
      const params = new URLSearchParams();
      if (isInternet) params.append('is_internet', isInternet);
      if (isCollaborator) params.append('is_collaborator', isCollaborator);
      
      const response = await fetch(`${api}/api/admin/customer/filter?${params.toString()}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Login failed');
      }
      return response.json();
    },

    createCustomer: async (
      data: CreateCustomerRequest
    ) => {
      const response = await fetch(`${api}/api/admin/customer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Login failed');
      }
      return response.json();
    },

    editCustomer: async (
      customerId: string,
      data: UpdateCustomerRequest
    ) => {
      const response = await fetch(`${api}/api/admin/customer/${customerId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Login failed');
      }
      return response.json();
    },

    deleteCustomer: async (customerId: string) => {
      const response = await fetch(`${api}/api/admin/customer/${customerId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Login failed');
      }
      return response.json();
    },
     createCustomerInstallation: async (
      data: CreateCustomerInstallationRequest
    ) => {
      const response = await fetch(`${api}/api/admin/customer-installation`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Login failed');
      }
      return response.json();
    },

    getCustomerDetail: async (customerId: string) => {
      const response = await fetch(`${api}/api/admin/customer/${customerId}/detail`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch customer detail');
      }
      return response.json();
    },

    getCustomerTickets: async (customerId: string) => {
      const response = await fetch(`${api}/api/tickets?customer_id=${customerId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch customer tickets');
      }
      return response.json();
    },

    getCustomerInvoices: async (customerId: string) => {
      const response = await fetch(`${api}/api/admin/invoice?customer_id=${customerId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch customer invoices');
      }
      return response.json();
    },

    // Installation Report APIs
    getCompleteInstallationReport: async (installationId: string) => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/complete/${installationId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch installation report');
      }
      return response.json();
    },

    getInstallationSummaryPerCustomer: async () => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/summary/customer`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch installation summary');
      }
      return response.json();
    },

    getInstallationAssetReport: async (installationId: string) => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/asset/${installationId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch asset report');
      }
      return response.json();
    },

    getInstallationTechnicianReport: async () => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/technician`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch technician report');
      }
      return response.json();
    },

    createCompleteInstallationReport: async (data: any) => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/complete`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create installation report');
      }
      return response.json();
    },

    updateCompleteInstallationReport: async (installationId: string, data: any) => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/complete/${installationId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update installation report');
      }
      return response.json();
    },

    createReportInstallation: async (formData: FormData) => {
      const response = await fetch(`${api}/api/admin/customer-installation/report-installations`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: formData,
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create installation report');
      }
      return response.json();
    },

    deleteInstallationReport: async (installationId: string) => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/delete/${installationId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete installation report');
      }
      return response.json();
    },

    getInstallationTechnicianTeam: async (installationId: string) => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/technician-team/${installationId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to get technician team');
      }
      return response.json();
    },

    getInstallationReportComplete: async () => {
      const response = await fetch(`${api}/api/admin/customer-installation/report-complete`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch installation reports');
      }
      return response.json();
    },

    getInstallationReportCompleteByView: async (installationId: string) => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/complete-view/${installationId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch installation report');
      }
      return response.json();
    },

    getInstallationReportCompleteWithTechnicianPhotos: async (installationId: string) => {
      const response = await fetch(`${api}/api/admin/customer-installation/report/complete/${installationId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch installation report with technician photos');
      }
      return response.json();
    },

    // Get all installation reports for a customer (supports multiple reports)
    getCustomerInstallationReports: async (customerId: string) => {
      try {
        const response = await fetch(`${api}/api/admin/customer-installation/customer/${customerId}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${useCookie("token").value}`,
          },
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to fetch installation reports');
        }
        return response.json();
      } catch (error) {
        console.error("Error checking customer installation report:", error);
        return { hasInstallationReport: false };
      }
    },

    // Get customer related records count
    getCustomerRelatedRecords: async (customerId: string) => {
      const response = await fetch(`${api}/api/admin/customer/${customerId}/related-records`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to get customer related records');
      }
      return response.json();
    },

    // Delete customer with all related records
    deleteCustomerWithRelated: async (customerId: string) => {
      const response = await fetch(`${api}/api/admin/customer/${customerId}/with-related`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete customer with related records');
      }
      return response.json();
    },

    getAllProducts: async () => {
      const response = await fetch(`${api}/api/admin/product`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to load products');
      }
      return response.json();
    },

    executeCustomerIsolation: async (customerId: string, payload: { action: 'isolate' | 'restore'; reason: string }) => {
      const response = await fetch(`${api}/api/admin/customer/${customerId}/isolation`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Gagal menjalankan aksi isolir pelanggan');
      }
      return result;
    },

    getCustomerIsolationLogs: async (customerId: string) => {
      const response = await fetch(`${api}/api/admin/customer/${customerId}/isolation-logs`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Gagal memuat riwayat isolir pelanggan');
      }
      return result;
    },

    getCustomerServices: async (customerId: string) => {
      const response = await fetch(`${api}/api/admin/customer/${encodeURIComponent(customerId)}/services`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success === false) {
        throw createApiError(response.status, result.message || 'Gagal memuat daftar layanan pelanggan');
      }
      return result;
    },

    createCustomerService: async (customerId: string, payload: {
      service_label?: string;
      product_id?: string;
      odp_code?: string;
      ip_address?: string;
      mac_address?: string;
      user_login?: string;
      password?: string;
      user_status?: string;
      installation_notes?: string;
    }) => {
      const response = await fetch(`${api}/api/admin/customer/${encodeURIComponent(customerId)}/services`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success === false) {
        throw createApiError(response.status, result.message || 'Gagal menambah layanan pelanggan');
      }
      return result;
    },

    setLateFeeExemption: async (customerId: string, exemptLateFee: boolean) => {
      const response = await fetch(`${api}/api/admin/customer/${encodeURIComponent(customerId)}/late-fee-exemption`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
        body: JSON.stringify({ exempt_late_fee: exemptLateFee }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success === false) {
        throw createApiError(response.status, result.message || 'Gagal mengubah pengecualian denda pelanggan');
      }
      return result;
    },

  };
};
