import api from "./api";

export const searchPackages = (params) => api.get("/packages", { params }).then((r) => r.data);
export const getPackage = (slug) => api.get(`/packages/${slug}`).then((r) => r.data);
export const packageCounts = () => api.get("/packages/counts").then((r) => r.data);
export const getDepartures = (id) => api.get(`/packages/${id}/departures`).then((r) => r.data);
export const getQuote = (id, payload) => api.post(`/packages/${id}/quote`, payload).then((r) => r.data);
export const wizardRecommend = (payload) => api.post("/packages/wizard", payload).then((r) => r.data);
export const publishPackage = (id) => api.post(`/packages/${id}/publish`).then((r) => r.data);
export const unpublishPackage = (id) => api.post(`/packages/${id}/unpublish`).then((r) => r.data);
export const listDestinations = (params) => api.get("/destinations", { params }).then((r) => r.data);
export const searchDestinations = (q) => api.get("/destinations/search", { params: { q } }).then((r) => r.data);
export const getDestination = (slug) => api.get(`/destinations/${slug}`).then((r) => r.data);
export const listRegions = (params) => api.get("/regions", { params }).then((r) => r.data);
export const getRegion = (slugOrId) => api.get(`/regions/${slugOrId}`).then((r) => r.data);
export const listCategories = (params) => api.get("/package-categories", { params }).then((r) => r.data);
export const getCategory = (slugOrId) => api.get(`/package-categories/${slugOrId}`).then((r) => r.data);

// Admin CRUD
export const createPackage = (data) => api.post("/packages", data).then((r) => r.data);
export const updatePackage = (id, data) => api.put(`/packages/${id}`, data).then((r) => r.data);
export const deletePackage = (id) => api.delete(`/packages/${id}`);

// Image upload & deletion
export const uploadImage = (file, folder = "packages") => {
  const form = new FormData();
  form.append("file", file);
  return api
    .post("/uploads/image", form, {
      params: { folder },
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((r) => r.data);
};

export const deleteImage = (filename) => {
  return api.delete("/uploads/image", { params: { filename } }).then((r) => r.data);
};

export const recordPackageEvent = (packageId, data) => {
  return api.post(`/packages/${packageId}/events`, data).then((r) => r.data).catch(() => {});
};

