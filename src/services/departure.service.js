import api from "./api";

/**
 * Public Departures API Service
 */

export const getPublicDepartures = async (params = {}) => {
  const query = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      query[k] = v;
    }
  }
  const res = await api.get("/departures", { params: query });
  return res.data;
};

export const getGroupToursConfig = async (preview = false) => {
  const params = preview ? { preview: true } : {};
  const res = await api.get("/group-tours/config", { params });
  return res.data;
};

export const getDeparturesFacets = async () => {
  const res = await api.get("/departures/facets");
  return res.data;
};

export const getDeparturesCalendar = async (month) => {
  const res = await api.get("/departures/calendar", { params: { month } });
  return res.data;
};

export const getDepartureDetail = async (id, params = {}) => {
  const res = await api.get(`/departures/${id}`, { params });
  return res.data;
};

export const joinWaitlist = async (departureId, data) => {
  const res = await api.post(`/departures/${departureId}/waitlist`, data);
  return res.data;
};

export const createNotifyRequest = async (data) => {
  const res = await api.post("/notify-requests", data);
  return res.data;
};

export const createGroupRequest = async (data) => {
  const res = await api.post("/group-requests", data);
  return res.data;
};

export const createSeatHold = async (departureId, data) => {
  const res = await api.post(`/departures/${departureId}/hold`, data);
  return res.data;
};

export const extendSeatHold = async (holdId) => {
  const res = await api.post(`/departures/holds/${holdId}/extend`);
  return res.data;
};

export const releaseSeatHold = async (holdId) => {
  const res = await api.post(`/departures/holds/${holdId}/release`);
  return res.data;
};

/**
 * Admin Departures Inventory & Operations (Phase GA3, D1)
 */
export const getAdminDepartures = async (params = {}) => {
  const query = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      query[k] = v;
    }
  }
  const res = await api.get("/admin/departures", { params: query });
  return res.data;
};

export const getAdminDepartureDetail = async (id) => {
  const res = await api.get(`/admin/departures/${id}`);
  return res.data;
};

export const createAdminDeparture = async (data) => {
  const params = data.package_id ? { package_id: data.package_id } : {};
  const res = await api.post("/admin/departures", data, { params });
  return res.data;
};

export const updateAdminDeparture = async (id, data) => {
  const res = await api.put(`/admin/departures/${id}`, data);
  return res.data;
};

export const deleteDeparture = async (id) => {
  const res = await api.delete(`/admin/departures/${id}`);
  return res.data;
};

export const quickEditDeparture = async (departureId, data) => {
  const res = await api.patch(`/admin/departures/${departureId}/quick-edit`, data);
  return res.data;
};

export const cloneDeparture = async (departureId, startDate) => {
  const payload = startDate ? { start_date: startDate } : {};
  const res = await api.post(`/admin/departures/${departureId}/clone`, payload);
  return res.data;
};

export const rescheduleDeparture = async (departureId, newStartDate, reason) => {
  const res = await api.patch(`/admin/departures/${departureId}/reschedule`, {
    new_start_date: newStartDate,
    reason,
  });
  return res.data;
};

export const previewBulkDepartures = async (data) => {
  const res = await api.post("/admin/departures/bulk/preview", data);
  return res.data;
};

export const confirmBulkDepartures = async (data) => {
  const res = await api.post("/admin/departures/bulk", data);
  return res.data;
};

export const cancelDeparture = async (departureId, reason) => {
  const res = await api.post(`/admin/departures/${departureId}/cancel`, { reason });
  return res.data;
};

export const toggleDepartureHidden = async (departureId) => {
  const res = await api.post(`/admin/departures/${departureId}/toggle-hidden`);
  return res.data;
};

export const bulkActionDepartures = async (departureIds, action) => {
  const res = await api.post("/admin/departures/bulk-action", {
    departure_ids: departureIds,
    action,
  });
  return res.data;
};

export const getExportDeparturesCsvUrl = (params = {}) => {
  const baseURL = api.defaults.baseURL || "http://127.0.0.1:8010/api/v1";
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      q.set(k, v);
    }
  }
  return `${baseURL}/admin/departures/export?${q.toString()}`;
};

