import api from "./api";

export const createBooking = (payload) => api.post("/bookings", payload).then((r) => r.data);
export const myBookings = () => api.get("/bookings/me").then((r) => r.data);
export const getBooking = (id) => api.get(`/bookings/${id}`).then((r) => r.data);
export const allBookings = () => api.get("/bookings").then((r) => r.data);
export const payBooking = (id, payload = {}) => api.post(`/bookings/${id}/pay`, payload).then((r) => r.data);
export const cancelBooking = (id, payload = {}) => api.post(`/bookings/${id}/cancel`, payload).then((r) => r.data);
export const getInvoiceUrl = (id) => `${api.defaults.baseURL || "http://127.0.0.1:8010/api/v1"}/bookings/${id}/invoice`;
