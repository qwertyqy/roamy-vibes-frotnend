import { errorMessage } from "./api";
import { createBooking } from "./booking.service";
import { getDepartureDetail, getPublicDepartures } from "./departure.service";
import { createLead } from "./lead.service";
import {
  getDepartures,
  getPackage,
  getQuote,
  listCategories,
  listDestinations,
  listRegions,
  recordPackageEvent,
  searchDestinations,
  searchPackages,
} from "./package.service";

const CACHE_TTL_MS = 5 * 60 * 1000;
const responseCache = new Map();
const inFlightRequests = new Map();

function normalizeQueryKey(prefix, params = {}) {
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== "")
    .sort()
    .map((k) => `${k}=${JSON.stringify(params[k])}`)
    .join("&");
  return `${prefix}?${sorted}`;
}

async function cachedFetch(key, fetcher) {
  const existing = responseCache.get(key);
  if (existing && Date.now() - existing.ts < CACHE_TTL_MS) {
    return { ok: true, data: existing.data, fromCache: true };
  }

  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key);
  }

  const promise = (async () => {
    try {
      const data = await fetcher();
      responseCache.set(key, { data, ts: Date.now() });
      return { ok: true, data, fromCache: false };
    } catch (err) {
      const status = err?.response?.status;
      const authExpired = status === 401;
      return {
        ok: false,
        authExpired,
        status: status || null,
        error: authExpired
          ? "Your session expired while loading details. Public travel browsing remains available, or you can sign in again."
          : errorMessage(err),
        data: null,
      };
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}

async function runLiveCall(fn) {
  try {
    const data = await fn();
    return { ok: true, data };
  } catch (err) {
    const status = err?.response?.status || null;
    const authExpired = status === 401;
    return {
      ok: false,
      status,
      authExpired,
      seatsConflict: status === 409,
      validationError: status === 400 || status === 422,
      error: authExpired
        ? "Please log in to your Roamy Vibes account to complete this booking request."
        : errorMessage(err),
      data: null,
    };
  }
}

export function clearTravelCatalogCache() {
  responseCache.clear();
  inFlightRequests.clear();
}

export async function fetchActiveDestinations({ preference = "", search = "" } = {}) {
  const cleanSearch = search.trim();
  if (cleanSearch) {
    const key = normalizeQueryKey("destinations_search", { q: cleanSearch.toLowerCase() });
    return cachedFetch(key, async () => {
      const rows = await searchDestinations(cleanSearch);
      return Array.isArray(rows) ? rows : [];
    });
  }

  const pref = preference.trim().toLowerCase();
  const parent =
    pref === "india" ? "india" : pref === "international" ? "international" : undefined;

  const key = normalizeQueryKey("destinations_list", { parent: parent || "roots" });
  return cachedFetch(key, async () => {
    const rows = await listDestinations(parent ? { parent } : undefined);
    return Array.isArray(rows) ? rows : [];
  });
}

export async function fetchAllActiveDestinationsFlat() {
  const key = normalizeQueryKey("destinations_all", { all: true });
  return cachedFetch(key, async () => {
    const rows = await listDestinations({ all: true });
    return Array.isArray(rows) ? rows : [];
  });
}

export async function fetchActiveRegionsAndCategories() {
  const key = normalizeQueryKey("regions_categories");
  return cachedFetch(key, async () => {
    const [regions, categories] = await Promise.all([
      listRegions(),
      listCategories(),
    ]);
    return {
      regions: Array.isArray(regions) ? regions : [],
      categories: Array.isArray(categories) ? categories : [],
    };
  });
}

export async function fetchAllPublishedPackagesCatalog() {
  const key = normalizeQueryKey("packages_all_published", { page_size: 100 });
  return cachedFetch(key, async () => {
    const res = await searchPackages({ page: 1, page_size: 100, sort: "popular" });
    return {
      items: Array.isArray(res?.items) ? res.items : [],
      total: Number(res?.total || 0),
    };
  });
}

export async function fetchPublishedPackages(filters = {}) {
  const cleanParams = {
    page: filters.page || 1,
    page_size: filters.page_size || 6,
    sort: filters.sort || "popular",
  };
  if (filters.q) cleanParams.q = filters.q;
  if (filters.category) cleanParams.category = filters.category;
  if (filters.destination) cleanParams.destination = filters.destination;
  if (filters.region) cleanParams.region = filters.region;
  if (filters.theme) cleanParams.theme = filters.theme;
  if (filters.days) cleanParams.days = filters.days;
  if (filters.max_price) cleanParams.max_price = filters.max_price;
  if (filters.min_price) cleanParams.min_price = filters.min_price;
  if (filters.has_departures) cleanParams.has_departures = true;

  const key = normalizeQueryKey("packages_search", cleanParams);
  return cachedFetch(key, async () => {
    const res = await searchPackages(cleanParams);
    return {
      items: Array.isArray(res?.items) ? res.items : [],
      total: Number(res?.total || 0),
    };
  });
}

export async function fetchUpcomingGroupDepartures(filters = {}) {
  const cleanParams = {
    page: filters.page || 1,
    page_size: filters.page_size || 12,
    sort: filters.sort || "date",
  };
  if (filters.category) cleanParams.category = filters.category;
  if (filters.destination) cleanParams.destination = filters.destination;
  if (filters.max_price) cleanParams.max_price = filters.max_price;
  if (filters.available_only) cleanParams.available_only = true;

  const key = normalizeQueryKey("departures_list", cleanParams);
  return cachedFetch(key, async () => {
    const res = await getPublicDepartures(cleanParams);
    return {
      items: Array.isArray(res?.items) ? res.items : [],
      total: Number(res?.total || 0),
    };
  });
}

export async function fetchPackageDetailBySlug(slugOrId) {
  if (!slugOrId) return { ok: false, error: "Package identifier is required.", data: null };
  const key = normalizeQueryKey("package_detail", { id: String(slugOrId) });
  return cachedFetch(key, async () => getPackage(slugOrId));
}

export async function fetchPackageDepartures(packageId) {
  if (!packageId) return { ok: true, data: [] };
  return runLiveCall(async () => {
    const res = await getDepartures(packageId);
    return Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
  });
}

export async function fetchDepartureAvailability(departureId) {
  if (!departureId) return { ok: false, error: "Departure ID is required.", data: null };
  return runLiveCall(() => getDepartureDetail(departureId));
}

export async function fetchAuthoritativePackageQuote(packageId, payload) {
  if (!packageId) return { ok: false, error: "Package ID is required.", data: null };
  return runLiveCall(() => getQuote(packageId, payload));
}

export async function submitPublicEnquiryLead(leadPayload, { packageId = null, departureId = null } = {}) {
  const res = await runLiveCall(() => createLead(leadPayload));
  if (res.ok && packageId) {
    recordPackageEvent(packageId, {
      event_type: "ENQUIRY",
      departure_id: departureId || null,
    });
  }
  return res;
}

export async function submitAuthenticatedBooking(bookingPayload) {
  return runLiveCall(() => createBooking(bookingPayload));
}
