import { useApiHost } from '@/composables/useApiHost'
import { useAuthStore } from '@/stores/auth'

const authHeader = () => {
  const authStore = useAuthStore()
  const token = authStore.getToken
  console.log('Auth token from store:', token)

  if (!token || token === '' || token === 'null' || token === 'undefined') {
    console.error('authHeader - Invalid token detected:', token)
    throw new Error('No valid authentication token available')
  }

  return { Authorization: `Bearer ${token}` }
}

export const ticketsApi = () => {
  const base = useApiHost()
  return {
    listTechnicians: () => $fetch(`${base}/api/admin/user-management?role=TECHNICIAN`, { headers: authHeader() }),
    list: (history?: boolean) => {
      const url = history ? `${base}/api/tickets?history=true` : `${base}/api/tickets`
      return $fetch(url, { headers: authHeader() })
    },
    create: (p: any) => $fetch(`${base}/api/tickets`, { method: 'POST', body: p, headers: authHeader() }),
    sendToNOC: (id: number, note: string, imageFile?: File) => {
      const formData = new FormData()
      formData.append('note', note)
      if (imageFile) formData.append('image', imageFile)

      const headers: any = authHeader()
      delete headers['Content-Type']

      return $fetch(`${base}/api/tickets/${id}/send-to-noc`, {
        method: 'POST',
        body: formData,
        headers,
      })
    },
    sendToCS: (id: number, note: string, type?: string, imageFile?: File) => {
      const formData = new FormData()
      formData.append('note', note)
      if (type) formData.append('type', type)
      if (imageFile) formData.append('image', imageFile)

      const headers: any = authHeader()
      delete headers['Content-Type']

      return $fetch(`${base}/api/tickets/${id}/send-to-cs`, {
        method: 'POST',
        body: formData,
        headers,
      })
    },
    nocSolved: (id: number, note: string) => $fetch(`${base}/api/tickets/${id}/noc-solved`, { method: 'POST', body: { note }, headers: authHeader() }),
    nocPhysical: (id: number, note: string) => $fetch(`${base}/api/tickets/${id}/noc-physical`, { method: 'POST', body: { note }, headers: authHeader() }),
    assignTechnician: (id: number) => $fetch(`${base}/api/tickets/${id}/assign-technician`, { method: 'POST', body: {}, headers: authHeader() }),
    resolve: (id: number, note: string) => $fetch(`${base}/api/tickets/${id}/resolve`, { method: 'POST', body: { note }, headers: authHeader() }),
    addTechnicianNote: async (id: number, note: string, imgTechBf?: File, imgTechAf?: File) => {
      const formData = new FormData()
      formData.append('note', note)
      if (imgTechBf) formData.append('img_tech_bf', imgTechBf)
      if (imgTechAf) formData.append('img_tech_af', imgTechAf)

      const headers: any = authHeader()
      delete headers['Content-Type']

      try {
        const response = await $fetch(`${base}/api/tickets/${id}/technician-note`, {
          method: 'POST',
          body: formData,
          headers,
          timeout: 30000,
        })
        return response
      } catch (error: any) {
        console.error('Technician note error:', error)
        throw error
      }
    },
    accept: (id: number) => $fetch(`${base}/api/tickets/${id}/accept`, { method: 'POST', headers: authHeader() }),
    setTeam: (id: number, members: { user_id: string; role: 'senior' | 'junior' | 'helper' }[]) =>
      $fetch(`${base}/api/tickets/${id}/team`, { method: 'POST', body: { members }, headers: authHeader() }),
    addStep: (id: number, description: string, imageFiles?: File[]) => {
      const formData = new FormData()
      formData.append('description', description)
      if (imageFiles && imageFiles.length) {
        for (const f of imageFiles) formData.append('images', f)
      }
      const headers: any = authHeader(); delete headers['Content-Type']
      return $fetch(`${base}/api/tickets/${id}/steps`, { method: 'POST', body: formData, headers })
    },
    verifyClose: (id: number) => $fetch(`${base}/api/tickets/${id}/verify-close`, { method: 'POST', headers: authHeader() }),
    delete: (id: number) => $fetch(`${base}/api/tickets/${id}`, { method: 'DELETE', headers: authHeader() }),
    byType: (startDate?: string, endDate?: string) => {
      const params = new URLSearchParams()
      if (startDate) params.append('start_date', startDate)
      if (endDate) params.append('end_date', endDate)
      const queryString = params.toString()
      const url = queryString ? `${base}/api/tickets/reports/by-type?${queryString}` : `${base}/api/tickets/reports/by-type`
      return $fetch(url, { headers: authHeader() })
    },
    troubleTypes: () => $fetch(`${base}/api/tickets/lookups/trouble-types`, { headers: authHeader() }),
    createTroubleType: (id: string, name?: string) => $fetch(`${base}/api/tickets/lookups/trouble-types`, { method: 'POST', body: { id, name }, headers: authHeader() }),
    hotspots: () => $fetch(`${base}/api/tickets/reports/hotspots`, { headers: authHeader() }),
    debugRole: () => $fetch(`${base}/api/tickets/debug/role`, { headers: authHeader() }),
    updates: (since: string) => $fetch(`${base}/api/tickets/updates?since=${encodeURIComponent(since)}`, { headers: authHeader() }),
    getTechnicianSteps: () => $fetch(`${base}/api/tickets/technician-steps`, { method: 'GET', headers: authHeader() }),
    getSpareParts: () => $fetch(`${base}/api/tickets/spare-parts`, { method: 'GET', headers: authHeader() }),
    getTechnicianChecklist: (id: number, technicianId: string) => $fetch(`${base}/api/tickets/${id}/technician-checklist?technician_id=${technicianId}`, { method: 'GET', headers: authHeader() }),
    updateTechnicianStep: (id: number, stepId: number, technicianId: string, status: string, notes?: string, sparePartsUsed?: string) => $fetch(`${base}/api/tickets/${id}/technician-step`, { method: 'POST', headers: authHeader(), body: { step_id: stepId, technician_id: technicianId, status, notes, spare_parts_used: sparePartsUsed } }),
    getTechnicianProgress: (id: number, technicianId: string) => $fetch(`${base}/api/tickets/${id}/technician-progress?technician_id=${technicianId}`, { method: 'GET', headers: authHeader() }),
    markTechnicianJobCompleted: (id: number) => $fetch(`${base}/api/tickets/${id}/technician-complete`, { method: 'POST', headers: authHeader() }),
    setNetworkArchitecture: (id: number, architecture: string) => $fetch(`${base}/api/tickets/${id}/network-architecture`, { method: 'POST', headers: authHeader(), body: { architecture: architecture } }),
    getTeamMembers: (id: number) => $fetch(`${base}/api/tickets/${id}/team-members`, { method: 'GET', headers: authHeader() }),
    updateTechnicianStepWithImages: (id: number, stepId: number, technicianId: string, status: string, notes?: string, sparePartsUsed?: string, images?: File[]) => {
      const formData = new FormData();
      formData.append('step_id', stepId.toString());
      formData.append('technician_id', technicianId);
      formData.append('status', status);
      if (notes) formData.append('notes', notes);
      if (sparePartsUsed) formData.append('spare_parts_used', sparePartsUsed);
      if (images && images.length > 0) {
        images.forEach((img) => { formData.append('images', img) })
      }

      const headers: any = authHeader();
      delete headers['Content-Type'];

      return $fetch(`${base}/api/tickets/${id}/technician-step`, {
        method: 'POST',
        body: formData,
        headers,
      })
    },
    getSimilarTroubles: (id: number, timeWindow?: number) => {
      const params = new URLSearchParams();
      if (timeWindow) params.append('time_window', timeWindow.toString());
      const queryString = params.toString();
      const url = queryString ? `${base}/api/tickets/${id}/similar?${queryString}` : `${base}/api/tickets/${id}/similar`;
      return $fetch(url, { headers: authHeader() })
    },
    updateAccumulation: (ticketIds: number[], accumulation: number) => $fetch(`${base}/api/tickets/accumulation`, {
      method: 'POST',
      body: { ticket_ids: ticketIds, accumulation },
      headers: authHeader(),
    }),
    autoDetectAndGroup: () => $fetch(`${base}/api/tickets/accumulation/auto-detect`, {
      method: 'POST',
      headers: authHeader(),
    }),
    getAccumulationStats: () => $fetch(`${base}/api/tickets/accumulation/stats`, { headers: authHeader() }),
    getHighAccumulationTickets: (minAccumulation?: number) => {
      const params = new URLSearchParams();
      if (minAccumulation) params.append('min_accumulation', minAccumulation.toString());
      const queryString = params.toString();
      const url = queryString ? `${base}/api/tickets/accumulation/high?${queryString}` : `${base}/api/tickets/accumulation/high`;
      return $fetch(url, { headers: authHeader() })
    },

    // Tahap 4: Work Order scheduling, state machine, field report, signature, SLA, productivity & inventory
    listWithFilter: (opts?: { history?: boolean; scope?: string; mine?: boolean }) => {
      const params = new URLSearchParams();
      if (opts?.history) params.append('history', 'true');
      if (opts?.scope && opts.scope !== 'all') params.append('scope', opts.scope);
      if (opts?.mine) params.append('mine', 'true');
      const qs = params.toString();
      return $fetch(qs ? `${base}/api/tickets?${qs}` : `${base}/api/tickets`, { headers: authHeader() });
    },
    availableTechnicians: (opts?: { area_id?: string; scheduled_at?: string; exclude_ticket_id?: number }) => {
      const params = new URLSearchParams();
      if (opts?.area_id) params.append('area_id', opts.area_id);
      if (opts?.scheduled_at) params.append('scheduled_at', opts.scheduled_at);
      if (opts?.exclude_ticket_id) params.append('exclude_ticket_id', opts.exclude_ticket_id.toString());
      const qs = params.toString();
      return $fetch(qs ? `${base}/api/tickets/technicians/available?${qs}` : `${base}/api/tickets/technicians/available`, { headers: authHeader() });
    },
    assignMember: (id: number, body: { technician_id: string; scheduled_at?: string; force?: boolean; reason?: string }) =>
      $fetch(`${base}/api/tickets/${id}/assign-member`, { method: 'POST', body, headers: authHeader() }),
    rejectTicket: (id: number, reason: string) =>
      $fetch(`${base}/api/tickets/${id}/reject`, { method: 'POST', body: { reason }, headers: authHeader() }),
    assignmentLogs: (id: number) =>
      $fetch(`${base}/api/tickets/${id}/assignment-logs`, { headers: authHeader() }),
    updateWOStatus: (id: number, body: { stage: string; latitude?: number; longitude?: number; reason?: string }) =>
      $fetch(`${base}/api/tickets/${id}/wo-status`, { method: 'POST', body, headers: authHeader() }),
    woStatusLogs: (id: number) =>
      $fetch(`${base}/api/tickets/${id}/wo-status-logs`, { headers: authHeader() }),
    submitFieldReport: (id: number, body: { optical_power_dbm?: number; latitude?: number; longitude?: number; notes?: string; network_architecture?: string }) =>
      $fetch(`${base}/api/tickets/${id}/field-report`, { method: 'POST', body, headers: authHeader() }),
    saveSignature: (id: number, body: { signature_data_url: string; signed_by: string }) =>
      $fetch(`${base}/api/tickets/${id}/signature`, { method: 'POST', body, headers: authHeader() }),
    getBeritaAcara: (id: number) =>
      $fetch(`${base}/api/tickets/${id}/berita-acara`, { headers: authHeader() }),
    verifyReject: (id: number, reason: string) =>
      $fetch(`${base}/api/tickets/${id}/verify-reject`, { method: 'POST', body: { reason }, headers: authHeader() }),
    addMaterials: (id: number, materials: { item_id: string; qty: number; unit?: string; notes?: string }[]) =>
      $fetch(`${base}/api/tickets/${id}/materials`, { method: 'POST', body: { materials }, headers: authHeader() }),
    getMaterials: (id: number) =>
      $fetch(`${base}/api/tickets/${id}/materials`, { headers: authHeader() }),
    getCustomerAssets: (id: number) =>
      $fetch(`${base}/api/tickets/${id}/customer-assets`, { headers: authHeader() }),
    replaceRouter: (id: number, body: { old_asset_item_id?: string; old_mac_address?: string; old_status: 'damaged' | 'maintenance'; new_asset_item_id: string; sync_mikrotik?: boolean; notes?: string }) =>
      $fetch(`${base}/api/tickets/${id}/replace-router`, { method: 'POST', body, headers: authHeader() }),
    dismantleReturn: (id: number, body: { deactivate_services?: boolean; items: { asset_item_id?: string; mac_address?: string; target_status: 'in_stock' | 'maintenance' | 'damaged'; adaptor_returned: boolean; notes?: string }[] }) =>
      $fetch(`${base}/api/tickets/${id}/dismantle-return`, { method: 'POST', body, headers: authHeader() }),
    productivityReport: (opts?: { start_date?: string; end_date?: string; technician_id?: string; area_id?: string }) => {
      const params = new URLSearchParams();
      if (opts?.start_date) params.append('start_date', opts.start_date);
      if (opts?.end_date) params.append('end_date', opts.end_date);
      if (opts?.technician_id) params.append('technician_id', opts.technician_id);
      if (opts?.area_id) params.append('area_id', opts.area_id);
      const qs = params.toString();
      return $fetch(qs ? `${base}/api/tickets/reports/productivity?${qs}` : `${base}/api/tickets/reports/productivity`, { headers: authHeader() });
    },
    downloadProductivityXlsx: async (opts?: { start_date?: string; end_date?: string; technician_id?: string; area_id?: string }) => {
      const params = new URLSearchParams({ format: 'xlsx' });
      if (opts?.start_date) params.append('start_date', opts.start_date);
      if (opts?.end_date) params.append('end_date', opts.end_date);
      if (opts?.technician_id) params.append('technician_id', opts.technician_id);
      if (opts?.area_id) params.append('area_id', opts.area_id);
      const res = await fetch(`${base}/api/tickets/reports/productivity?${params.toString()}`, { headers: authHeader() });
      if (!res.ok) throw new Error(`Gagal mengunduh Excel (${res.status})`);
      return res.blob();
    },
    getSLAConfigs: () => $fetch(`${base}/api/tickets/sla-configs`, { headers: authHeader() }),
    upsertSLAConfig: (body: { id?: string; classification_id: string; priority: string; target_hours: number; escalate_before_minutes?: number; is_active?: boolean }) =>
      $fetch(`${base}/api/tickets/sla-configs`, { method: 'PUT', body, headers: authHeader() }),
    triggerSLACheck: () => $fetch(`${base}/api/tickets/sla/check`, { method: 'POST', headers: authHeader() }),
    getMapMarkers: (opts?: { wo_stage?: string; technician_id?: string }) => {
      const params = new URLSearchParams();
      if (opts?.wo_stage) params.append('wo_stage', opts.wo_stage);
      if (opts?.technician_id) params.append('technician_id', opts.technician_id);
      const qs = params.toString();
      return $fetch(`${base}/api/tickets/map-markers${qs ? `?${qs}` : ''}`, { headers: authHeader() });
    },
    getCalendar: (opts?: { start?: string; end?: string; technician_id?: string; wo_stage?: string }) => {
      const params = new URLSearchParams();
      if (opts?.start) params.append('start', opts.start);
      if (opts?.end) params.append('end', opts.end);
      if (opts?.technician_id) params.append('technician_id', opts.technician_id);
      if (opts?.wo_stage) params.append('wo_stage', opts.wo_stage);
      const qs = params.toString();
      return $fetch(`${base}/api/tickets/calendar${qs ? `?${qs}` : ''}`, { headers: authHeader() });
    },
  }
}
