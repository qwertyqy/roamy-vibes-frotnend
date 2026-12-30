/**
 * Phase 3B Intelligent Conversational Travel Planning Engine.
 * Preserves Phase 3A intent/context architecture while supporting:
 * - Natural free-text multi-entity extraction (adults, children, word numbers, lakhs/INR, dates, special needs)
 * - In-place mid-flow and post-summary corrections without losing existing context
 * - Unrelated-question recovery preserving active planning context
 * - Standardized conversation output contract (for Chat, Voice UI, and future Callzen adapter)
 */

export const INTENTS = {
  PLAN_MY_TRIP: "PLAN_MY_TRIP",
  HONEYMOON_TRIPS: "HONEYMOON_TRIPS",
  FAMILY_HOLIDAYS: "FAMILY_HOLIDAYS",
  FRIENDS_TRIPS: "FRIENDS_TRIPS",
  ADVENTURE_HOLIDAYS: "ADVENTURE_HOLIDAYS",
  SPIRITUAL_TRIPS: "SPIRITUAL_TRIPS",
  INTERNATIONAL_HOLIDAYS: "INTERNATIONAL_HOLIDAYS",
  DOMESTIC_HOLIDAYS: "DOMESTIC_HOLIDAYS",
  GROUP_TOURS: "GROUP_TOURS",
  EXPLORE_DESTINATIONS: "EXPLORE_DESTINATIONS",
  FIND_HOLIDAY_PACKAGES: "FIND_HOLIDAY_PACKAGES",
  TALK_TO_TRAVEL_EXPERT: "TALK_TO_TRAVEL_EXPERT",
  BOOKING_ASSISTANCE: "BOOKING_ASSISTANCE",
  PAGE_GUIDANCE: "PAGE_GUIDANCE",
  FOLLOW_UP: "FOLLOW_UP",
};

export const PURPOSE_OPTIONS = [
  "Honeymoon",
  "Family Vacation",
  "Friends Trip",
  "Group Tour",
  "Spiritual Trip",
  "Adventure Trip",
  "Custom Holiday",
];

export const DESTINATION_OPTIONS = ["India", "International", "Not Decided"];

export const DURATION_OPTIONS = [
  "Weekend",
  "3–5 Days",
  "6–8 Days",
  "9+ Days",
  "Not Decided",
];

export const GROUP_OPTIONS = ["Solo", "Couple", "Family", "Friends", "Group"];

export const BUDGET_OPTIONS = [
  "Under ₹25,000",
  "₹25,000 – ₹50,000",
  "₹50,000 – ₹1,00,000",
  "₹1,00,000+",
  "Flexible",
];

export const INTEREST_OPTIONS = [
  "Beaches",
  "Mountains",
  "Adventure",
  "Nature",
  "Heritage",
  "Spiritual",
  "Luxury",
  "Relaxation",
];

export const INTEREST_TO_THEME = {
  Beaches: "beach",
  Mountains: "hills",
  Adventure: "adventure",
  Nature: "wildlife",
  Heritage: "culture",
  Spiritual: "spiritual",
  Luxury: "luxury",
  Relaxation: "luxury",
};

const WORD_NUMBERS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fourteen: 14,
  fifteen: 15,
};

export function createInitialTripContext() {
  return {
    tripType: null,
    destinationPreference: null,
    preferredDestination: null,
    travelDates: null,
    tripDuration: null,
    durationDays: null,
    adultsCount: null,
    childrenCount: null,
    travellersCount: null,
    travelGroup: null,
    travelBudget: null,
    budgetPaise: null,
    budgetScope: null, // "total" | "per_person"
    preferredExperiences: [],
    customerRequirements: "",
    stage: null, // null | "purpose" | "destination_preference" | "preferred_destination" | "duration" | "travellers" | "budget" | "experiences" | "complete"
    flowType: "general", // "general" | "honeymoon" | "family"
    lastIntent: null,
    turnCount: 0,
    sortPreference: "recommended",
    recommendationOffset: 0,
    lastRecommendedPackages: [],
    lastRecommendationQuery: null,
    // Phase 3D Booking & Enquiry Context
    selectedPackage: null,
    selectedPackageId: null,
    selectedPackageSlug: null,
    selectedDeparture: null,
    selectedDepartureId: null,
    customerDetails: {
      name: "",
      email: "",
      phone: "",
      message: "",
    },
    preferredTravelDateISO: null,
    alternateDate: null,
    bookingWorkflowStage: null,
    activeCollectionField: null,
    submissionType: null, // "enquiry" | "booking"
    enquirySubmissionStatus: "idle", // "idle" | "submitting" | "submitted" | "error"
    bookingSubmissionStatus: "idle", // "idle" | "submitting" | "submitted" | "error"
    enquiryReference: null,
    bookingReference: null,
    bookingRecord: null,
    quoteSnapshot: null,
    lastSubmittedEnquiryKey: null,
    lastSubmittedBookingKey: null,
    pendingResumeAfterLogin: false,
  };
}

function matchSingleOption(input, options) {
  const q = input.trim().toLowerCase();
  if (!q) return null;
  for (const opt of options) {
    if (q === opt.toLowerCase()) return opt;
  }
  for (const opt of options) {
    if (q.includes(opt.toLowerCase())) return opt;
  }
  return null;
}

function replaceWordNumbers(text) {
  return text.replace(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fourteen|fifteen)\b/gi,
    (m) => String(WORD_NUMBERS[m.toLowerCase()] ?? m)
  );
}

