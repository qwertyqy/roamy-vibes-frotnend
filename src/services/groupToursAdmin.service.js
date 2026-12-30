import api from "./api";

export const groupToursAdminService = {
  // Languages
  getLanguages: (activeOnly = false) =>
    api.get(`/admin/languages${activeOnly ? "?active_only=true" : ""}`).then((r) => r.data),
  createLanguage: (data) => api.post("/admin/languages", data).then((r) => r.data),
  updateLanguage: (id, data) => api.put(`/admin/languages/${id}`, data).then((r) => r.data),
  deleteLanguage: (id) => api.delete(`/admin/languages/${id}`).then((r) => r.data),
  getLanguageUsage: (id) => api.get(`/admin/languages/${id}/usage`).then((r) => r.data),
  reorderLanguages: (items) => api.post("/admin/languages/reorder", { items }).then((r) => r.data),

  // Departure Cities
  getCities: (activeOnly = false) =>
    api.get(`/admin/departure-cities${activeOnly ? "?active_only=true" : ""}`).then((r) => r.data),
  createCity: (data) => api.post("/admin/departure-cities", data).then((r) => r.data),
  updateCity: (id, data) => api.put(`/admin/departure-cities/${id}`, data).then((r) => r.data),
  deleteCity: (id) => api.delete(`/admin/departure-cities/${id}`).then((r) => r.data),
  getCityUsage: (id) => api.get(`/admin/departure-cities/${id}/usage`).then((r) => r.data),
  reorderCities: (items) => api.post("/admin/departure-cities/reorder", { items }).then((r) => r.data),

  // Tour Tags
  getTags: (activeOnly = false) =>
    api.get(`/admin/tour-tags${activeOnly ? "?active_only=true" : ""}`).then((r) => r.data),
  createTag: (data) => api.post("/admin/tour-tags", data).then((r) => r.data),
  updateTag: (id, data) => api.put(`/admin/tour-tags/${id}`, data).then((r) => r.data),
  deleteTag: (id) => api.delete(`/admin/tour-tags/${id}`).then((r) => r.data),
  getTagUsage: (id) => api.get(`/admin/tour-tags/${id}/usage`).then((r) => r.data),
  reorderTags: (items) => api.post("/admin/tour-tags/reorder", { items }).then((r) => r.data),

  // Badge Labels
  getBadgeLabels: () => api.get("/admin/badge-labels").then((r) => r.data),
  updateBadgeLabel: (id, data) => api.put(`/admin/badge-labels/${id}`, data).then((r) => r.data),

  // Tour Leaders
  getTourLeaders: (activeOnly = false) =>
    api.get(`/admin/tour-leaders${activeOnly ? "?active_only=true" : ""}`).then((r) => r.data),
  createTourLeader: (data) => api.post("/admin/tour-leaders", data).then((r) => r.data),
  updateTourLeader: (id, data) => api.put(`/admin/tour-leaders/${id}`, data).then((r) => r.data),
  deleteTourLeader: (id) => api.delete(`/admin/tour-leaders/${id}`).then((r) => r.data),
  getTourLeaderUsage: (id) => api.get(`/admin/tour-leaders/${id}/usage`).then((r) => r.data),

  // Public config & departures
  getConfig: () => api.get("/group-tours/config").then((r) => r.data),
  getUpcomingDeparturesCountForLeader: (leaderId) =>
    api.get(`/admin/departures?tour_leader_id=${leaderId}`).then((r) => r.data?.length || 0).catch(() => 0),

  // Admin Departures Inventory & Operations (Phase GA3 & GA5)
  getAdminDepartures: (params = {}) => api.get("/admin/departures", { params }).then((r) => r.data),
  getAdminDepartureDetail: (id) => api.get(`/admin/departures/${id}`).then((r) => r.data),
  createDeparture: (packageId, data) => api.post(`/admin/packages/${packageId}/departures`, data).then((r) => r.data),
  updateDeparture: (id, data) => api.put(`/admin/departures/${id}`, data).then((r) => r.data),
  deleteDeparture: (id) => api.delete(`/admin/departures/${id}`).then((r) => r.data),
  cloneDeparture: (id) => api.post(`/admin/departures/${id}/clone`).then((r) => r.data),
  previewBulkDepartures: (data) => api.post("/admin/departures/bulk/preview", data).then((r) => r.data),
  confirmBulkDepartures: (data) => api.post("/admin/departures/bulk", data).then((r) => r.data),
  cancelDeparture: (id, reason) => api.post(`/admin/departures/${id}/cancel`, { reason }).then((r) => r.data),
  closeDepartureSales: (id) => api.post(`/admin/departures/${id}/close-sales`).then((r) => r.data),
  reopenDepartureSales: (id) => api.post(`/admin/departures/${id}/reopen`).then((r) => r.data),
  markDepartureGuaranteed: (id) => api.post(`/admin/departures/${id}/mark-guaranteed`).then((r) => r.data),
  releaseHold: (departureId, holdId) =>
    api.post(`/admin/departures/${departureId}/holds/${holdId}/release`).then((r) => r.data),
  moveTraveller: (bookingId, targetDepartureId) =>
    api.post("/admin/departures/move-traveller", { booking_id: bookingId, target_departure_id: targetDepartureId }).then((r) => r.data),

  // GA5: Seats & Passenger operations
  addManualBooking: (departureId, data) =>
    api.post(`/admin/departures/${departureId}/manual-booking`, data).then((r) => r.data),
  blockSeats: (departureId, seats, reason) =>
    api.post(`/admin/departures/${departureId}/block-seats`, { seats, reason }).then((r) => r.data),
  unblockSeats: (departureId, seats = null) =>
    api.post(`/admin/departures/${departureId}/unblock-seats${seats ? `?seats=${seats}` : ""}`).then((r) => r.data),
  changeCapacity: (departureId, capacity) =>
    api.post(`/admin/departures/${departureId}/capacity`, { capacity }).then((r) => r.data),

  // GA5: Waitlist Management
  notifyWaitlistNext: (departureId) =>
    api.post(`/admin/departures/${departureId}/waitlist/notify-next`).then((r) => r.data),
  offerSeatToWaitlist: (departureId, waitlistId, holdHours = 24) =>
    api.post(`/admin/departures/${departureId}/waitlist/${waitlistId}/offer-seat`, { hold_hours: holdHours }).then((r) => r.data),
  removeWaitlistEntry: (departureId, waitlistId) =>
    api.delete(`/admin/departures/${departureId}/waitlist/${waitlistId}`).then((r) => r.data),

  // GA5: Exports
  getPassengerCsvUrl: (departureId) => `${api.defaults.baseURL || "/api/v1"}/admin/departures/${departureId}/export/passengers`,
  getRoomingCsvUrl: (departureId) => `${api.defaults.baseURL || "/api/v1"}/admin/departures/${departureId}/export/rooming`,
  getPassengerPdfUrl: (departureId) => `${api.defaults.baseURL || "/api/v1"}/admin/departures/${departureId}/export/passengers/pdf`,
  getRoomingPdfUrl: (departureId) => `${api.defaults.baseURL || "/api/v1"}/admin/departures/${departureId}/export/rooming/pdf`,

  // GA6: Page Settings (Draft, Preview, Publish, Discard, History, Restore)
  getPageSettings: () => api.get("/admin/page-settings").then((r) => r.data),
  saveDraftPageSettings: (data) => api.put("/admin/page-settings/draft", data).then((r) => r.data),
  publishPageSettings: (summary) => api.post("/admin/page-settings/publish", { summary }).then((r) => r.data),
  discardDraftPageSettings: () => api.post("/admin/page-settings/discard").then((r) => r.data),
  getPageSettingsHistory: () => api.get("/admin/page-settings/history").then((r) => r.data),
  restorePageSettingsVersion: (historyId, publishImmediately = false) =>
    api.post(`/admin/page-settings/history/${historyId}/restore`, { publish_immediately: publishImmediately }).then((r) => r.data),

  // GA6: Group Requests & Enquiries
  listGroupRequests: (params) => api.get("/admin/group-requests", { params }).then((r) => r.data),
  getGroupRequestDetail: (id, tab) => api.get(`/admin/group-requests/${id}`, { params: { tab } }).then((r) => r.data),
  updateGroupRequest: (id, data) => api.patch(`/admin/group-requests/${id}`, data).then((r) => r.data),
  addGroupRequestActivity: (id, data) => api.post(`/admin/group-requests/${id}/activity`, data).then((r) => r.data),
  convertToQuote: (id, tab) => api.post(`/admin/group-requests/${id}/convert-quote`, null, { params: { tab } }).then((r) => r.data),
  notifyDepartureRequest: (id, departureId) => api.post(`/admin/group-requests/${id}/notify`, { departure_id: departureId }).then((r) => r.data),
  bulkAssignGroupRequests: (data) => api.post("/admin/group-requests/bulk-assign", data).then((r) => r.data),
  getGroupRequestsExportUrl: (params) => {
    const q = new URLSearchParams(params).toString();
    return `${api.defaults.baseURL || "/api/v1"}/admin/group-requests/export?${q}`;
  },
};
