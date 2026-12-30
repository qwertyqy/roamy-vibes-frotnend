import { API_BASE_URL } from "../config/api";

export const classNames = (...parts) => parts.filter(Boolean).join(" ");
export const whatsappLink = (number, text = "") =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const NEUTRAL_IMAGE_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 500'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230b3049'/%3E%3Cstop offset='100%25' stop-color='%23163b5c'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='800' height='500' fill='url(%23g)'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='22' font-weight='600'%3EImage Unavailable%3C/text%3E%3C/svg%3E";

export const DEFAULT_FALLBACK_IMAGE = NEUTRAL_IMAGE_PLACEHOLDER;
export const DESTINATION_FALLBACK_IMAGE = NEUTRAL_IMAGE_PLACEHOLDER;
export const PACKAGE_FALLBACK_IMAGE = NEUTRAL_IMAGE_PLACEHOLDER;

export const resolveImageUrl = (url, fallback = "") => {
  if (!url) return fallback;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) return url;
  const base = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
};