function formatRupeesLabel(rupees) {
  try {
    return `₹${Number(rupees).toLocaleString("en-IN")}`;
  } catch {
    return `₹${rupees}`;
  }
}

function parseDurationEntity(input) {
  const exact = matchSingleOption(input, DURATION_OPTIONS);
  if (exact) {
    const mapDays = {
      Weekend: 3,
      "3–5 Days": 5,
      "6–8 Days": 8,
      "9+ Days": 12,
      "Not Decided": null,
    };
    return { label: exact, days: mapDays[exact] ?? null };
  }
  const normalized = replaceWordNumbers(input.toLowerCase());
  if (normalized.includes("weekend") || /\b2\s*(?:day|days|night|nights)\b/.test(normalized)) {
    return { label: "Weekend", days: 3 };
  }
  if (
    normalized.includes("not decided") ||
    normalized.includes("any duration") ||
    (normalized.includes("flexible") && normalized.includes("day"))
  ) {
    return { label: "Not Decided", days: null };
  }
  const numMatch = normalized.match(/(\d{1,2})\s*[- ]?\s*(?:day|days|night|nights)\b/);
  if (numMatch) {
    const n = Number(numMatch[1]);
    if (n >= 1 && n <= 30) {
      if (n <= 2) return { label: "Weekend", days: n };
      if (n <= 5) return { label: "3–5 Days", days: n };
      if (n <= 8) return { label: "6–8 Days", days: n };
      return { label: n >= 9 ? `${n} Days` : "9+ Days", days: n };
    }
  }
  return null;
}

function parseTravellersEntity(input, currentStage = null) {
  const normalized = replaceWordNumbers(input.toLowerCase());
  const groupMatch = matchSingleOption(input, GROUP_OPTIONS);

  let adultsCount = null;
  let childrenCount = null;
  let travellersCount = null;

  const adultsMatch = normalized.match(/\b(\d{1,2})\s*adults?\b/);
  const childrenMatch = normalized.match(/\b(\d{1,2})\s*(?:child|children|kid|kids)\b/);

  if (adultsMatch) adultsCount = Number(adultsMatch[1]);
  if (childrenMatch) childrenCount = Number(childrenMatch[1]);

  if (adultsCount !== null || childrenCount !== null) {
    travellersCount = (adultsCount || 0) + (childrenCount || 0);
  } else {
    const genericCount = normalized.match(
      /\b(\d{1,2})\s*(?:people|persons|pax|travellers|travelers|guests|members)\b/
    );
    if (genericCount) {
      travellersCount = Number(genericCount[1]);
    } else if (currentStage === "travellers") {
      const bareNum = normalized.match(/^\s*(\d{1,2})[\s.!]*$/);
      if (bareNum) travellersCount = Number(bareNum[1]);
    }
  }

  let inferredGroup = groupMatch;
  if (!inferredGroup) {
    if (childrenCount && childrenCount > 0) inferredGroup = "Family";
    else if (travellersCount === 1) inferredGroup = "Solo";
    else if (travellersCount === 2 && !normalized.includes("friend")) inferredGroup = "Couple";
    else if (travellersCount && travellersCount >= 6) inferredGroup = "Group";
  }

  if (!inferredGroup && !travellersCount && adultsCount === null && childrenCount === null) {
    return null;
  }

  if (inferredGroup === "Solo" && !travellersCount) travellersCount = 1;
  if (inferredGroup === "Couple" && !travellersCount) travellersCount = 2;

  return {
    travelGroup: inferredGroup || null,
    adultsCount,
    childrenCount,
    travellersCount,
  };
}

function parseBudgetEntity(input) {
  const q = input.toLowerCase();
  const explicitScope =
    q.includes("per person") || q.includes("each") || q.includes("pp")
      ? "per_person"
      : q.includes("total") || q.includes("both") || q.includes("for us") || q.includes("for 2") || q.includes("together")
      ? "total"
      : null;

  const exact = matchSingleOption(input, BUDGET_OPTIONS);
  if (exact) {
    const paiseMap = {
      "Under ₹25,000": 2500000,
      "₹25,000 – ₹50,000": 5000000,
      "₹50,000 – ₹1,00,000": 10000000,
      "₹1,00,000+": null,
      Flexible: null,
    };
    return { label: exact, paise: paiseMap[exact] ?? null, scope: explicitScope };
  }

  if (q.includes("flexible") || q.includes("no budget") || q.includes("open budget")) {
    return { label: "Flexible", paise: null, scope: explicitScope };
  }

  const lakhMatch = q.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs|l)\b/i);
  if (lakhMatch) {
    const rupees = Math.round(Number(lakhMatch[1]) * 100000);
    if (rupees > 0) {
      return {
        label: q.includes("under") ? `Under ${formatRupeesLabel(rupees)}` : formatRupeesLabel(rupees),
        paise: rupees * 100,
        scope: explicitScope,
      };
    }
  }

  const kMatch = q.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch) {
    const rupees = Math.round(Number(kMatch[1]) * 1000);
    if (rupees > 0) {
      return {
        label: q.includes("under") ? `Under ${formatRupeesLabel(rupees)}` : formatRupeesLabel(rupees),
        paise: rupees * 100,
        scope: explicitScope,
      };
    }
  }

  const rawRupeesMatch =
    q.match(
      /(?:₹|rs\.?|inr|budget(?:\s+is|\s+around|\s+under|\s+of)?|under|below|within|around|max(?:imum)?|up\s*to|upto)\s*(?:₹|rs\.?|inr)?\s*([\d,]{4,8})\b/i
    ) ||
    q.match(/\b([\d,]{4,8})\s*(?:per\s*person|pp|rupees|inr|rs\.?|budget|total)\b/i);
  if (rawRupeesMatch) {
    const rupees = Number(rawRupeesMatch[1].replace(/,/g, ""));
    if (Number.isFinite(rupees) && rupees >= 3000) {
      return {
        label: q.includes("under") || q.includes("below") ? `Under ${formatRupeesLabel(rupees)}` : formatRupeesLabel(rupees),
        paise: rupees * 100,
        scope: explicitScope,
      };
    }
  }

  return null;
}

