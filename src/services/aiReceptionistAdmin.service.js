import api from "./api";

export const getPublicAIReceptionistStatus = () =>
  api.get("/ai-receptionist/status").then((r) => r.data);

export const createAIReceptionistSession = (payload = { channel: "web", metadata: {} }) =>
  api.post("/ai-receptionist/sessions", payload).then((r) => r.data);

export const dispatchAIReceptionistTurn = (sessionToken, payload) =>
  api.post(`/ai-receptionist/sessions/${encodeURIComponent(sessionToken)}/turns`, payload).then((r) => r.data);

export const endAIReceptionistSession = (sessionToken) =>
  api.post(`/ai-receptionist/sessions/${encodeURIComponent(sessionToken)}/end`).then((r) => r.data);

export const getAdminAIReceptionistConfig = () =>
  api.get("/ai-receptionist/admin/config").then((r) => r.data);

export const updateAdminAIReceptionistConfig = (payload) =>
  api.put("/ai-receptionist/admin/config", payload).then((r) => r.data);

export const testAdminAIReceptionistConnection = () =>
  api.post("/ai-receptionist/admin/test-connection").then((r) => r.data);

export const listAdminAIReceptionistEvents = () =>
  api.get("/ai-receptionist/admin/events").then((r) => r.data);
