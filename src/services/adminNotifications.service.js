import api from "./api";

export const listAdminNotifications = () =>
  api.get("/admin/notifications").then((r) => r.data);

export const markAdminNotificationRead = (notificationKey) =>
  api
    .post(`/admin/notifications/${encodeURIComponent(notificationKey)}/read`)
    .then((r) => r.data);

export const markAllAdminNotificationsRead = () =>
  api.post("/admin/notifications/mark-all-read").then((r) => r.data);