function parseExperiencesEntity(input) {
  const q = input.toLowerCase();
  const matched = INTEREST_OPTIONS.filter((opt) => q.includes(opt.toLowerCase()));
  if (q.includes("beach") && !matched.includes("Beaches")) matched.push("Beaches");
  if ((q.includes("mountain") || q.includes("hill") || q.includes("snow")) && !matched.includes("Mountains")) {
    matched.push("Mountains");
  }
  if (q.includes("relax") && !matched.includes("Relaxation")) matched.push("Relaxation");
  if ((q.includes("temple") || q.includes("divine")) && !matched.includes("Spiritual")) {
    matched.push("Spiritual");
  }
  if ((q.includes("culture") || q.includes("history") || q.includes("palace")) && !matched.includes("Heritage")) {
    matched.push("Heritage");
  }
  if ((q.includes("wildlife") || q.includes("safari") || q.includes("forest")) && !matched.includes("Nature")) {
    matched.push("Nature");
  }
  return matched;
}

function parseDestinationPreferenceEntity(input) {
  const q = input.toLowerCase();
  if (q.includes("not decided") || q.includes("either")) {
    return "Not Decided";
  }
  if (q.includes("international") || q.includes("abroad") || q.includes("overseas")) {
    return "International";
  }
  if (q.includes("india") || q.includes("domestic")) {
    return "India";
  }
  return null;
}

function parseTravelDatesEntity(input) {
  const monthMatch = input.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+\d{4})?\b/i
  );
  if (monthMatch) return monthMatch[0];
  const rel = input.match(/\b(next month|this month|next week|next weekend|winter|summer|monsoon)\b/i);
  if (rel) return rel[0];
  return null;
}

function parseSpecialRequirements(input) {
  const matches = input.match(
    /\b(vegetarian|vegan|jain meals?|wheelchair|senior friendly|private villa|candlelight|airport transfer|direct flight|kids friendly|honeymoon suite)\b/gi
  );
  if (!matches) return "";
  return Array.from(new Set(matches.map((m) => m.trim()))).join(", ");
}

function resolveRootPreferenceFromDestTree(destNode, knownDestinations = []) {
  if (!destNode || knownDestinations.length === 0) return null;
  const byId = new Map(knownDestinations.map((d) => [d.id, d]));
  let cursor = destNode;
  let guard = 0;
  while (cursor && guard < 8) {
    if (cursor.slug === "india") return "India";
    if (cursor.slug === "international") return "International";
    cursor = cursor.parent_id ? byId.get(cursor.parent_id) : null;
    guard += 1;
  }
  return null;
}

function findDestinationMatches(input, knownDestinations = []) {
  const q = input.trim().toLowerCase();
  const hits = [];
  for (const dest of knownDestinations) {
    if (!dest?.name || !dest?.slug) continue;
    if (dest.slug === "india" || dest.slug === "international" || dest.slug === "cruises") continue;
    const shortName = dest.name.split("(")[0].trim().toLowerCase();
    const idxName = shortName.length >= 3 ? q.indexOf(shortName) : -1;
    const idxSlug = dest.slug.length >= 3 ? q.indexOf(dest.slug.toLowerCase()) : -1;
    const pos = idxName >= 0 ? idxName : idxSlug;
    if (pos >= 0) {
      hits.push({ dest, pos });
    }
  }
  hits.sort((a, b) => a.pos - b.pos);
  return hits.map((h) => h.dest);
}

