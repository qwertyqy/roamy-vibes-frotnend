import { useState, useEffect } from "react";
import api from "../services/api";

// Global in-memory cache so fetching only happens once
let cachedIndiaStates = null;
let pendingIndiaPromise = null;

export async function fetchIndiaMapStates() {
  if (cachedIndiaStates) return cachedIndiaStates;
  if (pendingIndiaPromise) return pendingIndiaPromise;

  pendingIndiaPromise = (async () => {
    try {
      const india = await api.get("/destinations/india").then((r) => r.data);
      const zones = india.children || [];

      const zoneDetails = await Promise.all(
        zones.map((z) =>
          api
            .get(`/destinations/${z.slug}`)
            .then((r) => r.data)
            .catch(() => ({ slug: z.slug, name: z.name, children: [] }))
        )
      );

      const statesMap = {};
      zoneDetails.forEach((zone) => {
        (zone.children || []).forEach((st) => {
          statesMap[st.slug] = {
            id: st.id,
            name: st.name,
            slug: st.slug,
            zoneSlug: zone.slug,
            zoneName: zone.name,
            path: `/destinations/india/${zone.slug}/${st.slug}`,
            package_count: st.package_count || 0,
            min_price: st.min_price || null,
            hasPackages: (st.package_count || 0) > 0,
          };
        });
      });

      cachedIndiaStates = statesMap;
      return statesMap;
    } catch (err) {
      console.error("Failed to fetch India map states:", err);
      return cachedIndiaStates || {};
    } finally {
      pendingIndiaPromise = null;
    }
  })();

  return pendingIndiaPromise;
}

export default function useIndiaMapData() {
  const [states, setStates] = useState(cachedIndiaStates || {});
  const [loading, setLoading] = useState(!cachedIndiaStates);

  useEffect(() => {
    if (cachedIndiaStates) {
      setStates(cachedIndiaStates);
      setLoading(false);
      return;
    }

    let isMounted = true;
    fetchIndiaMapStates().then((data) => {
      if (isMounted) {
        setStates(data);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  return { states, loading };
}
