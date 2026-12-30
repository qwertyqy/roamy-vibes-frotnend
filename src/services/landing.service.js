import api from "./api";

/**
 * Fetch sanitized public preview catalog for `/`.
 * Contains only published destination names/images/counts,
 * package preview summaries/highlights, and upcoming group tour previews.
 */
export const getPublicLandingData = () =>
  api.get("/landing/public").then((r) => r.data);

export const askPublicAiGuide = (message) =>
  api.post("/ai/chat", { message }).then((r) => r.data);
