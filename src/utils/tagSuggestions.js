const TAG_RULES = [
  {
    slugs: ["honeymoon"],
    labelHints: ["honeymoon"],
    keywords: ["honeymoon", "couple", "romantic", "romance", "maldives", "mauritius", "santorini"],
  },
  {
    slugs: ["pilgrimage"],
    labelHints: ["pilgrimage", "spiritual"],
    keywords: [
      "spiritual", "temple", "pilgrim", "divine", "kashi", "varanasi",
      "tirupati", "rameshwaram", "vrindavan", "haridwar", "rishikesh",
      "shirdi", "darshan", "sacred", "ganga", "ghat",
    ],
  },
  {
    slugs: ["beach_island"],
    labelHints: ["beach", "island"],
    keywords: ["beach", "island", "coast", "goa", "andaman", "maldives", "bali", "phuket", "atoll", "lagoon", "sea"],
  },
  {
    slugs: ["hill_station"],
    labelHints: ["hill station", "hill"],
    keywords: [
      "hill", "mountain", "valley", "snow", "manali", "shimla", "munnar",
      "ooty", "coorg", "kodaikanal", "darjeeling", "mussoorie", "nainital",
      "ladakh", "kashmir",
    ],
  },
  {
    slugs: ["adventure"],
    labelHints: ["adventure"],
    keywords: ["adventure", "trek", "rafting", "safari", "camp", "bike", "ladakh", "expedition", "thrill", "desert"],
  },
  {
    slugs: ["family"],
    labelHints: ["family"],
    keywords: ["family", "families", "kids", "children", "theme park", "resort"],
  },
  {
    slugs: ["kids_friendly"],
    labelHints: ["kids friendly", "kids"],
    keywords: ["kids", "children", "family", "disney", "park"],
  },
  {
    slugs: ["seniors"],
    labelHints: ["seniors", "senior"],
    keywords: ["senior", "seniors", "elder", "relaxed", "spiritual", "temple", "pilgrim", "comfortable"],
  },
  {
    slugs: ["students"],
    labelHints: ["students", "friends"],
    keywords: ["student", "students", "friends", "squad", "backpack", "budget", "college", "party"],
  },
  {
    slugs: ["women_only"],
    labelHints: ["women only", "women"],
    keywords: ["women", "ladies", "girls", "female"],
  },
  {
    slugs: ["solo_friendly"],
    labelHints: ["solo friendly", "solo"],
    keywords: ["solo", "single", "backpack"],
  },
  {
    slugs: ["luxury"],
    labelHints: ["luxury"],
    keywords: ["luxury", "5-star", "five star", "villa", "yacht", "private", "cruise"],
    numericMatch: ({ price }) => price >= 40000,
  },
  {
    slugs: ["premium"],
    labelHints: ["premium"],
    keywords: ["premium", "luxury", "boutique", "resort"],
    numericMatch: ({ price }) => price >= 30000,
  },
  {
    slugs: ["budget_pick"],
    labelHints: ["budget pick", "budget"],
    keywords: ["budget", "affordable", "economy", "pocket"],
    numericMatch: ({ price }) => price > 0 && price <= 10000,
  },
  {
    slugs: ["weekend_getaway"],
    labelHints: ["weekend getaway", "weekend"],
    keywords: ["weekend", "quick escape", "short trip"],
    numericMatch: ({ days }) => days >= 1 && days <= 3,
  },
];

function matchesKeyword(text, keyword) {
  if (!text || !keyword) return false;
  if (keyword.includes(" ") || keyword.includes("-")) {
    return text.includes(keyword);
  }
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}`, "i").test(text);
}

/**
 * Rule-based smart tag suggestions filtered strictly to active DB tags.
 */
export function suggestTagsForTrip({
  title = "",
  shortSummary = "",
  description = "",
  destination = "",
  region = "",
  category = "",
  travelThemes = "",
  suitableFor = "",
  days = 0,
  price = 0,
  priceInr,
  availableTags = [],
  selectedTagIdsOrSlugs = [],
} = {}) {
  if (!Array.isArray(availableTags) || availableTags.length === 0) {
    return [];
  }

  const themesText = Array.isArray(travelThemes) ? travelThemes.join(" ") : travelThemes;
  const suitableText = Array.isArray(suitableFor) ? suitableFor.join(" ") : suitableFor;

  const text = [title, shortSummary, description, destination, region, category, themesText, suitableText]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const numDays = Number(days) || 0;
  const numPrice = Number(priceInr ?? price) || 0;

  const selectedSet = new Set(
    (Array.isArray(selectedTagIdsOrSlugs) ? selectedTagIdsOrSlugs : [])
      .map((val) => String(val).trim().toLowerCase())
      .filter(Boolean)
  );

  const scored = [];

  for (const tag of availableTags) {
    if (!tag || tag.active === false) continue;

    const idKey = tag.id != null ? String(tag.id).toLowerCase() : "";
    const slugKey = String(tag.slug || "").trim().toLowerCase();
    const labelEn = String(tag.labels?.en || "").trim().toLowerCase();

    if ((idKey && selectedSet.has(idKey)) || (slugKey && selectedSet.has(slugKey))) {
      continue;
    }

    const rule = TAG_RULES.find(
      (r) =>
        r.slugs.includes(slugKey) ||
        r.labelHints.some((hint) => labelEn.includes(hint) || slugKey.includes(hint.replace(/\s+/g, "_")))
    );

    if (!rule) continue;

    let score = 0;
    if (text) {
      for (const kw of rule.keywords) {
        if (matchesKeyword(text, kw)) {
          score += 1;
        }
      }
    }
    if (typeof rule.numericMatch === "function" && rule.numericMatch({ days: numDays, price: numPrice })) {
      score += 2;
    }

    if (score > 0) {
      scored.push({ tag, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (a.tag.sort_order || 0) - (b.tag.sort_order || 0);
  });

  return scored.slice(0, 5).map((item) => item.tag);
}

