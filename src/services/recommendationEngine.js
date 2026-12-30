/**
 * Phase 3C Smart Travel Recommendation & Package Comparison Engine.
 * Operates exclusively on real active/published catalog data from travelCatalogService.
 * Strictly distinguishes per-person base pricing from multi-traveller estimates,
 * never fabricates prices, discounts, taxes, availability, or departure dates,
 * and returns structured data reusable across Text Fallback, Voice UI, and Callzen.
 */

import { formatINR } from "../utils/formatter.js";

const PURPOSE_TO_CATEGORY = {
  honeymoon: "couple",
  "family vacation": "family",
  "friends trip": "friends",
  "spiritual trip": "spiritual",
  "adventure trip": "domestic",
};

const PURPOSE_THEME_HINTS = {
  honeymoon: ["honeymoon", "romantic", "couple", "romance", "beach", "luxury", "maldives", "bali", "kerala", "goa"],
  "family vacation": ["family", "kids", "kerala", "goa", "jaipur", "rajasthan", "dubai", "bali", "europe"],
  "friends trip": ["friends", "goa", "bali", "squad", "adventure", "beach", "nightlife"],
  "spiritual trip": ["spiritual", "temple", "divine", "madurai", "varanasi", "kashi", "rishikesh", "vrindavan", "tirupati", "rameswaram"],
  "adventure trip": ["adventure", "ladakh", "leh", "manali", "himachal", "trek", "mountain", "hills"],
  "group tour": ["group", "departure", "guided"],
};

const EXPERIENCE_KEYWORDS = {
  Beaches: ["beach", "beaches", "island", "coastal", "sea", "maldives", "goa", "bali"],
  Mountains: ["mountain", "mountains", "hill", "hills", "ladakh", "manali", "kashmir", "himachal", "peak"],
  Adventure: ["adventure", "trek", "safari", "ladakh", "rafting", "biking"],
  Nature: ["nature", "wildlife", "backwater", "kerala", "valley", "tea", "forest"],
  Heritage: ["heritage", "culture", "temple", "fort", "palace", "jaipur", "udaipur", "madurai"],
  Spiritual: ["spiritual", "temple", "ghat", "divine", "varanasi", "kashi", "rishikesh", "vrindavan"],
  Luxury: ["luxury", "wellness", "spa", "resort", "villa", "5 star", "boutique"],
  Relaxation: ["relax", "leisure", "retreat", "wellness", "spa", "serene", "resort"],
};

function getDestinationRootSlug(destNode, allDestinations = []) {
  if (!destNode) return null;
  const byId = new Map(allDestinations.map((d) => [d.id, d]));
  let cursor = destNode;
  let guard = 0;
  while (cursor && guard < 8) {
    if (cursor.slug === "india" || cursor.slug === "international" || cursor.slug === "cruises") {
      return cursor.slug;
    }
    cursor = cursor.parent_id ? byId.get(cursor.parent_id) : null;
    guard += 1;
  }
  return null;
}

export function computeBudgetProfile(tripContext = {}) {
  const adults = tripContext.adultsCount || (tripContext.travelGroup === "Couple" ? 2 : tripContext.travelGroup === "Solo" ? 1 : null);
  const children = tripContext.childrenCount || 0;
  const totalTravellers = tripContext.travellersCount || (adults ? adults + children : tripContext.travelGroup === "Couple" ? 2 : 1);
  const statedPaise = tripContext.budgetPaise || null;
  const scope = tripContext.budgetScope || "per_person";

  const perPersonBudgetPaise =
    statedPaise && scope === "total" && totalTravellers > 1
      ? Math.floor(statedPaise / totalTravellers)
      : statedPaise;

  return {
    statedBudgetPaise: statedPaise,
    statedBudgetLabel: tripContext.travelBudget || null,
    budgetScope: scope,
    totalTravellers,
    adultsCount: adults || totalTravellers,
    childrenCount: children,
    perPersonBudgetPaise,
  };
}