export function extractEntitiesFromInput(rawInput, knownDestinations = [], currentStage = null) {
  const q = rawInput.trim().toLowerCase();
  const entities = {};

  if (q.includes("honeymoon") || q.includes("romantic")) {
    entities.tripType = "Honeymoon";
    entities.travelGroup = "Couple";
    entities.adultsCount = 2;
    entities.travellersCount = 2;
  } else if (q.includes("family")) {
    entities.tripType = "Family Vacation";
    entities.travelGroup = "Family";
  } else if (q.includes("friends") || q.includes("squad")) {
    entities.tripType = "Friends Trip";
    entities.travelGroup = "Friends";
  } else if (q.includes("spiritual") || q.includes("pilgrimage") || q.includes("temple")) {
    entities.tripType = "Spiritual Trip";
  } else if (q.includes("adventure") || q.includes("trek")) {
    entities.tripType = "Adventure Trip";
  } else if (q.includes("group tour") || q.includes("group tours") || q.includes("fixed departure")) {
    entities.tripType = "Group Tour";
    entities.travelGroup = "Group";
  } else if (q.includes("custom holiday")) {
    entities.tripType = "Custom Holiday";
  }

  const destPref = parseDestinationPreferenceEntity(rawInput);
  if (destPref) {
    entities.destinationPreference = destPref;
  }

  // Destination extraction (if "change X to Y" or "instead of X, Y", take the latest / target destination Y!)
  const destMatches = findDestinationMatches(rawInput, knownDestinations);
  if (destMatches.length > 0) {
    const targetDest = destMatches[destMatches.length - 1];
    entities.preferredDestination = { name: targetDest.name, slug: targetDest.slug };
    const inferredRoot = resolveRootPreferenceFromDestTree(targetDest, knownDestinations);
    if (inferredRoot && !entities.destinationPreference) {
      entities.destinationPreference = inferredRoot;
    }
  }

  const dur = parseDurationEntity(rawInput);
  if (dur) {
    entities.tripDuration = dur.label;
    entities.durationDays = dur.days;
  }

  const trav = parseTravellersEntity(rawInput, currentStage);
  if (trav) {
    if (trav.travelGroup && !entities.travelGroup) entities.travelGroup = trav.travelGroup;
    if (trav.adultsCount !== null) entities.adultsCount = trav.adultsCount;
    if (trav.childrenCount !== null) entities.childrenCount = trav.childrenCount;
    if (trav.travellersCount && !entities.travellersCount) entities.travellersCount = trav.travellersCount;
  }

  const budget = parseBudgetEntity(rawInput);
  if (budget) {
    entities.travelBudget = budget.label;
    entities.budgetPaise = budget.paise;
    if (budget.scope) entities.budgetScope = budget.scope;
  }

  const exps = parseExperiencesEntity(rawInput);
  if (exps.length > 0) entities.preferredExperiences = exps;

  const dates = parseTravelDatesEntity(rawInput);
  if (dates) entities.travelDates = dates;

  const reqs = parseSpecialRequirements(rawInput);
  if (reqs) entities.customerRequirements = reqs;

  return entities;
}

function isCorrectionMessage(rawInput, entities, currentContext) {
  if (!currentContext?.stage) return false;
  const q = rawInput.trim().toLowerCase();
  const hasExplicitModifier =
    /\b(actually|change|switch|instead|make it|update|modify|rather|revised?)\b/.test(q);
  if (hasExplicitModifier) return true;

  const updatesFilledSlot = Boolean(
    (entities.preferredDestination && currentContext.preferredDestination) ||
      (entities.destinationPreference && currentContext.destinationPreference && currentContext.stage !== "destination_preference") ||
      (entities.tripDuration && currentContext.tripDuration && currentContext.stage !== "duration") ||
      (entities.travelBudget && currentContext.travelBudget && currentContext.stage !== "budget") ||
      (entities.travellersCount && currentContext.travellersCount && currentContext.stage !== "travellers")
  );
  if (updatesFilledSlot) return true;

  if (currentContext.stage === "complete") {
    return Boolean(
      entities.preferredDestination ||
        entities.destinationPreference ||
        entities.tripDuration ||
        entities.travelBudget ||
        entities.travellersCount ||
        entities.travelDates ||
        entities.preferredExperiences?.length
    );
  }
  return false;
}

export function classifyTravelIntent(rawInput, currentContext = null, knownDestinations = []) {
  const q = rawInput.trim().toLowerCase();
  const entities = extractEntitiesFromInput(rawInput, knownDestinations, currentContext?.stage || null);

  if (
    q.includes("this page") ||
    q.includes("guide me") ||
    q.includes("what can i do here") ||
    q.includes("sections")
  ) {
    return { intent: INTENTS.PAGE_GUIDANCE, entities };
  }

  if (/\b(book|booking|reserve|reservation|checkout|payment|my bookings|portal)\b/.test(q)) {
    return { intent: INTENTS.BOOKING_ASSISTANCE, entities };
  }

  if (/\b(expert|human|support|contact|speak to|talk to|agent|consultant|callback)\b/.test(q)) {
    return { intent: INTENTS.TALK_TO_TRAVEL_EXPERT, entities };
  }

  if (q === "plan my trip" || q === "start trip planner" || q.includes("plan my holiday")) {
    return { intent: INTENTS.PLAN_MY_TRIP, entities };
  }

  if (q.includes("honeymoon") || q.includes("romantic")) {
    return { intent: INTENTS.HONEYMOON_TRIPS, entities };
  }

  if (q.includes("family")) {
    return { intent: INTENTS.FAMILY_HOLIDAYS, entities };
  }

  if (q.includes("friends")) {
    return { intent: INTENTS.FRIENDS_TRIPS, entities };
  }

  if (q.includes("group tour") || q.includes("group tours") || q.includes("departure")) {
    return { intent: INTENTS.GROUP_TOURS, entities };
  }

  if (q.includes("spiritual") || q.includes("pilgrimage") || q.includes("temple")) {
    return { intent: INTENTS.SPIRITUAL_TRIPS, entities };
  }

  if (q.includes("adventure") || q.includes("trek")) {
    return { intent: INTENTS.ADVENTURE_HOLIDAYS, entities };
  }

  if (q.includes("international") && !currentContext?.stage) {
    return { intent: INTENTS.INTERNATIONAL_HOLIDAYS, entities };
  }

  if ((q.includes("domestic") || q.includes("indian destination") || q.includes("india destination")) && !currentContext?.stage) {
    return { intent: INTENTS.DOMESTIC_HOLIDAYS, entities };
  }

  if (q.includes("package") || q.includes("find holiday") || q.includes("show me trips")) {
    return { intent: INTENTS.FIND_HOLIDAY_PACKAGES, entities };
  }

  if (q.includes("destination") || q.includes("suggest") || q.includes("where should")) {
    if (currentContext?.stage && currentContext.stage !== "complete") {
      return { intent: INTENTS.FOLLOW_UP, entities };
    }
    return { intent: INTENTS.EXPLORE_DESTINATIONS, entities };
  }

  if (currentContext?.stage) {
    return { intent: INTENTS.FOLLOW_UP, entities };
  }

  return { intent: INTENTS.EXPLORE_DESTINATIONS, entities };
}

