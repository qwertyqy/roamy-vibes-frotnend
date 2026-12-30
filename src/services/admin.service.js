import api from "./api";

// ── Destination Management ──────────────────────────────
export const listAdminDestinations = (params) =>
  api.get("/destinations", { params: { all: true, ...params } }).then((r) => r.data);

export const getAdminDestination = (idOrSlug) =>
  api.get(`/destinations/${idOrSlug}`).then((r) => r.data);

export const createAdminDestination = (data) =>
  api.post("/destinations", data).then((r) => r.data);

export const updateAdminDestination = (id, data) =>
  api.put(`/destinations/${id}`, data).then((r) => r.data);

export const deleteAdminDestination = (id) =>
  api.delete(`/destinations/${id}`).then((r) => r.data);


// ── Region Management ───────────────────────────────────
export const listAdminRegions = (params) =>
  api.get("/regions", { params }).then((r) => r.data);

export const getAdminRegion = (idOrSlug) =>
  api.get(`/regions/${idOrSlug}`).then((r) => r.data);

export const createAdminRegion = (data) =>
  api.post("/regions", data).then((r) => r.data);

export const updateAdminRegion = (id, data) =>
  api.put(`/regions/${id}`, data).then((r) => r.data);

export const deleteAdminRegion = (id) =>
  api.delete(`/regions/${id}`).then((r) => r.data);


// ── Category Management ─────────────────────────────────
export const listAdminCategories = (params) =>
  api.get("/package-categories", { params }).then((r) => r.data);

export const getAdminCategory = (idOrSlug) =>
  api.get(`/package-categories/${idOrSlug}`).then((r) => r.data);

export const createAdminCategory = (data) =>
  api.post("/package-categories", data).then((r) => r.data);

export const updateAdminCategory = (id, data) =>
  api.put(`/package-categories/${id}`, data).then((r) => r.data);

export const deleteAdminCategory = (id) =>
  api.delete(`/package-categories/${id}`).then((r) => r.data);
