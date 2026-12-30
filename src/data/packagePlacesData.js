import { PACKAGE_FALLBACK_IMAGE, resolveImageUrl } from "../utils/helper";

function normalizePlace(place, index) {
  const rawImages = Array.isArray(place.images) ? place.images : [];
  const images = rawImages
    .map((item) => {
      if (typeof item === "string") {
        const url = resolveImageUrl(item);
        return url ? { url, caption: place.name || "" } : null;
      }
      if (item && typeof item === "object") {
        const url = resolveImageUrl(item.url || item.image_url || item.src);
        return url ? { url, caption: item.caption || place.name || "" } : null;
      }
      return null;
    })
    .filter(Boolean);

  return {
    id: place.id || `place-${index + 1}`,
    display_order: place.display_order ?? index + 1,
    name: place.name || "Featured Destination",
    location: place.location || "",
    short_description: place.short_description || place.description || "",
    description: place.description || place.short_description || "",
    significance: place.significance || "",
    additional_info: place.additional_info || null,
    images: images.length > 0 ? images : [{ url: PACKAGE_FALLBACK_IMAGE, caption: place.name || "" }],
  };
}

/**
 * Resolve structured `places` strictly from API/database-managed records:
 * 1. Use API-provided `pkg.places` when present and non-empty.
 * 2. Otherwise derive from the package's real API `destination` and `region` records.
 */
export function resolvePackagePlaces(pkg) {
  if (!pkg) return { places: [], source: "none" };

  if (Array.isArray(pkg.places) && pkg.places.length > 0) {
    const normalized = pkg.places
      .map((p, idx) => normalizePlace(p, idx))
      .sort((a, b) => a.display_order - b.display_order);
    return { places: normalized, source: "api" };
  }

  const derived = [];
  if (pkg.destination?.name) {
    const destImg = resolveImageUrl(pkg.destination.image_url);
    derived.push(
      normalizePlace(
        {
          id: `dest-${pkg.destination.id || pkg.destination.slug || "main"}`,
          display_order: 1,
          name: pkg.destination.name,
          location: pkg.region?.name ? `${pkg.destination.name}, ${pkg.region.name}` : pkg.destination.name,
          short_description: pkg.destination.description || pkg.summary || "",
          description: pkg.destination.description || pkg.description || pkg.summary || "",
          significance: pkg.destination.type ? `Featured ${pkg.destination.type} stop on this journey` : "",
          images: destImg ? [{ url: destImg, caption: pkg.destination.name }] : [],
        },
        0
      )
    );
  }

  if (pkg.region?.name && pkg.region.name !== pkg.destination?.name) {
    const regImg = resolveImageUrl(pkg.region.cover_image);
    derived.push(
      normalizePlace(
        {
          id: `region-${pkg.region.id || pkg.region.slug || "main"}`,
          display_order: 2,
          name: pkg.region.name,
          location: "Regional Trail",
          short_description: pkg.region.description || "",
          description: pkg.region.description || "",
          significance: "Broader cultural and scenic region explored in this itinerary",
          images: regImg ? [{ url: regImg, caption: pkg.region.name }] : [],
        },
        1
      )
    );
  }

  return { places: derived, source: "api_derived" };
}

/**
 * Resolve package-level gallery photography strictly from API/database-managed records.
 */
export function resolvePackageGallery(pkg) {
  if (!pkg) return [];
  const candidates = [
    pkg.cover_image ? { url: resolveImageUrl(pkg.cover_image), caption: `${pkg.title} — Cover View` } : null,
    ...(Array.isArray(pkg.images)
      ? pkg.images.map((img, i) => {
          const url = resolveImageUrl(typeof img === "string" ? img : img?.url);
          return url ? { url, caption: `${pkg.title} — View ${i + 1}` } : null;
        })
      : []),
    pkg.destination?.image_url
      ? { url: resolveImageUrl(pkg.destination.image_url), caption: pkg.destination.name || pkg.title }
      : null,
    pkg.region?.cover_image
      ? { url: resolveImageUrl(pkg.region.cover_image), caption: pkg.region.name || pkg.title }
      : null,
  ].filter((item) => item && item.url);

  const seen = new Set();
  const deduped = [];
  for (const item of candidates) {
    if (!seen.has(item.url)) {
      seen.add(item.url);
      deduped.push(item);
    }
  }
  return deduped;
}