export function resolvePackagesFilterPath(ctx) {
  const purpose = (ctx.tripType || "").toLowerCase();
  const destPref = (ctx.destinationPreference || "").toLowerCase();
  const prefSlug = ctx.preferredDestination?.slug;
  const exps = (ctx.preferredExperiences || []).map((i) => i.toLowerCase());

  const params = new URLSearchParams();
  if (purpose === "honeymoon") params.set("category", "couple");
  else if (purpose === "family vacation") params.set("category", "family");
  else if (purpose === "friends trip") params.set("category", "friends");
  else if (purpose === "spiritual trip" || exps.includes("spiritual")) params.set("category", "spiritual");
  else if (purpose === "adventure trip" || exps.includes("adventure")) {
    if (destPref === "india") params.set("category", "domestic");
    params.set("theme", "adventure");
  } else if (exps.includes("luxury")) params.set("category", "luxury-wellness");
  else if (destPref === "international") params.set("category", "international");
  else if (destPref === "india") params.set("category", "domestic");

  if (prefSlug) params.set("destination", prefSlug);
  const qs = params.toString();
  return qs ? `/packages?${qs}` : "/packages";
}

export function resolvePackageQueryFilters(ctx) {
  const purpose = (ctx.tripType || "").toLowerCase();
  const destPref = (ctx.destinationPreference || "").toLowerCase();
  const prefSlug = ctx.preferredDestination?.slug;
  const exps = (ctx.preferredExperiences || []).map((i) => i.toLowerCase());

  const query = { page_size: 4, sort: "popular" };
  if (purpose === "honeymoon") query.category = "couple";
  else if (purpose === "family vacation") query.category = "family";
  else if (purpose === "friends trip") query.category = "friends";
  else if (purpose === "spiritual trip" || exps.includes("spiritual")) query.category = "spiritual";
  else if (purpose === "adventure trip") {
    if (destPref === "india") query.category = "domestic";
    query.theme = "adventure";
  } else if (exps.includes("luxury")) query.category = "luxury-wellness";
  else if (destPref === "international") query.category = "international";
  else if (destPref === "india") query.category = "domestic";

  if (prefSlug) query.destination = prefSlug;
  if (ctx.budgetPaise) query.max_price = ctx.budgetPaise;
  if (ctx.durationDays) query.days = ctx.durationDays;

  if (!query.theme && exps.length > 0) {
    const mapped = INTEREST_TO_THEME[ctx.preferredExperiences[0]];
    if (mapped) query.theme = mapped;
  }

  return query;
}

export function resolveDestinationsPath(ctx) {
  if (ctx.preferredDestination?.slug) {
    return `/destinations/${ctx.preferredDestination.slug}`;
  }
  const pref = (ctx.destinationPreference || "").toLowerCase();
  if (pref === "india") return "/destinations/india";
  if (pref === "international") return "/destinations/international";
  return "/destinations";
}

function getPreviousStage(stage, flowType) {
  if (stage === "complete") return "experiences";
  if (stage === "experiences") return "budget";
  if (stage === "budget") {
    return flowType === "honeymoon" || flowType === "family" ? "duration" : "travellers";
  }
  if (stage === "travellers") return "duration";
  if (stage === "duration") return "preferred_destination";
  if (stage === "preferred_destination") return "destination_preference";
  if (stage === "destination_preference") return "purpose";
  return null;
}

function determineNextUnansweredStage(ctx, justSetDestPref = false) {
  if (!ctx.tripType) return "purpose";
  if (!ctx.destinationPreference) return "destination_preference";
  if (!ctx.preferredDestination && justSetDestPref) return "preferred_destination";
  if (!ctx.tripDuration) return "duration";
  if (ctx.flowType === "general" && !ctx.travelGroup && !ctx.travellersCount) {
    return "travellers";
  }
  if (!ctx.travelBudget) return "budget";
  if (!ctx.preferredExperiences || ctx.preferredExperiences.length === 0) return "experiences";
  return "complete";
}

function buildAcknowledgement(ctx, updatedFields = []) {
  const turn = ctx.turnCount || 0;
  if (updatedFields.includes("correction")) {
    const bits = [];
    if (ctx.preferredDestination?.name) bits.push(ctx.preferredDestination.name);
    if (ctx.tripDuration) bits.push(ctx.tripDuration);
    if (ctx.travelBudget) bits.push(ctx.travelBudget);
    return bits.length > 0
      ? `Got it, I've updated your plan (${bits.join(" · ")}).`
      : "Updated your preferences cleanly.";
  }

  const varied = [
    "Sounds good.",
    "Noted, thank you.",
    "That helps a lot.",
    "Lovely choice.",
    "Perfect, I have that noted.",
  ];
  return varied[turn % varied.length];
}

