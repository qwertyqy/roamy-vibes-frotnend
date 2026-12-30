import { useState, useEffect } from "react";
import api from "../services/api";

// Global in-memory cache so it persists across renders and hovers
let cachedMenuData = null;
let pendingPromise = null;

export async function fetchMegaMenuTree() {
  if (cachedMenuData) return cachedMenuData;
  if (pendingPromise) return pendingPromise;

  pendingPromise = (async () => {
    try {
      // 1. Fetch root destinations (India, International, Cruises)
      const roots = await api.get("/destinations").then((r) => r.data);

      // 2. Fetch India detail and its zones
      const indiaDetail = await api.get("/destinations/india").then((r) => r.data);
      const zonePromises = (indiaDetail.children || []).map(async (zone) => {
        try {
          const zoneDetail = await api.get(`/destinations/${zone.slug}`).then((r) => r.data);
          return {
            name: zone.name,
            slug: zone.slug,
            path: `/destinations/india/${zone.slug}`,
            states: (zoneDetail.children || []).map((s) => ({
              name: s.name,
              slug: s.slug,
              path: `/destinations/india/${zone.slug}/${s.slug}`,
              packageCount: s.package_count || 0,
            })),
          };
        } catch {
          return {
            name: zone.name,
            slug: zone.slug,
            path: `/destinations/india/${zone.slug}`,
            states: [],
          };
        }
      });
      const indiaZones = await Promise.all(zonePromises);
      const ZONE_ORDER = [
        "north-india",
        "south-india",
        "west-india",
        "east-india",
        "north-east-india",
        "islands-india",
        "islands",
      ];
      const sortedIndiaZones = indiaZones.sort((a, b) => {
        const idxA = ZONE_ORDER.indexOf(a.slug);
        const idxB = ZONE_ORDER.indexOf(b.slug);
        return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
      });

      // 3. Fetch International detail and its regions
      const intlDetail = await api.get("/destinations/international").then((r) => r.data);
      const regionPromises = (intlDetail.children || []).map(async (reg) => {
        try {
          const regDetail = await api.get(`/destinations/${reg.slug}`).then((r) => r.data);
          return {
            name: reg.name,
            slug: reg.slug,
            path: `/destinations/international/${reg.slug}`,
            countries: (regDetail.children || []).map((c) => ({
              name: c.name,
              slug: c.slug,
              path: `/destinations/international/${reg.slug}/${c.slug}`,
              packageCount: c.package_count || 0,
            })),
          };
        } catch {
          return {
            name: reg.name,
            slug: reg.slug,
            path: `/destinations/international/${reg.slug}`,
            countries: [],
          };
        }
      });
      const intlRegionsList = await Promise.all(regionPromises);
      const intlRegionsMap = {};
      intlRegionsList.forEach((r) => {
        intlRegionsMap[r.slug] = r;
      });

      // 4. Assemble the required 9 columns (NO Honeymoon!):
      // India, Asia, Europe, Africa, America, Pacific, Island, Middle East, Cruises
      const columns = [
        {
          id: "india",
          title: "India",
          path: "/destinations/india",
          isIndia: true,
          zones: sortedIndiaZones,
        },
        {
          id: "asia",
          title: "Asia",
          path: intlRegionsMap["asia"]?.path || "/destinations/international/asia",
          items: intlRegionsMap["asia"]?.countries || [],
        },
        {
          id: "europe",
          title: "Europe",
          path: intlRegionsMap["europe-region"]?.path || "/destinations/international/europe-region",
          items: intlRegionsMap["europe-region"]?.countries || [],
        },
        {
          id: "africa",
          title: "Africa",
          path: intlRegionsMap["africa"]?.path || "/destinations/international/africa",
          items: intlRegionsMap["africa"]?.countries || [],
        },
        {
          id: "america",
          title: "America",
          path: intlRegionsMap["america"]?.path || "/destinations/international/america",
          items: intlRegionsMap["america"]?.countries || [],
        },
        {
          id: "pacific",
          title: "Pacific",
          path: intlRegionsMap["pacific"]?.path || "/destinations/international/pacific",
          items: intlRegionsMap["pacific"]?.countries || [],
        },
        {
          id: "island",
          title: "Island",
          path: intlRegionsMap["island-region"]?.path || "/destinations/international/island-region",
          items: intlRegionsMap["island-region"]?.countries || [],
        },
        {
          id: "middle-east",
          title: "Middle East",
          path: intlRegionsMap["middle-east"]?.path || "/destinations/international/middle-east",
          items: intlRegionsMap["middle-east"]?.countries || [],
        },
        {
          id: "cruises",
          title: "Cruises",
          path: "/destinations/cruises",
          isCruises: true,
          items: [],
        },
      ];

      cachedMenuData = {
        roots,
        columns,
        timestamp: Date.now(),
      };
      return cachedMenuData;
    } finally {
      pendingPromise = null;
    }
  })();

  return pendingPromise;
}

export default function useMegaMenuData() {
  const [data, setData] = useState(cachedMenuData);
  const [loading, setLoading] = useState(!cachedMenuData);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;
    if (!cachedMenuData) {
      setLoading(true);
      fetchMegaMenuTree()
        .then((res) => {
          if (mounted) {
            setData(res);
            setLoading(false);
          }
        })
        .catch((err) => {
          if (mounted) {
            setError(err);
            setLoading(false);
          }
        });
    } else {
      setData(cachedMenuData);
      setLoading(false);
    }
    return () => {
      mounted = false;
    };
  }, []);

  return { data, loading, error };
}
