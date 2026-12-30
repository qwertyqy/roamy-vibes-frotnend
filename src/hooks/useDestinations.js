import { useCallback, useEffect, useRef, useState } from "react";
import { listDestinations, searchDestinations, getDestination } from "../services/package.service";
import { errorMessage } from "../services/api";

/**
 * Reusable hook for fetching, searching, and caching destination data.
 *
 * API surface:
 *   roots          – top-level destinations (India, International, Cruises)
 *   current        – destination detail for currently viewed slug (null at root)
 *   children       – children of current node
 *   breadcrumbs    – from root down to current node
 *   loading        – whether a fetch is in-flight
 *   error          – last error message, or ""
 *   isNotFound     – true when target slug does not exist (404)
 *   navigateTo     – (slug | null) → drill into a child or back to root
 *   fetchDetail    – (slug) → returns detail object or null
 *   search         – (query) → returns array of matching destinations
 *   resolvePath    – (slug) → returns canonical path e.g. "/destinations/india/south-india"
 *   refresh        – re-fetch current level
 */
export default function useDestinations() {
  const cache = useRef({}); // slug → { detail, children, ts }
  const searchCache = useRef({}); // query → { results, ts }
  const [roots, setRoots] = useState([]);
  const [current, setCurrent] = useState(null); // null = root level
  const [children, setChildren] = useState([]);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isNotFound, setIsNotFound] = useState(false);

  // ── helpers ──────────────────────────────────────────
  const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  const isFresh = (key, store = cache) => {
    const entry = store.current[key];
    return entry && Date.now() - entry.ts < CACHE_TTL;
  };

  // Fetch root-level destinations (parent=null)
  const fetchRoots = useCallback(async () => {
    if (isFresh("__roots__")) {
      const data = cache.current["__roots__"].data;
      setRoots(data);
      return data;
    }
    try {
      const data = await listDestinations();
      cache.current["__roots__"] = { data, ts: Date.now() };
      setRoots(data);
      return data;
    } catch (e) {
      setError(errorMessage(e));
      return [];
    }
  }, []);

  // Fetch detail for a specific slug (includes breadcrumbs + children)
  const fetchDetail = useCallback(async (slug) => {
    if (isFresh(slug)) {
      return cache.current[slug].data;
    }
    try {
      const data = await getDestination(slug);
      cache.current[slug] = { data, ts: Date.now() };
      return data;
    } catch (e) {
      const is404 = e?.response?.status === 404;
      return { _error: true, is404, message: errorMessage(e) };
    }
  }, []);

  // Search destinations with debounce/caching support
  const search = useCallback(async (query) => {
    const q = (query || "").trim();
    if (!q) return [];
    if (isFresh(q.toLowerCase(), searchCache)) {
      return searchCache.current[q.toLowerCase()].data;
    }
    try {
      const results = await searchDestinations(q);
      searchCache.current[q.toLowerCase()] = { data: results, ts: Date.now() };
      return results;
    } catch (e) {
      return [];
    }
  }, []);

  // Resolve a slug into its canonical clean path
  const resolvePath = useCallback(
    async (slug) => {
      if (!slug) return "/destinations";
      const detail = await fetchDetail(slug);
      if (!detail || detail._error) return null;
      const crumbs = detail.breadcrumbs || [];
      const segments = [...crumbs.map((c) => c.slug), detail.slug];
      return `/destinations/${segments.join("/")}`;
    },
    [fetchDetail]
  );

  // ── navigateTo ──────────────────────────────────────
  const navigateTo = useCallback(
    async (slug) => {
      setLoading(true);
      setError("");
      setIsNotFound(false);

      if (!slug) {
        // Go back to root
        const rootData = await fetchRoots();
        setCurrent(null);
        setChildren(rootData);
        setBreadcrumbs([]);
        setLoading(false);
        setIsNotFound(false);
        return { destination: null, children: rootData, notFound: false };
      }

      const detail = await fetchDetail(slug);
      if (!detail || detail._error) {
        setLoading(false);
        setCurrent(null);
        setChildren([]);
        setBreadcrumbs([]);
        setIsNotFound(true);
        setError(detail?.message || "Destination not found");
        return { destination: null, children: [], notFound: true };
      }

      setCurrent(detail);
      setChildren(detail.children || []);
      setBreadcrumbs(detail.breadcrumbs || []);
      setLoading(false);
      setIsNotFound(false);
      return { destination: detail, children: detail.children || [], notFound: false };
    },
    [fetchRoots, fetchDetail]
  );

  // ── refresh ─────────────────────────────────────────
  const refresh = useCallback(() => {
    if (current?.slug) {
      delete cache.current[current.slug];
      navigateTo(current.slug);
    } else {
      delete cache.current["__roots__"];
      navigateTo(null);
    }
  }, [current, navigateTo]);

  // Initial load: populate roots
  useEffect(() => {
    fetchRoots();
  }, [fetchRoots]);

  return {
    roots,
    current,
    children,
    breadcrumbs,
    loading,
    error,
    isNotFound,
    navigateTo,
    fetchDetail,
    search,
    resolvePath,
    refresh,
  };
}