export function buildStagePromptPayload(nextContext, { ackPrefix = "", includeDestSuggestions = false } = {}) {
  const {
    stage,
    tripType,
    destinationPreference,
    preferredDestination,
    tripDuration,
    travelGroup,
    travellersCount,
    adultsCount,
    childrenCount,
    travelBudget,
    preferredExperiences,
    travelDates,
    customerRequirements,
  } = nextContext;

  const prefix = ackPrefix ? `${ackPrefix} ` : "";

  if (stage === "purpose") {
    const q = "What kind of holiday would you like to plan today?";
    return {
      text: `${prefix}${q}`,
      nextQuestion: q,
      stepPrompt: {
        step: "purpose",
        options: PURPOSE_OPTIONS,
        multiSelect: false,
        canBack: false,
      },
      completionStatus: "in_progress",
    };
  }

  if (stage === "destination_preference") {
    const q =
      tripType === "Honeymoon"
        ? "Are you thinking of a domestic honeymoon in India or travelling internationally?"
        : tripType === "Family Vacation"
        ? "Would your family prefer exploring destinations within India or travelling internationally?"
        : `Are you leaning toward destinations in India or travelling internationally for your ${tripType || "trip"}?`;
    return {
      text: `${prefix}${q}`,
      nextQuestion: q,
      stepPrompt: {
        step: "destination_preference",
        options: DESTINATION_OPTIONS,
        multiSelect: false,
        canBack: true,
      },
      completionStatus: "in_progress",
    };
  }

  if (stage === "preferred_destination") {
    const q =
      destinationPreference && destinationPreference !== "Not Decided"
        ? `Do you already have a ${destinationPreference} destination in mind, or would you like me to suggest available options?`
        : "Do you have a destination in mind, or would you like me to suggest some available destinations?";
    return {
      text: `${prefix}${q}`,
      nextQuestion: q,
      shouldFetchDestinations: includeDestSuggestions,
      stepPrompt: {
        step: "preferred_destination",
        options: ["Suggest Destinations", "Decide Duration First"],
        multiSelect: false,
        canBack: true,
      },
      completionStatus: "in_progress",
    };
  }

  if (stage === "duration") {
    const q = preferredDestination?.name && preferredDestination.name !== "Suggested Options"
      ? `How many days are you planning for ${preferredDestination.name}?`
      : "How many days are you planning for this trip?";
    return {
      text: `${prefix}${q}`,
      nextQuestion: q,
      shouldFetchDestinations: includeDestSuggestions,
      stepPrompt: {
        step: "duration",
        options: DURATION_OPTIONS,
        multiSelect: false,
        canBack: true,
      },
      completionStatus: "in_progress",
    };
  }

  if (stage === "travellers") {
    const q = "Approximately how many people will be travelling (and is it solo, couple, family, or friends)?";
    return {
      text: `${prefix}${q}`,
      nextQuestion: q,
      stepPrompt: {
        step: "travellers",
        options: GROUP_OPTIONS,
        multiSelect: false,
        canBack: true,
      },
      completionStatus: "in_progress",
    };
  }

  if (stage === "budget") {
    const q = "Do you have an approximate per-person budget in mind?";
    return {
      text: `${prefix}${q}`,
      nextQuestion: q,
      stepPrompt: {
        step: "budget",
        options: BUDGET_OPTIONS,
        multiSelect: false,
        canBack: true,
      },
      completionStatus: "in_progress",
    };
  }

  if (stage === "experiences") {
    const q = "Which travel interests fit your ideal trip best? Pick one or more, or tell me in your own words.";
    return {
      text: `${prefix}${q}`,
      nextQuestion: q,
      stepPrompt: {
        step: "experiences",
        options: INTEREST_OPTIONS,
        multiSelect: true,
        canBack: true,
      },
      completionStatus: "in_progress",
    };
  }

  // Summary + Live Published Recommendations ("complete")
  const destPath = resolveDestinationsPath(nextContext);
  const pkgPath = resolvePackagesFilterPath(nextContext);
  const travellerLabel = (() => {
    if (adultsCount !== null && childrenCount !== null && childrenCount > 0) {
      return `${adultsCount} Adults, ${childrenCount} Child${childrenCount > 1 ? "ren" : ""}`;
    }
    if (travelGroup && travellersCount) return `${travelGroup} (${travellersCount})`;
    if (travellersCount) return `${travellersCount} Travellers`;
    return travelGroup || "Flexible";
  })();

  return {
    text: ackPrefix
      ? `${ackPrefix} Here is your updated travel preference summary and matching published packages from Roamy Vibes:`
      : "Here is your travel preference summary along with matching published packages currently available on Roamy Vibes:",
    nextQuestion: null,
    shouldFetchPackages: true,
    shouldFetchDestinations: Boolean(includeDestSuggestions),
    summary: {
      travelType: tripType || "Custom Holiday",
      destination:
        preferredDestination?.name && preferredDestination.name !== "Suggested Options"
          ? `${destinationPreference ? `${destinationPreference} · ` : ""}${preferredDestination.name}`
          : destinationPreference || "Not Decided",
      duration: tripDuration || "Not Decided",
      travelGroup: travellerLabel,
      budget: travelBudget || "Flexible",
      dates: travelDates || null,
      requirements: customerRequirements || null,
      interests: preferredExperiences?.length ? preferredExperiences.join(", ") : "Flexible",
    },
    summaryActions: [
      { label: "Explore Destinations", subtitle: destPath, to: destPath },
      { label: "Explore Packages", subtitle: pkgPath, to: pkgPath },
      { label: "Talk to Travel Expert", subtitle: "/contact", to: "/contact", sectionId: "contact-form" },
    ],
    canModify: true,
    canRestart: true,
    completionStatus: "ready_for_recommendations",
  };
}

