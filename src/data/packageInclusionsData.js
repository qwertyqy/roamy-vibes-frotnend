/**
 * Package-specific structured inclusions and exclusions mock data
 * used when the backend API returns empty `inclusions` / `exclusions` arrays.
 */
export const PACKAGE_INCLUSIONS_MOCK = {
  "madurai-temple-heritage-tour": {
    inclusions: [
      {
        title: "Heritage Boutique Stay",
        description: "1 night accommodation in a centrally located heritage hotel near Meenakshi Temple.",
      },
      {
        title: "Daily South Indian Breakfast",
        description: "Freshly prepared traditional breakfast and filter coffee at your hotel.",
      },
      {
        title: "Private AC Transfers & Sightseeing",
        description: "Dedicated chauffeur-driven vehicle for station/airport pickup, palace visit, and drop-off.",
      },
      {
        title: "Guided Temple Heritage Walk",
        description: "Local cultural specialist guiding you through Meenakshi Amman Temple & old bazaar lanes.",
      },
      {
        title: "24/7 On-Trip Travel Assistance",
        description: "Dedicated Roamy Vibes concierge support throughout your Madurai journey.",
      },
    ],
    exclusions: [
      {
        title: "Special Darshan & Archana Tickets",
        description: "Priority temple entry passes or private pooja offerings payable directly at the counter.",
      },
      {
        title: "Airfare & Train Tickets",
        description: "Intercity flights or rail travel to and from Madurai unless added separately.",
      },
      {
        title: "Lunches & Additional Meals",
        description: "Meals other than those explicitly listed in the itinerary.",
      },
      {
        title: "Personal & Camera Expenses",
        description: "Temple photography fees, laundry, tips, and souvenir shopping.",
      },
    ],
  },
  "kashi-spiritual-journey": {
    inclusions: [
      {
        title: "Riverside Hotel Accommodation",
        description: "2 nights stay with easy access to Varanasi's southern ghats.",
      },
      {
        title: "Breakfast & Sattvic Dinners",
        description: "Daily breakfast and curated evening meals.",
      },
      {
        title: "Private Sunrise & Aarti Boat Rides",
        description: "Reserved boat excursions on the Ganges for Subah-e-Banaras and Dashashwamedh Aarti.",
      },
      {
        title: "Sarnath Excursion & Local Transfers",
        description: "AC private vehicle for Kashi Vishwanath corridor drop and Sarnath sightseeing.",
      },
    ],
    exclusions: [
      {
        title: "VIP Sugam Darshan Passes",
        description: "Optional priority temple darshan tickets if opted on-site.",
      },
      {
        title: "Flights & Rail Transfers",
        description: "Travel to and from Varanasi Junction / Lal Bahadur Shastri Airport.",
      },
      {
        title: "Monument Entry & Personal Expenses",
        description: "Sarnath museum tickets, gratuities, and personal purchases.",
      },
    ],
  },
  "rishikesh-divine-escape": {
    inclusions: [
      {
        title: "Ganges-View Wellness Retreat",
        description: "Stay in a serene Himalayan foothills retreat with morning yoga deck access.",
      },
      {
        title: "Daily Sattvic Meals",
        description: "Wholesome vegetarian breakfast and dinner.",
      },
      {
        title: "Guided Yoga & Sound Healing",
        description: "Morning Hatha yoga and evening Ganga Aarti coordination at Triveni Ghat.",
      },
    ],
    exclusions: [
      {
        title: "Adventure Add-Ons",
        description: "River rafting or bungee activities not part of the spiritual retreat itinerary.",
      },
      {
        title: "Intercity Transportation",
        description: "Flights or trains to Dehradun / Haridwar.",
      },
      {
        title: "Personal Spa & Cafe Bills",
        description: "Optional Ayurvedic therapies and personal expenses.",
      },
    ],
  },
};

function normalizeItem(item) {
  if (!item) return null;
  if (typeof item === "string") {
    return { title: item, description: "" };
  }
  if (typeof item === "object") {
    const title = item.title || item.name || item.label || "";
    if (!title) return null;
    return {
      title,
      description: item.description || item.details || "",
    };
  }
  return null;
}

/**
 * Resolve package-specific inclusions & exclusions:
 * 1. Prefer API-provided `pkg.inclusions` / `pkg.exclusions` when non-empty.
 * 2. Fall back to `PACKAGE_INCLUSIONS_MOCK[pkg.slug]` when available.
 */
export function resolvePackageInclusions(pkg) {
  if (!pkg) return { inclusions: [], exclusions: [] };

  const apiInc = Array.isArray(pkg.inclusions) ? pkg.inclusions.map(normalizeItem).filter(Boolean) : [];
  const apiExc = Array.isArray(pkg.exclusions) ? pkg.exclusions.map(normalizeItem).filter(Boolean) : [];
  const mock = PACKAGE_INCLUSIONS_MOCK[pkg.slug];

  return {
    inclusions: apiInc.length > 0 ? apiInc : (mock?.inclusions || []).map(normalizeItem).filter(Boolean),
    exclusions: apiExc.length > 0 ? apiExc : (mock?.exclusions || []).map(normalizeItem).filter(Boolean),
  };
}
