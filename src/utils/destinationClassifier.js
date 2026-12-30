/**
 * Dynamic destination catalogue indexing, classification (Domestic vs International),
 * autocomplete search, and Surprise Me selection derived strictly from the backend
 * destination hierarchy (parent_id, type, slug, status, is_coming_soon).
 */

const normalizeText = (val) =>
  String(val || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const stripParenthetical = (val) =>
  normalizeText(val).replace(/\s*\([^)]*\)\s*/g, " ").trim();

const extractParentheticalCountry = (name) => {
  const match = String(name || "").match(/\(([^)]+)\)/);
  return match ? match[1].trim() : "";
};

const isEligibleDestination = (d) =>
  Boolean(d) &&
  d.is_active !== false &&
  String(d.status || "ACTIVE").toUpperCase() !== "INACTIVE" &&
  !d.is_coming_soon;

/**
 * Build an indexed lookup structure from the flat `/destinations?all=true` list.
 */
export function buildDestinationIndex(destinations = []) {
  const allList = Array.isArray(destinations) ? destinations : [];
  const activeList = allList.filter(isEligibleDestination);

  const byId = new Map();
  const bySlug = new Map();
  const byNameLower = new Map();
  const byShortNameLower = new Map();

  for (const d of allList) {
    if (!d || d.id == null) continue;
    byId.set(d.id, d);
    if (d.slug) bySlug.set(normalizeText(d.slug), d);
    if (d.name) {
      byNameLower.set(normalizeText(d.name), d);
      const shortName = stripParenthetical(d.name);
      if (shortName && !byShortNameLower.has(shortName)) {
        byShortNameLower.set(shortName, d);
      }
    }
  }

  const getAncestors = (dest) => {
    const chain = [];
    const seen = new Set();
    let curr = dest;
    while (curr && curr.id != null && !seen.has(curr.id)) {
      seen.add(curr.id);
      chain.push(curr);
      curr = curr.parent_id != null ? byId.get(curr.parent_id) : null;
    }
    return chain;
  };

  const resolveMeta = (dest) => {
    if (!dest) {
      return { kind: "", country: "", parentLabel: "", isIndiaDescendant: false };
    }
    const chain = getAncestors(dest);
    const isIndiaDescendant = chain.some(
      (node) => normalizeText(node.slug) === "india" || normalizeText(node.name) === "india"
    );

    if (isIndiaDescendant) {
      const parent = dest.parent_id != null ? byId.get(dest.parent_id) : null;
      return {
        kind: "domestic",
        country: "India",
        parentLabel: parent ? parent.name : "India",
        isIndiaDescendant: true,
      };
    }

    const countryNode = chain.find((node) => normalizeText(node.type) === "country");
    let country = "";
    if (countryNode) {
      country = extractParentheticalCountry(countryNode.name) || countryNode.name;
    } else {
      const regionNode = chain.find(
        (node) =>
          normalizeText(node.type) === "region" &&
          normalizeText(node.slug) !== "international"
      );
      country = regionNode ? regionNode.name : "International";
    }

    const parent = dest.parent_id != null ? byId.get(dest.parent_id) : null;
    return {
      kind: "international",
      country,
      parentLabel: parent ? parent.name : country,
      isIndiaDescendant: false,
    };
  };

  return {
    allList,
    activeList,
    byId,
    bySlug,
    byNameLower,
    byShortNameLower,
    getAncestors,
    resolveMeta,
  };
}

/**
 * Resolve and classify a destination object or user query string against the catalogue index.
 * Returns { matched, destination, kind, country, parentLabel }.
 */