export function scoreAndRankDestinations(allDestinations = [], tripContext = {}) {
  const active = allDestinations.filter(
    (d) => d && d.is_active !== false && d.status !== "INACTIVE" && d.slug !== "india" && d.slug !== "international" && d.slug !== "cruises"
  );

  const purpose = (tripContext.tripType || "").toLowerCase();
  const destPref = (tripContext.destinationPreference || "").toLowerCase();
  const prefName = (tripContext.preferredDestination?.name || "").toLowerCase();
  const prefSlug = (tripContext.preferredDestination?.slug || "").toLowerCase();
  const budgetProfile = computeBudgetProfile(tripContext);
  const hints = PURPOSE_THEME_HINTS[purpose] || [];
  const expTerms = (tripContext.preferredExperiences || []).flatMap(
    (exp) => EXPERIENCE_KEYWORDS[exp] || [exp.toLowerCase()]
  );

  const scored = active.map((dest) => {
    let score = 0;
    const reasons = [];
    const rootSlug = getDestinationRootSlug(dest, allDestinations);
    const haystack = `${dest.name || ""} ${dest.slug || ""} ${dest.description || ""}`.toLowerCase();

    if (destPref === "india") {
      if (rootSlug === "india") {
        score += 30;
        reasons.push("Located in India");
      } else {
        score -= 25;
      }
    } else if (destPref === "international") {
      if (rootSlug === "international") {
        score += 30;
        reasons.push("International destination");
      } else {
        score -= 25;
      }
    }

    if (prefSlug && dest.slug === prefSlug) {
      score += 45;
      reasons.push("Matches your chosen destination");
    } else if (prefName && prefName !== "suggested options" && prefName !== "flexible" && haystack.includes(prefName.split("(")[0].trim())) {
      score += 35;
      reasons.push(`Matches "${tripContext.preferredDestination.name}"`);
    }

    if ((dest.package_count || 0) > 0) {
      score += Math.min(20, 10 + dest.package_count * 2);
      reasons.push(`${dest.package_count} active package${dest.package_count === 1 ? "" : "s"}`);
    }

    if (hints.some((t) => haystack.includes(t))) {
      score += 22;
      if (tripContext.tripType) reasons.push(`Popular for ${tripContext.tripType}`);
    }

    if (expTerms.some((t) => haystack.includes(t))) {
      score += 12;
      reasons.push("Fits your travel interests");
    }

    if (budgetProfile.perPersonBudgetPaise && dest.min_price) {
      if (dest.min_price <= budgetProfile.perPersonBudgetPaise) {
        score += 14;
        reasons.push(`Starting from ${formatINR(dest.min_price)}/person`);
      } else if (dest.min_price <= budgetProfile.perPersonBudgetPaise * 1.2) {
        score += 4;
      } else {
        score -= 8;
      }
    }

    return {
      ...dest,
      rootSlug,
      matchScore: score,
      matchReasons: reasons,
      routePath: `/destinations/${dest.slug}`,
      relevantCategory: PURPOSE_TO_CATEGORY[purpose] || (rootSlug === "international" ? "international" : "domestic"),
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore || (b.package_count || 0) - (a.package_count || 0));

  const primary = scored.filter((d) => d.matchScore >= 25 && (destPref === "" || destPref === "not decided" || d.rootSlug === destPref));
  const alternatives = scored.filter((d) => !primary.includes(d) && (d.package_count || 0) > 0);

  return {
    matchedDestinations: (primary.length > 0 ? primary : scored.filter((d) => (d.package_count || 0) > 0)).slice(0, 4),
    alternativeDestinations: alternatives.slice(0, 3),
  };
}

export function scoreAndRankPackages(allPackages = [], tripContext = {}, allDestinations = [], options = {}) {
  const published = allPackages.filter((pkg) => pkg && (!pkg.status || pkg.status === "PUBLISHED"));
  const purpose = (tripContext.tripType || "").toLowerCase();
  const targetCategory = PURPOSE_TO_CATEGORY[purpose] || null;
  const destPref = (tripContext.destinationPreference || "").toLowerCase();
  const prefSlug = (tripContext.preferredDestination?.slug || "").toLowerCase();
  const prefName = (tripContext.preferredDestination?.name || "").split("(")[0].trim().toLowerCase();
  const targetDays = tripContext.durationDays || null;
  const exps = tripContext.preferredExperiences || [];
  const reqs = (tripContext.customerRequirements || "").trim().toLowerCase();
  const sortMode = options.sortMode || "recommended";
  const budgetProfile = computeBudgetProfile(tripContext);

  const destById = new Map(allDestinations.map((d) => [d.id, d]));

  const evaluated = published.map((pkg) => {
    let score = 0;
    const matchReasons = [];
    const mismatchNotes = [];

    const pkgCat = (pkg.category || pkg.package_category?.slug || "").toLowerCase();
    const pkgDestNode = pkg.destination || (pkg.destination_id ? destById.get(pkg.destination_id) : null);
    const pkgRootSlug = getDestinationRootSlug(pkgDestNode, allDestinations) ||
      (pkgCat === "international" ? "international" : pkgCat === "domestic" || pkgCat === "spiritual" ? "india" : null);

    const haystack = [
      pkg.title,
      pkg.summary,
      pkg.description,
      pkgDestNode?.name,
      pkg.region?.name,
      ...(pkg.themes || []),
      ...(pkg.highlights || []),
      ...(pkg.suitable_for || []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    // 1. Category / Purpose alignment (0 - 35 pts)
    let categoryMatched = false;
    if (targetCategory) {
      if (pkgCat === targetCategory) {
        score += 35;
        categoryMatched = true;
        matchReasons.push(`Matches ${tripContext.tripType}`);
      } else if (
        purpose === "honeymoon" &&
        ((pkg.suitable_for || []).some((s) => String(s).toLowerCase().includes("couple")) || haystack.includes("honeymoon"))
      ) {
        score += 24;
        categoryMatched = true;
        matchReasons.push("Suitable for couples");
      } else if (purpose === "adventure trip" && (pkg.themes || []).includes("adventure")) {
        score += 28;
        categoryMatched = true;
        matchReasons.push("Adventure itinerary");
      }
    } else if (destPref === "international" && (pkgCat === "international" || pkgRootSlug === "international")) {
      score += 22;
      matchReasons.push("International package");
    } else if (destPref === "india" && pkgRootSlug === "india") {
      score += 22;
      matchReasons.push("Domestic India package");
    }

    // 2. Destination alignment (0 - 45 pts)
    let destinationMatched = true;
    if (prefSlug) {
      const matchesSlug = pkgDestNode?.slug === prefSlug || haystack.includes(prefName);
      if (matchesSlug) {
        score += 45;
        matchReasons.push(`Includes ${pkgDestNode?.name || tripContext.preferredDestination.name}`);
      } else {
        destinationMatched = false;
        score -= 15;
        mismatchNotes.push(`Destination is ${pkgDestNode?.name || pkg.region?.name || "different"}`);
      }
    } else if (prefName && prefName !== "suggested options" && prefName !== "flexible") {
      if (haystack.includes(prefName)) {
        score += 32;
        matchReasons.push(`Covers ${tripContext.preferredDestination.name}`);
      } else {
        destinationMatched = false;
        score -= 8;
        mismatchNotes.push(`Different destination than "${tripContext.preferredDestination.name}"`);
      }
    } else if (destPref === "india") {
      if (pkgRootSlug === "india") {
        score += 20;
        matchReasons.push("Located in India");
      } else {
        destinationMatched = false;
        score -= 18;
        mismatchNotes.push("International itinerary");
      }
    } else if (destPref === "international") {
      if (pkgRootSlug === "international") {
        score += 20;
        matchReasons.push("International itinerary");
      } else {
        destinationMatched = false;
        score -= 18;
        mismatchNotes.push("Domestic India itinerary");
      }
    }

    // 3. Budget compatibility (strict per-person vs stated total check)
    const perPersonPaise = pkg.base_price || 0;
    const estimatedAdultsSubtotalPaise =
      budgetProfile.adultsCount > 1 && perPersonPaise > 0
        ? perPersonPaise * budgetProfile.adultsCount
        : null;

    let budgetStatus = "unspecified";
    let overBudgetPerPersonPaise = 0;
    if (budgetProfile.perPersonBudgetPaise && perPersonPaise > 0) {
      if (perPersonPaise <= budgetProfile.perPersonBudgetPaise) {
        budgetStatus = "within_budget";
        score += 22;
        matchReasons.push("Within your budget");
      } else if (perPersonPaise <= budgetProfile.perPersonBudgetPaise * 1.15) {
        budgetStatus = "near_budget";
        overBudgetPerPersonPaise = perPersonPaise - budgetProfile.perPersonBudgetPaise;
        score += 8;
        mismatchNotes.push(`Slightly above budget (+${formatINR(overBudgetPerPersonPaise)}/person)`);
      } else {
        budgetStatus = "exceeds_budget";
        overBudgetPerPersonPaise = perPersonPaise - budgetProfile.perPersonBudgetPaise;
        score -= 12;
        mismatchNotes.push(`Exceeds stated budget (+${formatINR(overBudgetPerPersonPaise)}/person)`);
      }
    }

    // 4. Duration compatibility (0 - 15 pts)
    let durationCompatible = true;
    if (targetDays && pkg.duration_days) {
      const diff = Math.abs(pkg.duration_days - targetDays);
      if (diff <= 1) {
        score += 15;
        matchReasons.push(`Ideal ${pkg.duration_days}-day pace`);
      } else if (diff <= 3) {
        score += 8;
        matchReasons.push(`${pkg.duration_days} days (${pkg.duration_days > targetDays ? "slightly longer" : "compact"})`);
      } else {
        durationCompatible = false;
        score -= 4;
        mismatchNotes.push(`${pkg.duration_days} days vs requested ${targetDays} days`);
      }
    }

    // 5. Experiences & Luxury preferences
    const matchedExps = [];
    for (const exp of exps) {
      const expWords = EXPERIENCE_KEYWORDS[exp] || [exp.toLowerCase()];
      if (expWords.some((w) => haystack.includes(w))) {
        matchedExps.push(exp);
      }
    }
    if (matchedExps.length > 0) {
      score += Math.min(18, matchedExps.length * 7);
      matchReasons.push(`Matches ${matchedExps.join(", ")}`);
    }

    if (reqs && reqs.split(/[,\s]+/).filter((w) => w.length > 3).some((w) => haystack.includes(w))) {
      score += 8;
      matchReasons.push("Supports your special preference");
    }

    if (sortMode === "luxury") {
      if (pkgCat === "luxury-wellness" || (pkg.themes || []).includes("luxury")) score += 26;
      if (perPersonPaise >= 2500000) score += 10;
    }

    if (pkg.is_trending) score += 3;

    return {
      pkg,
      score,
      categoryMatched,
      destinationMatched,
      budgetStatus,
      overBudgetPerPersonPaise,
      perPersonPaise,
      estimatedAdultsSubtotalPaise,
      durationCompatible,
      matchReasons: matchReasons.slice(0, 3),
      mismatchNotes,
      explanation:
        matchReasons.length > 0
          ? matchReasons.slice(0, 2).join(" · ")
          : pkg.summary || "Published Roamy Vibes itinerary",
    };
  });

  if (sortMode === "cheapest") {
    evaluated.sort((a, b) => (a.perPersonPaise || 0) - (b.perPersonPaise || 0) || b.score - a.score);
  } else {
    evaluated.sort((a, b) => b.score - a.score || (a.perPersonPaise || 0) - (b.perPersonPaise || 0));
  }

  const exactMatches = evaluated.filter(
    (e) =>
      e.destinationMatched &&
      e.budgetStatus !== "exceeds_budget" &&
      e.score >= 20
  );

  // Relaxed budget-only / duration-only alternatives when exact set is empty
  const alternatives = evaluated.filter((e) => !exactMatches.includes(e));

  const status =
    exactMatches.length > 0
      ? "exact_matches_found"
      : evaluated.length > 0
      ? "alternatives_only"
      : "no_results";

  return {
    recommendationStatus: status,
    budgetAnalysis: {
      ...budgetProfile,
      hasExceedingPackages: exactMatches.length === 0 && evaluated.some((e) => e.budgetStatus === "exceeds_budget"),
    },
    exactMatches,
    alternatives,
    allRanked: evaluated,
  };
}

export function scoreAndRankDepartures(publicDepartures = [], tripContext = {}, allDestinations = []) {
  const prefSlug = (tripContext.preferredDestination?.slug || "").toLowerCase();
  const prefName = (tripContext.preferredDestination?.name || "").split("(")[0].trim().toLowerCase();
  const targetDays = tripContext.durationDays || null;
  const targetDateStr = (tripContext.travelDates || "").toLowerCase();
  const purposeCat = PURPOSE_TO_CATEGORY[(tripContext.tripType || "").toLowerCase()] || null;
  const budgetProfile = computeBudgetProfile(tripContext);

  const monthNames = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const targetMonthIdx = monthNames.findIndex((m) => targetDateStr.includes(m));

  const scored = publicDepartures.map((dep) => {
    let score = 0;
    const reasons = [];
    const pkg = dep.package || {};
    const depPrice = dep.price_from || dep.price || 0;
    const depDays = pkg.days || pkg.duration_days || null;
    const haystack = `${pkg.title || ""} ${pkg.destination_name || ""} ${dep.departure_city || dep.city || ""}`.toLowerCase();

    if (typeof dep.seats_left === "number" && dep.seats_left > 0) {
      score += 20;
      reasons.push(`${dep.seats_left} seats available`);
    } else if (dep.status === "SOLD_OUT" || dep.seats_left === 0) {
      score -= 30;
    }

    if (prefSlug && (pkg.destination_slug === prefSlug || haystack.includes(prefName))) {
      score += 32;
      reasons.push(`Visits ${tripContext.preferredDestination.name}`);
    } else if (tripContext.destinationPreference && allDestinations.length > 0) {
      const destPref = tripContext.destinationPreference.toLowerCase();
      if (pkg.category === "international" && destPref === "international") score += 16;
      if (pkg.category !== "international" && destPref === "india") score += 16;
    }

    if (purposeCat && (pkg.category || "").toLowerCase() === purposeCat) {
      score += 18;
      reasons.push(`Matches ${tripContext.tripType}`);
    }

    if (targetMonthIdx >= 0 && dep.start_date) {
      const depMonth = new Date(dep.start_date).getMonth();
      if (depMonth === targetMonthIdx) {
        score += 24;
        reasons.push("Matches travel month");
      }
    }

    if (targetDays && depDays && Math.abs(depDays - targetDays) <= 2) {
      score += 12;
      reasons.push(`${depDays}-day itinerary`);
    }

    if (budgetProfile.perPersonBudgetPaise && depPrice > 0) {
      if (depPrice <= budgetProfile.perPersonBudgetPaise) {
        score += 14;
        reasons.push("Within budget");
      }
    }

    return {
      departure: dep,
      score,
      matchReasons: reasons,
      exceedsBudget: Boolean(budgetProfile.perPersonBudgetPaise && depPrice > budgetProfile.perPersonBudgetPaise),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export function comparePackages(packages = []) {
  const list = packages.slice(0, 3).filter(Boolean);
  if (list.length < 2) {
    return null;
  }

  const rows = list.map((pkg) => ({
    id: pkg.id,
    slug: pkg.slug,
    title: pkg.title,
    destination: pkg.destination?.name || pkg.region?.name || "Not specified",
    duration: pkg.duration_days ? `${pkg.duration_days} Days${pkg.duration_nights ? ` / ${pkg.duration_nights} Nights` : ""}` : "Not specified",
    pricePaise: pkg.base_price || null,
    priceFormatted: pkg.base_price ? `${formatINR(pkg.base_price)} / person` : "On request",
    category: pkg.package_category?.name || pkg.category || "Not specified",
    highlights: Array.isArray(pkg.highlights) && pkg.highlights.length > 0 ? pkg.highlights.slice(0, 3) : null,
    nextDeparture:
      pkg.next_departure?.date
        ? `${pkg.next_departure.date}${typeof pkg.next_departure.seats_left === "number" ? ` (${pkg.next_departure.seats_left} seats left)` : ""}`
        : "Not scheduled / Custom dates",
  }));

  const priced = rows.filter((r) => typeof r.pricePaise === "number" && r.pricePaise > 0);
  let conciseInsight = `Comparing ${rows.length} published Roamy Vibes packages.`;
  if (priced.length >= 2) {
    const lowest = [...priced].sort((a, b) => a.pricePaise - b.pricePaise)[0];
    const highest = [...priced].sort((a, b) => b.pricePaise - a.pricePaise)[0];
    if (lowest.slug !== highest.slug) {
      conciseInsight = `${lowest.title} has the lowest base fare at ${lowest.priceFormatted}, while ${highest.title} starts at ${highest.priceFormatted}.`;
    }
  }

  return {
    items: rows,
    insight: conciseInsight,
  };
}

export function buildSpokenRecommendationSummary({ rankedPackages = [], rankedDestinations = [], budgetAnalysis }) {
  if (rankedPackages.length > 0) {
    const top = rankedPackages[0];
    const priceBit = top.perPersonPaise ? ` starting from ${formatINR(top.perPersonPaise)} per person` : "";
    const budgetBit =
      budgetAnalysis?.hasExceedingPackages && top.overBudgetPerPersonPaise
        ? ` Note that it is above your stated budget by ${formatINR(top.overBudgetPerPersonPaise)} per person.`
        : "";
    return `I recommend ${top.pkg.title} (${top.pkg.duration_days} days)${priceBit}.${budgetBit} Would you like to explore this package or compare options?`;
  }
  if (rankedDestinations.length > 0) {
    const names = rankedDestinations.slice(0, 3).map((d) => d.name).join(", ");
    return `Active Roamy Vibes destinations matching your request include ${names}. Would you like to browse packages for one of them?`;
  }
  return "I could not find an exact published match right now, but I can help adjust your preferences or connect you with a travel expert.";
}