export function mergeEntitiesIntoContext(ctx, entities) {
  const merged = { ...ctx, turnCount: (ctx.turnCount || 0) + 1 };
  if (entities.tripType) {
    merged.tripType = entities.tripType;
    merged.flowType =
      entities.tripType === "Honeymoon"
        ? "honeymoon"
        : entities.tripType === "Family Vacation"
        ? "family"
        : "general";
  }
  if (entities.destinationPreference) merged.destinationPreference = entities.destinationPreference;
  if (entities.preferredDestination) merged.preferredDestination = entities.preferredDestination;
  if (entities.travelDates) merged.travelDates = entities.travelDates;
  if (entities.tripDuration) merged.tripDuration = entities.tripDuration;
  if (entities.durationDays !== undefined) merged.durationDays = entities.durationDays;
  if (entities.travelGroup) merged.travelGroup = entities.travelGroup;
  if (entities.adultsCount !== undefined && entities.adultsCount !== null) {
    merged.adultsCount = entities.adultsCount;
  }
  if (entities.childrenCount !== undefined && entities.childrenCount !== null) {
    merged.childrenCount = entities.childrenCount;
  }
  if (entities.travellersCount) merged.travellersCount = entities.travellersCount;
  if (entities.travelBudget) merged.travelBudget = entities.travelBudget;
  if (entities.budgetPaise !== undefined) merged.budgetPaise = entities.budgetPaise;
  if (entities.budgetScope) merged.budgetScope = entities.budgetScope;
  if (entities.preferredExperiences?.length) {
    merged.preferredExperiences = Array.from(
      new Set([...(merged.preferredExperiences || []), ...entities.preferredExperiences])
    );
  }
  if (entities.customerRequirements) {
    merged.customerRequirements = entities.customerRequirements;
  }
  return merged;
}

