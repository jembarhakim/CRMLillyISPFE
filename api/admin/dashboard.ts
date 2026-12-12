import type { CreateCompanyRequest } from "@/types/requests/company";

const createHttpError = async (response: Response, fallback: string) => {
  const errorData = await response.json().catch(() => ({} as Record<string, any>));
  const err: any = new Error(errorData?.message || fallback);
  err.status = response.status;
  err.statusCode = response.status;
  return err;
};

export const dashboardAdminApi = () => {
  const api = useApiHost();
  return {
    totalIncomeDashboard: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/total-income`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get total income');
      }
      return response.json();
    },
    totalExpensesDashboard: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/total-expenses`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get total expenses');
      }
      return response.json();
    },
    totalNetWorthDashboard: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/total-net-worth`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get total net worth');
      }
      return response.json();
    },
    totalSalesDashboard: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/total-sales`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get total sales');
      }
      return response.json();
    },

     cardCustomerDashboard: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/card-customer`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get customer card');
      }
      return response.json();
    },
     cardPacketPopularDashboard: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/card-packet-popular`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get popular packet card');
      }
      return response.json();
    },
    cardAreaPopularDashboard: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/card-area-popular`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get popular area card');
      }
      return response.json();
    },
    cardReportCashDashboard: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/card-report-cash`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get report cash card');
      }
      return response.json();
    },

    // New dashboard endpoints
    getDashboardStats: async (params: any = {}) => {
      // Build query string from parameters
      const queryParams = new URLSearchParams();
      if (params.days) queryParams.append('days', params.days.toString());
      if (params.year_start) queryParams.append('year_start', params.year_start.toString());
      if (params.year_end) queryParams.append('year_end', params.year_end.toString());
      if (params.year) queryParams.append('year', params.year.toString());
      if (params.month) queryParams.append('month', params.month.toString());
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);
      
      const queryString = queryParams.toString();
      const url = queryString ? `${api}/api/admin/dashboard/stats?${queryString}` : `${api}/api/admin/dashboard/stats`;
      
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get dashboard stats');
      }
      return response.json();
    },

    getRecentInvoices: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/recent-invoices`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get recent invoices');
      }
      return response.json();
    },

    getRecentTransactions: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/recent-transactions`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get recent transactions');
      }
      return response.json();
    },

    getCustomerGrowth: async (params?: { days?: number; year_start?: number; year_end?: number }) => {
      const query = params ? `?${new URLSearchParams(Object.entries(params).reduce((acc: any, [k,v])=>{ if(v!==undefined && v!==null) acc[k]=String(v); return acc; }, {})).toString()}` : '';
      const response = await fetch(`${api}/api/admin/dashboard/customer-growth${query}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get customer growth');
      }
      return response.json();
    },

    getRevenueChart: async (params?: { days?: number; year_start?: number; year_end?: number }) => {
      const query = params ? `?${new URLSearchParams(Object.entries(params).reduce((acc: any, [k,v])=>{ if(v!==undefined && v!==null) acc[k]=String(v); return acc; }, {})).toString()}` : '';
      const response = await fetch(`${api}/api/admin/dashboard/revenue-chart${query}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get revenue chart');
      }
      return response.json();
    },

    getExpensesChart: async (params?: { days?: number; year_start?: number; year_end?: number }) => {
      const query = params ? `?${new URLSearchParams(Object.entries(params).reduce((acc: any, [k,v])=>{ if(v!==undefined && v!==null) acc[k]=String(v); return acc; }, {})).toString()}` : '';
      const response = await fetch(`${api}/api/admin/dashboard/expenses-chart${query}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get expenses chart');
      }
      return response.json();
    },

    getUnpaidCustomersChart: async (params?: { days?: number; year_start?: number; year_end?: number }) => {
      const query = params ? `?${new URLSearchParams(Object.entries(params).reduce((acc: any, [k,v])=>{ if(v!==undefined && v!==null) acc[k]=String(v); return acc; }, {})).toString()}` : '';
      const response = await fetch(`${api}/api/admin/dashboard/unpaid-customers-chart${query}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get unpaid customers chart');
      }
      return response.json();
    },

    getUnpaidCustomersList: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/unpaid-customers-list`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to get unpaid customers list');
      }
      return response.json();
    },

    getWarRoom: async () => {
      const response = await fetch(`${api}/api/admin/dashboard/war-room`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to load operational war room');
      }
      return response.json();
    },

    getExecutiveKpi: async (params?: { months?: number; area_id?: string; olt_id?: string }) => {
      const qs = new URLSearchParams();
      if (params?.months) qs.append('months', String(params.months));
      if (params?.area_id) qs.append('area_id', params.area_id);
      if (params?.olt_id) qs.append('olt_id', params.olt_id);
      const q = qs.toString();
      const response = await fetch(`${api}/api/admin/dashboard/executive-kpi${q ? `?${q}` : ''}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useCookie("token").value}`,
        },
      });
      if (!response.ok) {
        throw await createHttpError(response, 'Failed to load executive KPI');
      }
      return response.json();
    },
  };
};