export function classifyDestination(destOrQuery, index) {
  if (!index || !index.allList || index.allList.length === 0) {
    return { matched: false, destination: null, kind: "", country: "", parentLabel: "" };
  }

  let matchedDest = null;

  if (destOrQuery && typeof destOrQuery === "object") {
    matchedDest = index.byId.get(destOrQuery.id) || destOrQuery;
  } else {
    const q = normalizeText(destOrQuery);
    if (!q) {
      return { matched: false, destination: null, kind: "", country: "", parentLabel: "" };
    }

    matchedDest =
      index.byNameLower.get(q) ||
      index.bySlug.get(q) ||
      index.byShortNameLower.get(q) ||
      null;

    // Fallback: unambiguous word/alias match against active destinations (e.g., "Kashmir" -> "Jammu & Kashmir")
    if (!matchedDest && q.length >= 3) {
      const wordRegex = new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      const candidates = index.activeList.filter(
        (d) =>
          wordRegex.test(d.name || "") ||
          normalizeText(d.slug) === q ||
          normalizeText(d.slug).split("-").includes(q)
      );
      if (candidates.length === 1) {
        matchedDest = candidates[0];
      } else if (candidates.length > 1) {
        // Prefer country/state over zone/city when multiple share the token
        const priority = { country: 1, state: 2, region: 3, city: 4, zone: 5 };
        candidates.sort((a, b) => (priority[a.type] || 9) - (priority[b.type] || 9));
        matchedDest = candidates[0];
      }
    }
  }

  if (!matchedDest || !isEligibleDestination(matchedDest)) {
    return { matched: false, destination: null, kind: "", country: "", parentLabel: "" };
  }

  const meta = index.resolveMeta(matchedDest);
  return {
    matched: true,
    destination: matchedDest,
    kind: meta.kind,
    country: meta.country,
    parentLabel: meta.parentLabel,
  };
}

/**
 * Search active catalogue destinations for the autocomplete dropdown.
 */
export function searchCatalogueDestinations(query, index, limit = 8) {
  if (!index || !index.activeList) return [];
  const q = normalizeText(query);

  const typeRank = { city: 1, state: 2, country: 3, region: 4, zone: 5 };

  const scored = [];
  for (const d of index.activeList) {
    // Skip top-level container "International" unless explicitly searched
    if (normalizeText(d.slug) === "international" && !q.startsWith("inter")) continue;

    const nameNorm = normalizeText(d.name);
    const shortNorm = stripParenthetical(d.name);
    const slugNorm = normalizeText(d.slug);

    let score = 0;
    if (!q) {
      // Default suggestions: prioritize destinations with packages
      score = (d.package_count || 0) * 10 + (10 - (typeRank[d.type] || 5));
    } else if (nameNorm === q || shortNorm === q || slugNorm === q) {
      score = 1000;
    } else if (nameNorm.startsWith(q) || shortNorm.startsWith(q)) {
      score = 800;
    } else if (nameNorm.includes(q) || slugNorm.includes(q)) {
      score = 500;
    } else {
      continue;
    }

    const meta = index.resolveMeta(d);
    scored.push({
      ...d,
      kind: meta.kind,
      country: meta.country,
      parentLabel: meta.parentLabel,
      _score: score + (d.package_count > 0 ? 25 : 0),
    });
  }

  scored.sort((a, b) => b._score - a._score || (a.sort_order || 0) - (b.sort_order || 0));
  return scored.slice(0, limit);
}

/**
 * Pick a random eligible destination from the live catalogue for "Surprise Me".
 * Excludes root "India" / "International" containers and optionally the currently selected ID.
 */
export function pickSurpriseDestination(index, excludeId = null) {
  if (!index || !index.activeList || index.activeList.length === 0) return null;

  const eligibleTypes = new Set(["country", "state", "city"]);
  let pool = index.activeList.filter(
    (d) =>
      eligibleTypes.has(normalizeText(d.type)) &&
      normalizeText(d.slug) !== "india" &&
      d.id !== excludeId
  );

  // Prefer destinations that actually have packages so recommendations are rich
  const withPackages = pool.filter((d) => (d.package_count || 0) > 0);
  if (withPackages.length >= 3) {
    pool = withPackages;
  }

  if (pool.length === 0) {
    pool = index.activeList.filter(
      (d) => normalizeText(d.slug) !== "india" && normalizeText(d.slug) !== "international"
    );
  }
  if (pool.length === 0) return null;

  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const meta = index.resolveMeta(chosen);
  return {
    matched: true,
    destination: chosen,
    kind: meta.kind,
    country: meta.country,
    parentLabel: meta.parentLabel,
  };
}