export function processGuidedPlanningInput(rawInput, currentContext, knownDestinations = []) {
  const q = rawInput.trim().toLowerCase();
  const ctx = currentContext || createInitialTripContext();

  if (q === "__restart__" || q === "restart planning" || q === "start over" || q === "reset planner") {
    const restarted = { ...createInitialTripContext(), stage: "purpose" };
    return {
      nextContext: restarted,
      extractedEntities: {},
      response: buildStagePromptPayload(restarted),
    };
  }

  if (q === "__resume__") {
    const resumeStage = ctx.stage || determineNextUnansweredStage(ctx);
    const updated = { ...ctx, stage: resumeStage };
    return {
      nextContext: updated,
      extractedEntities: {},
      response: buildStagePromptPayload(updated),
    };
  }

  if (q === "__back__" || q === "go back" || q === "previous" || q === "modify preferences") {
    const prevStage = getPreviousStage(ctx.stage, ctx.flowType);
    if (!prevStage) {
      const restarted = { ...createInitialTripContext(), stage: "purpose" };
      return {
        nextContext: restarted,
        extractedEntities: {},
        response: buildStagePromptPayload(restarted),
      };
    }
    const updated = { ...ctx, stage: prevStage };
    return {
      nextContext: updated,
      extractedEntities: {},
      response: buildStagePromptPayload(updated),
    };
  }

  const entities = extractEntitiesFromInput(rawInput, knownDestinations, ctx.stage);

  // 1. Handle mid-conversation or post-summary natural corrections cleanly in-place
  if (isCorrectionMessage(rawInput, entities, ctx)) {
    const updated = mergeEntitiesIntoContext(ctx, entities);
    const nextStage = updated.stage === "complete" ? "complete" : determineNextUnansweredStage(updated);
    updated.stage = nextStage;
    return {
      nextContext: updated,
      extractedEntities: entities,
      response: buildStagePromptPayload(updated, {
        ackPrefix: buildAcknowledgement(updated, ["correction"]),
        includeDestSuggestions: Boolean(entities.preferredDestination || entities.destinationPreference),
      }),
    };
  }

  // 2. Entry points for guided flows (respecting all details provided in the initial message!)
  if (q === "plan my trip" || q === "start trip planner" || q === "plan a trip") {
    const merged = mergeEntitiesIntoContext(createInitialTripContext(), entities);
    merged.stage = determineNextUnansweredStage(merged);
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged),
    };
  }

  if (q === "honeymoon trips" || (!ctx.stage && entities.tripType === "Honeymoon")) {
    const merged = mergeEntitiesIntoContext(
      { ...createInitialTripContext(), tripType: "Honeymoon", travelGroup: "Couple", adultsCount: 2, travellersCount: 2, flowType: "honeymoon" },
      entities
    );
    merged.stage = determineNextUnansweredStage(merged, Boolean(entities.destinationPreference));
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged, { ackPrefix: "I'd love to help plan your honeymoon." }),
    };
  }

  if (q === "family holidays" || (!ctx.stage && entities.tripType === "Family Vacation")) {
    const merged = mergeEntitiesIntoContext(
      { ...createInitialTripContext(), tripType: "Family Vacation", travelGroup: "Family", flowType: "family" },
      entities
    );
    merged.stage = determineNextUnansweredStage(merged, Boolean(entities.destinationPreference));
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged, { ackPrefix: "Let's plan a wonderful trip for your family." }),
    };
  }

  // Natural multi-detail opening statement without "plan my trip" / "honeymoon" / "family"
  if (!ctx.stage && (entities.preferredDestination || (entities.durationDays && (entities.tripType || entities.destinationPreference || entities.budgetPaise)))) {
    const merged = mergeEntitiesIntoContext(createInitialTripContext(), entities);
    if (!merged.tripType) merged.tripType = "Custom Holiday";
    merged.stage = determineNextUnansweredStage(merged);
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged, { ackPrefix: buildAcknowledgement(merged) }),
    };
  }

  if (!ctx.stage || ctx.stage === "complete") {
    return null;
  }

  // 3. Conversational stage handlers
  if (ctx.stage === "purpose") {
    const chosen = matchSingleOption(rawInput, PURPOSE_OPTIONS) || entities.tripType;
    if (!chosen) return null;
    const merged = mergeEntitiesIntoContext(ctx, { ...entities, tripType: chosen });
    merged.stage = determineNextUnansweredStage(merged, Boolean(entities.destinationPreference));
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged, { ackPrefix: buildAcknowledgement(merged) }),
    };
  }

  if (ctx.stage === "destination_preference") {
    const pref = parseDestinationPreferenceEntity(rawInput);
    if (!pref) return null;
    const merged = mergeEntitiesIntoContext(ctx, { ...entities, destinationPreference: pref });
    if (pref === "Not Decided" && !merged.preferredDestination) {
      merged.preferredDestination = { name: "Suggested Options", slug: "" };
      merged.stage = determineNextUnansweredStage(merged);
      return {
        nextContext: merged,
        extractedEntities: entities,
        response: buildStagePromptPayload(merged, {
          ackPrefix: "No problem — here are active destinations on Roamy Vibes to inspire you.",
          includeDestSuggestions: true,
        }),
      };
    }
    merged.stage = determineNextUnansweredStage(merged, true);
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged),
    };
  }

  if (ctx.stage === "preferred_destination") {
    if (
      q.includes("suggest") ||
      q === "no" ||
      q === "nope" ||
      q.includes("no idea") ||
      q.includes("not sure") ||
      q.includes("anything")
    ) {
      const updated = mergeEntitiesIntoContext(ctx, {
        ...entities,
        preferredDestination: { name: "Suggested Options", slug: "" },
      });
      updated.stage = determineNextUnansweredStage(updated);
      return {
        nextContext: updated,
        extractedEntities: entities,
        response: buildStagePromptPayload(updated, {
          ackPrefix: "Certainly! I've pulled active destinations from Roamy Vibes for you to explore.",
          includeDestSuggestions: true,
        }),
      };
    }

    if (q.includes("decide duration first") || q.includes("skip")) {
      const updated = { ...ctx, preferredDestination: { name: "Flexible", slug: "" }, stage: "duration" };
      return {
        nextContext: updated,
        extractedEntities: entities,
        response: buildStagePromptPayload(updated),
      };
    }

    if (entities.preferredDestination || entities.tripDuration || entities.travelBudget || entities.travellersCount) {
      const merged = mergeEntitiesIntoContext(ctx, entities);
      merged.stage = determineNextUnansweredStage(merged);
      return {
        nextContext: merged,
        extractedEntities: entities,
        response: buildStagePromptPayload(merged, { ackPrefix: buildAcknowledgement(merged) }),
      };
    }

    if (rawInput.trim().length >= 2 && !/\?/.test(q)) {
      const updated = mergeEntitiesIntoContext(ctx, {
        preferredDestination: { name: rawInput.trim(), slug: "" },
        customerRequirements: rawInput.trim(),
      });
      updated.stage = determineNextUnansweredStage(updated);
      return {
        nextContext: updated,
        extractedEntities: entities,
        response: buildStagePromptPayload(updated, { ackPrefix: buildAcknowledgement(updated) }),
      };
    }
    return null;
  }

  if (ctx.stage === "duration") {
    const dur = parseDurationEntity(rawInput);
    if (!dur) return null;
    const merged = mergeEntitiesIntoContext(ctx, { ...entities, tripDuration: dur.label, durationDays: dur.days });
    merged.stage = determineNextUnansweredStage(merged);
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged, { ackPrefix: buildAcknowledgement(merged) }),
    };
  }

  if (ctx.stage === "travellers") {
    const trav = parseTravellersEntity(rawInput, "travellers");
    if (!trav) return null;
    const merged = mergeEntitiesIntoContext(ctx, { ...entities, ...trav });
    merged.stage = determineNextUnansweredStage(merged);
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged, { ackPrefix: buildAcknowledgement(merged) }),
    };
  }

  if (ctx.stage === "budget") {
    const b = parseBudgetEntity(rawInput);
    if (!b) return null;
    const merged = mergeEntitiesIntoContext(ctx, { ...entities, travelBudget: b.label, budgetPaise: b.paise });
    merged.stage = determineNextUnansweredStage(merged);
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged, { ackPrefix: buildAcknowledgement(merged) }),
    };
  }

  if (ctx.stage === "experiences") {
    const exps = parseExperiencesEntity(rawInput);
    if (exps.length === 0) return null;
    const merged = mergeEntitiesIntoContext(ctx, { ...entities, preferredExperiences: exps });
    merged.stage = "complete";
    return {
      nextContext: merged,
      extractedEntities: entities,
      response: buildStagePromptPayload(merged, { ackPrefix: buildAcknowledgement(merged) }),
    };
  }

  return null;
}

export function completeInterestsSelection(selectedInterests, currentContext) {
  const clean = (selectedInterests || []).filter(Boolean);
  const nextCtx = {
    ...(currentContext || createInitialTripContext()),
    preferredExperiences: clean.length > 0 ? clean : ["Relaxation"],
    stage: "complete",
  };
  return { nextContext: nextCtx, response: buildStagePromptPayload(nextCtx) };
}
