import { DEFAULT_PLACES_ICON, PACKAGE_CATEGORY_CONFIG } from "../config/packageCategoryConfig";
import { formatDate, formatINR } from "../utils/formatter";

function normalizeToken(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[_\s&/]+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Resolve deduplicated canonical category IDs strictly from actual package
 * category, subcategory, tags, themes, suitable_for, region type, and live departures.
 * Never guesses category from the package title.
 */
export function resolvePackageCategories(pkg, deps = []) {
  if (!pkg) return [];

  const rawTokens = [
    pkg.category,
    pkg.subcategory,
    pkg.package_category?.slug,
    pkg.package_category?.name,
    pkg.region?.slug,
    ...(Array.isArray(pkg.tags) ? pkg.tags : []),
    ...(Array.isArray(pkg.themes) ? pkg.themes : []),
    ...(Array.isArray(pkg.suitable_for) ? pkg.suitable_for : []),
  ]
    .filter(Boolean)
    .map(normalizeToken);

  const matched = [];
  const seen = new Set();

  for (const [catId, cfg] of Object.entries(PACKAGE_CATEGORY_CONFIG)) {
    const aliasSet = new Set(cfg.aliases.map(normalizeToken));
    const isDirectMatch = rawTokens.some((token) => aliasSet.has(token));
    if (isDirectMatch && !seen.has(catId)) {
      seen.add(catId);
      matched.push(catId);
    }
  }

  if ((pkg.is_premium_group || (Array.isArray(deps) && deps.length > 0)) && !seen.has("group_tours")) {
    seen.add("group_tours");
    matched.push("group_tours");
  }

  return matched;
}

/**
 * Pick the most appropriate icon for "Places You'll Explore" from the
 * package's primary resolved category.
 */
export function resolvePlacesSectionIcon(pkg, deps = []) {
  const categories = resolvePackageCategories(pkg, deps);
  for (const catId of categories) {
    const icon = PACKAGE_CATEGORY_CONFIG[catId]?.placesIcon;
    if (icon) return icon;
  }
  return DEFAULT_PLACES_ICON;
}

function buildApiCardsForCategory(catId, pkg, deps) {
  const cards = [];

  // 1. Optional API-supplied category-specific metadata if present
  const apiMeta = pkg.category_details?.[catId];
  if (apiMeta && typeof apiMeta === "object") {
    for (const [key, val] of Object.entries(apiMeta)) {
      if (val && typeof val === "string") {
        cards.push({
          label: key.replace(/_/g, " "),
          value: val,
        });
      }
    }
  }

  // 2. Category-accurate, verified API fields only (never fabricated)
  if (catId === "group_tours" && Array.isArray(deps) && deps.length > 0) {
    const activeDeps = deps.filter((d) => d.status !== "SOLD_OUT" && (d.seats_left ?? 0) > 0);
    const nextDep = activeDeps[0] || deps[0];
    if (nextDep) {
      cards.push({
        label: "Next Scheduled Departure",
        value: `${formatDate(nextDep.start_date)} from ${nextDep.departure_city}`,
      });
      if (nextDep.tour_leader?.name) {
        cards.push({
          label: "Assigned Tour Leader",
          value: nextDep.tour_leader.name,
        });
      }
      const depPrice = nextDep.price || nextDep.early_bird_price || nextDep.price_override;
      if (depPrice) {
        cards.push({
          label: "Group Departure Rate",
          value: `${formatINR(depPrice)} / person`,
        });
      }
    }
    cards.push({
      label: "Available Departures",
      value: `${activeDeps.length} active batch${activeDeps.length === 1 ? "" : "es"}`,
    });
    return cards;
  }

  // Primary category description from MySQL `package_categories`
  if (
    pkg.package_category?.description &&
    (catId === "spiritual" ||
      catId === "honeymoon" ||
      catId === "family" ||
      catId === "adventure" ||
      catId === "international")
  ) {
    cards.push({
      label: "Category Focus",
      value: pkg.package_category.description,
    });
  }

  if (pkg.destination?.name) {
    cards.push({
      label: catId === "international" ? "Destination Country / Hub" : "Primary Destination",
      value: pkg.destination.description
        ? `${pkg.destination.name} — ${pkg.destination.description}`
        : pkg.destination.name,
    });
  }

  if (pkg.region?.name) {
    cards.push({
      label: "Travel Region",
      value: pkg.region.description
        ? `${pkg.region.name} — ${pkg.region.description}`
        : pkg.region.name,
    });
  }

  if (Array.isArray(pkg.themes) && pkg.themes.length > 0) {
    cards.push({
      label: "Experience Themes",
      value: pkg.themes.join(" · "),
    });
  }

  if (Array.isArray(pkg.suitable_for) && pkg.suitable_for.length > 0) {
    cards.push({
      label: "Ideal For",
      value: pkg.suitable_for.join(", "),
    });
  }

  if (catId === "international" && Array.isArray(pkg.departure_cities) && pkg.departure_cities.length > 0) {
    cards.push({
      label: "Departure Hubs",
      value: pkg.departure_cities.join(", "),
    });
  }

  return cards;
}

/**
 * Resolve deduplicated category-specific sections for a package.
 * Only sections that have verified API data are returned.
 */
export function resolveCategorySections(pkg, deps = []) {
  if (!pkg) return [];

  const categoryIds = resolvePackageCategories(pkg, deps);
  const sections = [];
  const seenSectionIds = new Set();

  for (const catId of categoryIds) {
    const cfg = PACKAGE_CATEGORY_CONFIG[catId];
    if (!cfg?.section || seenSectionIds.has(cfg.section.id)) continue;

    const cards = buildApiCardsForCategory(catId, pkg, deps);
    if (cards.length === 0) continue;

    seenSectionIds.add(cfg.section.id);
    sections.push({
      ...cfg.section,
      categoryId: catId,
      categoryLabel: cfg.label,
      cards,
    });
  }

  return sections;
}
