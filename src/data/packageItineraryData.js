import { resolveImageUrl } from "../utils/helper";

function normalizeDay(item, idx) {
  return {
    day: item.day ?? idx + 1,
    title: item.title || `Day ${idx + 1}`,
    location: item.location || "",
    description: item.description || "",
    activities: Array.isArray(item.activities) ? item.activities.filter(Boolean) : [],
    places_visited: Array.isArray(item.places_visited) ? item.places_visited.filter(Boolean) : [],
    image: item.image ? resolveImageUrl(item.image) : null,
    meals: item.meals || "",
    accommodation: item.accommodation || "",
  };
}

/**
 * Resolve structured day-wise itinerary strictly from API/database `pkg.itinerary`.
 * Returns an empty array when the package has no persisted itinerary yet.
 */
export function resolvePackageItinerary(pkg) {
  if (!pkg || !Array.isArray(pkg.itinerary) || pkg.itinerary.length === 0) {
    return [];
  }

  return pkg.itinerary
    .map((item, idx) => normalizeDay(item, idx))
    .sort((a, b) => a.day - b.day);
}
