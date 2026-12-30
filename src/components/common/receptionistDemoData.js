import {
  clearTravelCatalogCache,
  fetchAllActiveDestinationsFlat,
  fetchAllPublishedPackagesCatalog,
  fetchAuthoritativePackageQuote,
  fetchDepartureAvailability,
  fetchPackageDepartures,
  fetchPackageDetailBySlug,
  fetchUpcomingGroupDepartures,
  submitAuthenticatedBooking,
  submitPublicEnquiryLead,
} from "../../services/travelCatalogService";
import {
  INTENTS,
  classifyTravelIntent,
  createInitialTripContext,
  mergeEntitiesIntoContext,
  processGuidedPlanningInput,
  resolveDestinationsPath,
  resolvePackageQueryFilters,
  resolvePackagesFilterPath,
} from "../../services/travelAssistantEngine";
import {
  buildBookingPayloadFromContext,
  buildLeadPayloadFromContext,
  buildSubmissionIdempotencyKey,
  clearBookingResumeFromSession,
  extractBookingFieldUpdates,
  getGroundedCancellationResponse,
  getNextCollectionStep,
  normalizeDepartureSnapshot,
  normalizePackageSnapshot,
  prefillCustomerFromAuth,
  saveBookingResumeToSession,
  validateBookingOrEnquiryContext,
} from "../../services/bookingWorkflowEngine";
import { formatINR } from "../../utils/formatter";
import {
  buildSpokenRecommendationSummary,
  comparePackages,
  scoreAndRankDepartures,
  scoreAndRankDestinations,
  scoreAndRankPackages,
} from "../../services/recommendationEngine";

export const WELCOME_BUBBLE_GREETING =
  "Hi! Welcome to Roamy Vibes! I'm your AI Travel Assistant. How can I help you today?";

export const CHAT_INITIAL_GREETING =
  "Welcome to Roamy Vibes! I'm your AI Travel Assistant. Tell me what kind of holiday you have in mind or pick an option below.";

export const QUICK_SUGGESTIONS = [
  "Plan My Trip",
  "Explore Destinations",
  "Find Holiday Packages",
  "Honeymoon Trips",
  "Family Holidays",
  "Group Tours",
  "Talk to Travel Expert",
];

export const VOICE_SAMPLE_PROMPTS = [
  "I want a honeymoon trip.",
  "Show me packages",
  "Show group tours",
];

export function formatMessageTime(date = new Date()) {
  try {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "Now";
  }
}

export function getPageGuidance(pathname, isAuthenticated = false) {
  if (pathname === "/") {
    return {
      key: "landing",
      title: "Roamy Vibes Overview",
      summary:
        "You're on the Roamy Vibes Landing Page featuring Destinations, Holiday Packages & AI Guide preview, Upcoming Group Tours, Company highlights, and the Enquiry section.",
      shortcuts: [
        { label: "Destinations Section", subtitle: "On this page", sectionId: "destinations" },
        { label: "Packages & AI Guide", subtitle: "On this page", sectionId: "packages" },
        { label: "Group Tours Preview", subtitle: "On this page", sectionId: "group-tours" },
        { label: "Company & Enquiry", subtitle: "On this page", sectionId: "company" },
      ],
    };
  }

  if (pathname === "/home") {
    return {
      key: "home",
      title: "Customer Home",
      summary:
        "You're on Customer Home! Explore audience cards, the 6-step Holiday Planner Wizard, Popular Packages, Group Tours, Trending Journeys, and Travel Consultation.",
      shortcuts: [
        { label: "Holiday Planner Wizard", subtitle: "Jump to #wizard", sectionId: "wizard" },
        { label: "Popular Packages", subtitle: "Jump to #popular-packages", sectionId: "popular-packages" },
        { label: "Travel Consultation", subtitle: "Jump to #enquiry-section", sectionId: "enquiry-section" },
      ],
    };
  }

  if (pathname === "/destinations" || pathname.startsWith("/destinations/")) {
    return {
      key: "destinations",
      title: "Destinations",
      summary:
        "You're on Destinations! Browse India, International, and Cruises hierarchy levels, regions, or use the live India destination map.",
      shortcuts: [
        { label: "Indian Destinations", subtitle: "/destinations/india", to: "/destinations/india" },
        { label: "International", subtitle: "/destinations/international", to: "/destinations/international" },
        { label: "Browse Packages", subtitle: "/packages", to: "/packages" },
      ],
    };
  }

  if (pathname === "/packages" || pathname.startsWith("/packages/")) {
    return {
      key: "packages",
      title: "Packages Directory",
      summary:
        "You're on Packages! Filter live published packages by category, duration, and budget.",
      shortcuts: [
        { label: "Couple & Honeymoon", subtitle: "Filter category", to: "/packages?category=couple" },
        { label: "Family Holiday", subtitle: "Filter category", to: "/packages?category=family" },
        { label: "Group Tours", subtitle: "/group-tours", to: "/group-tours" },
      ],
    };
  }

  if (pathname === "/group-tours" || pathname.startsWith("/group-tours/")) {
    return {
      key: "group-tours",
      title: "Group Tours",
      summary:
        "You're on Group Tours! Filter guaranteed fixed departures by category, departure city, month, destination, or tour leader language, and switch between Card View and Calendar View.",
      shortcuts: [
        { label: "Card View", subtitle: "Fixed departures", to: "/group-tours?view=cards" },
        { label: "Calendar View", subtitle: "By month", to: "/group-tours?view=calendar" },
        { label: "Talk to Travel Expert", subtitle: "/contact", to: "/contact" },
      ],
    };
  }

  if (pathname === "/company" || pathname === "/about") {
    return {
      key: "company",
      title: "Company",
      summary:
        "You're on Company covering About Us, History, Awards, Media, Testimonials, Careers, Blogs, and FAQs.",
      shortcuts: [
        { label: "Explore Packages", subtitle: "/packages", to: "/packages" },
        { label: "Contact Travel Desk", subtitle: "/contact", to: "/contact" },
      ],
    };
  }

  if (pathname === "/contact") {
    return {
      key: "contact",
      title: "Contact & Travel Desk",
      summary:
        "You're on Contact! Share your travel dates, destination, and group size in the Travel Enquiry Form for a callback.",
      shortcuts: [
        { label: "Jump to Enquiry Form", subtitle: "Focus form", sectionId: "contact-form" },
        { label: "Explore Packages", subtitle: "/packages", to: "/packages" },
      ],
    };
  }

  if (pathname === "/portal") {
    return {
      key: "portal",
      title: "Customer Portal",
      summary:
        "You're in your Customer Portal to review your trip bookings, payment status, invoices, and profile settings.",
      shortcuts: [
        { label: "My Bookings", subtitle: "Bookings view", to: "/portal" },
        { label: "Customer Profile", subtitle: "Profile settings", to: "/portal?tab=profile" },
        { label: "Explore Packages", subtitle: "/packages", to: "/packages" },
      ],
    };
  }

  return {
    key: "general",
    title: "Roamy Vibes",
    summary:
      "Tell me what trip you're dreaming about — I can recommend live destinations, published packages, group departures, and compare options.",
    shortcuts: [
      { label: "Home", subtitle: isAuthenticated ? "/home" : "/", to: isAuthenticated ? "/home" : "/" },
      { label: "Packages", subtitle: "/packages", to: "/packages" },
      { label: "Destinations", subtitle: "/destinations", to: "/destinations" },
    ],
  };
}

export function createInitialMessages({ whatsappNumber = "", isAuthenticated = false } = {}) {
  const homePath = isAuthenticated ? "/home" : "/";
  return [
    {
      id: `bot-init-${Date.now()}`,
      from: "bot",
      text: CHAT_INITIAL_GREETING,
      timestamp: formatMessageTime(),
      actions: [
        { label: "Plan My Trip", subtitle: "Guided planner", prompt: "Plan My Trip" },
        { label: "Explore Destinations", subtitle: "/destinations", to: "/destinations" },
        { label: "Find Holiday Packages", subtitle: "/packages", to: "/packages" },
        { label: "Group Tours", subtitle: "/group-tours", to: "/group-tours" },
        { label: "Talk to Travel Expert", subtitle: "/contact", to: "/contact" },
        { label: "Home", subtitle: homePath, to: homePath },
      ],
      includeWhatsapp: Boolean(whatsappNumber),
    },
  ];
}

function isExplicitNavigationPhrase(q) {
  return /\b(show|open|go to|take me|navigate|visit|explore|browse|view|see|discover|find)\b/.test(q);
}

export async function runSmartRecommendations({
  ctx,
  intent,
  needDestinations = false,
  needPackages = false,
  needDepartures = false,
  knownDestinations = [],
  offset = 0,
  sortMode = "recommended",
  baseText = "",
}) {
  const result = {
    recommendationStatus: null,
    matchedDestinations: [],
    matchedPackages: [],
    alternativePackages: [],
    matchedDepartures: [],
    budgetCompatibility: null,
    durationCompatibility: Boolean(ctx?.durationDays),
    catalogError: null,
    authExpired: false,
    emptyNote: "",
    text: baseText,
    spokenSummary: baseText,
    followUpPills: [],
  };

  let allDestinations = knownDestinations;
  if (allDestinations.length === 0 && (needDestinations || needPackages || needDepartures)) {
    const dRes = await fetchAllActiveDestinationsFlat();
    if (!dRes.ok) {
      result.catalogError = dRes.error;
      result.authExpired = Boolean(dRes.authExpired);
      result.recommendationStatus = "error";
      result.spokenSummary = `Unable to reach Roamy Vibes live destinations right now: ${dRes.error}`;
      return result;
    }
    allDestinations = dRes.data;
  }

  if (needDestinations) {
    const { matchedDestinations } = scoreAndRankDestinations(allDestinations, ctx);
    result.matchedDestinations = matchedDestinations;
    result.recommendationStatus =
      matchedDestinations.length > 0 ? "destinations_matched" : "no_results";
  }

  if (needPackages) {
    const pkgCatalogRes = await fetchAllPublishedPackagesCatalog();
    if (!pkgCatalogRes.ok) {
      result.catalogError = pkgCatalogRes.error;
      result.authExpired = Boolean(pkgCatalogRes.authExpired);
      result.recommendationStatus = "error";
      result.spokenSummary = `Unable to load published packages right now: ${pkgCatalogRes.error}`;
      return result;
    }

    const scored = scoreAndRankPackages(
      pkgCatalogRes.data.items,
      ctx,
      allDestinations,
      { sortMode }
    );
    result.recommendationStatus = scored.recommendationStatus;
    result.budgetCompatibility = scored.budgetAnalysis;

    const pool =
      scored.exactMatches.length > 0
        ? scored.exactMatches
        : scored.allRanked;
    const safeOffset = offset < pool.length ? offset : 0;
    const primarySlice = pool.slice(safeOffset, safeOffset + 3);

    if (scored.exactMatches.length > 0) {
      result.matchedPackages = primarySlice;
      result.alternativePackages = scored.alternatives.slice(0, 2);
    } else if (pool.length > 0) {
      result.matchedPackages = primarySlice;
      result.emptyNote =
        "No published package matched every single filter exactly — showing the closest verified Roamy Vibes alternatives with differences noted below.";
    } else {
      result.emptyNote =
        "No published packages are currently available matching these criteria. Please modify your preferences or speak with our travel team.";
    }

    if (result.matchedPackages.length > 0) {
      const topPkg = result.matchedPackages[0].pkg;
      const followUps = [];
      if (pool.length > safeOffset + 3) followUps.push("Show me more");
      if (result.matchedPackages.length >= 2) followUps.push("Compare these packages");
      followUps.push("Cheapest option", "More luxury options", "Show group tours");
      result.followUpPills = followUps;

      if (!baseText || scored.exactMatches.length === 0) {
        result.text =
          scored.exactMatches.length > 0
            ? `${baseText ? `${baseText} ` : ""}Would you like to explore ${topPkg.title}, compare options, or look at something more affordable?`
            : "I didn't find an exact match for all filters, so here are the closest published Roamy Vibes options. Would you like to adjust your budget or destination?";
      }
    }
  }

  if (needDepartures) {
    const depRes = await fetchUpcomingGroupDepartures({ page_size: 12 });
    if (!depRes.ok) {
      result.catalogError = depRes.error;
      result.authExpired = Boolean(depRes.authExpired);
      result.recommendationStatus = "error";
      return result;
    }
    const rankedDeps = scoreAndRankDepartures(depRes.data.items, ctx, allDestinations);
    result.matchedDepartures = rankedDeps.slice(0, 3);
    if (!result.recommendationStatus) {
      result.recommendationStatus =
        rankedDeps.length > 0 ? "departures_matched" : "no_results";
    }
    if (rankedDeps.length === 0) {
      result.emptyNote =
        "No upcoming published group departures are currently listed for those filters. You can view the Group Tours calendar or consult a travel specialist.";
    } else if (result.followUpPills.length === 0) {
      result.followUpPills = ["Explore Packages", "Talk to Travel Expert", "Restart Planning"];
    }
  }

  result.spokenSummary = buildSpokenRecommendationSummary({
    rankedPackages: result.matchedPackages,
    rankedDestinations: result.matchedDestinations,
    budgetAnalysis: result.budgetCompatibility,
  });

  return result;
}

function buildStandardContract({
  replyPayload,
  intent,
  extractedEntities = {},
  nextContext,
  recOutcome = null,
  comparison = null,
  humanHandoffRequired = false,
}) {
  const filters =
    replyPayload.shouldFetchPackages || intent === INTENTS.FIND_HOLIDAY_PACKAGES
      ? resolvePackageQueryFilters(nextContext)
      : null;

  const finalText = recOutcome?.text || replyPayload.text;
  const ctx = nextContext || createInitialTripContext();
  const submissionStatus =
    ctx.submissionType === "booking"
      ? ctx.bookingSubmissionStatus || "idle"
      : ctx.submissionType === "enquiry"
      ? ctx.enquirySubmissionStatus || "idle"
      : "idle";
  const confirmationRequired =
    ctx.bookingWorkflowStage === "booking_review" ||
    ctx.bookingWorkflowStage === "customer_confirmation";

  const msg = {
    id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    from: "bot",
    timestamp: formatMessageTime(),
    ...replyPayload,
    text: finalText,
    spokenSummary: recOutcome?.spokenSummary || replyPayload.spokenSummary || finalText,
    liveDestinations: recOutcome?.matchedDestinations || replyPayload.liveDestinations || [],
    liveRankedPackages: recOutcome?.matchedPackages || [],
    liveDepartures: recOutcome?.matchedDepartures || [],
    budgetAnalysis: recOutcome?.budgetCompatibility || null,
    comparison,
    catalogError: recOutcome?.catalogError || null,
    authExpired: Boolean(recOutcome?.authExpired),
    emptyNote: recOutcome?.emptyNote || "",
    followUpPills: recOutcome?.followUpPills || replyPayload.followUpPills || [],
    // Phase 3D UI metadata
    bookingWorkflowStage: ctx.bookingWorkflowStage || null,
    selectedPackageCard: replyPayload.selectedPackageCard || null,
    selectedDepartureCard: replyPayload.selectedDepartureCard || null,
    bookingReview: replyPayload.bookingReview || null,
    submissionResult: replyPayload.submissionResult || null,
    validationErrors: replyPayload.validationErrors || null,
    customerConfirmationRequired: confirmationRequired,
  };

  return {
    // Phase 3B + Phase 3C + Phase 3D standardized contract
    responseText: finalText,
    spokenSummary: recOutcome?.spokenSummary || replyPayload.spokenSummary || finalText,
    detectedIntent: intent,
    extractedEntities,
    updatedTripContext: ctx,
    nextContext: ctx,
    currentStage: ctx.stage || null,
    nextQuestion: replyPayload.nextQuestion || null,
    catalogRetrievalRequirement: {
      destinations: Boolean(replyPayload.shouldFetchDestinations),
      packages: Boolean(replyPayload.shouldFetchPackages || intent === INTENTS.FIND_HOLIDAY_PACKAGES),
      departures: Boolean(replyPayload.shouldFetchDepartures),
      filters,
    },
    recommendationStatus: recOutcome?.recommendationStatus || null,
    matchedDestinations: recOutcome?.matchedDestinations || [],
    matchedPackages: recOutcome?.matchedPackages || [],
    matchedDepartures: recOutcome?.matchedDepartures || [],
    rankingScores: (recOutcome?.matchedPackages || []).map((r) => ({
      slug: r.pkg.slug,
      score: r.score,
    })),
    matchExplanations: (recOutcome?.matchedPackages || []).map((r) => ({
      slug: r.pkg.slug,
      reasons: r.matchReasons,
      mismatchNotes: r.mismatchNotes,
    })),
    budgetCompatibility: recOutcome?.budgetCompatibility || null,
    durationCompatibility: recOutcome?.durationCompatibility ?? null,
    // Phase 3D contract fields
    bookingWorkflowStage: ctx.bookingWorkflowStage || null,
    selectedPackage: ctx.selectedPackage || null,
    selectedDeparture: ctx.selectedDeparture || null,
    travellerDetails: {
      name: ctx.customerDetails?.name || null,
      email: ctx.customerDetails?.email || null,
      phone: ctx.customerDetails?.phone || null,
      adults: ctx.adultsCount ?? null,
      children: ctx.childrenCount ?? 0,
      preferredDate: ctx.selectedDeparture?.startDate || ctx.preferredTravelDateISO || ctx.travelDates || null,
      alternateDate: ctx.alternateDate || null,
      specialRequirements: ctx.customerRequirements || null,
    },
    validationErrors: replyPayload.validationErrors || null,
    submissionType: ctx.submissionType || null,
    submissionStatus,
    enquiryReference: ctx.enquiryReference || null,
    bookingReference: ctx.bookingReference || null,
    customerConfirmationRequired: confirmationRequired,
    suggestedActions: replyPayload.summaryActions || replyPayload.actions || [],
    comparisonInformation: comparison,
    completionStatus: replyPayload.completionStatus || "in_progress",
    humanHandoffRequired,
    intent,
    reply: msg,
  };
}

function findMatchingPackageFromInput(rawInput, activeCtx, catalogItems = []) {
  const q = rawInput.toLowerCase();
  const pool = [...(activeCtx.lastRecommendedPackages || []), ...(catalogItems || [])];
  let best = null;
  let bestLen = 0;
  for (const pkg of pool) {
    if (!pkg) continue;
    const title = String(pkg.title || "").toLowerCase();
    const slug = String(pkg.slug || "").toLowerCase();
    const dest = String(pkg.destination?.name || "").toLowerCase();
    if (slug && q.includes(slug) && slug.length > bestLen) {
      best = pkg;
      bestLen = slug.length;
    } else if (title && q.includes(title) && title.length > bestLen) {
      best = pkg;
      bestLen = title.length;
    } else if (dest && dest.length >= 4 && q.includes(dest.split("(")[0].trim()) && dest.length > bestLen) {
      best = pkg;
      bestLen = dest.length;
    }
  }
  return best || (activeCtx.selectedPackage ? { id: activeCtx.selectedPackageId, slug: activeCtx.selectedPackageSlug } : null) || (activeCtx.lastRecommendedPackages || [])[0] || null;
}

async function prepareBookingReviewTurn(nextCtx, { mode = "enquiry", isAuthenticated = false, user = null, ackText = "" } = {}) {
  let ctx = prefillCustomerFromAuth({ ...nextCtx, submissionType: mode }, user);
  const step = getNextCollectionStep(ctx, mode);

  if (step.field !== "confirm") {
    ctx = {
      ...ctx,
      bookingWorkflowStage: step.stage,
      activeCollectionField: step.field,
    };
    const quickPills =
      step.field === "specialRequirements"
        ? ["None", "Modify Dates", "Cancel Workflow"]
        : ["Modify Details", "Cancel Workflow"];
    return {
      ctx,
      payload: {
        text: `${ackText ? `${ackText} ` : ""}${step.prompt}`,
        nextQuestion: step.prompt,
        followUpPills: quickPills,
        completionStatus: "collecting_traveller_details",
      },
    };
  }

  // Revalidate authoritative quote & live departure seats before showing confirmation card
  let quoteData = ctx.quoteSnapshot;
  if (ctx.selectedPackageId) {
    const qRes = await fetchAuthoritativePackageQuote(ctx.selectedPackageId, {
      adults: ctx.adultsCount || 2,
      children: ctx.childrenCount || 0,
      children_with_bed: ctx.childrenCount || 0,
      children_no_bed: 0,
      single_rooms: 0,
      room_type: "twin",
      departure_id: ctx.selectedDepartureId || null,
    });
    if (qRes.ok && qRes.data) {
      quoteData = qRes.data;
    }
  }

  let depSnap = ctx.selectedDeparture;
  let seatIssue = null;
  if (ctx.selectedDepartureId) {
    const depRes = await fetchDepartureAvailability(ctx.selectedDepartureId);
    if (depRes.ok && depRes.data) {
      depSnap = normalizeDepartureSnapshot(depRes.data, ctx.selectedPackage);
      const totalNeed = (ctx.adultsCount || 2) + (ctx.childrenCount || 0);
      if (depSnap.salesClosed || depSnap.status === "SOLD_OUT") {
        seatIssue = "This departure is currently closed or sold out for online booking.";
      } else if (typeof depSnap.seatsLeft === "number" && totalNeed > depSnap.seatsLeft) {
        seatIssue = `Only ${depSnap.seatsLeft} seat${depSnap.seatsLeft === 1 ? "" : "s"} left on this departure, which is fewer than your ${totalNeed} travellers.`;
      }
    }
  }

  ctx = {
    ...ctx,
    selectedDeparture: depSnap,
    quoteSnapshot: quoteData,
    bookingWorkflowStage: mode === "booking" && !isAuthenticated ? "booking_review" : "customer_confirmation",
    activeCollectionField: "confirm",
  };

  if (mode === "booking" && !isAuthenticated) {
    saveBookingResumeToSession({ ...ctx, pendingResumeAfterLogin: true });
    return {
      ctx: { ...ctx, pendingResumeAfterLogin: true },
      payload: {
        text: "Your booking details and package selection are saved. Please log in to your Roamy Vibes account to submit this authenticated booking request, and you will resume right here.",
        spokenSummary: "Please sign in to your Roamy Vibes account to complete this booking request. Your selected package and details are preserved.",
        bookingReview: {
          mode,
          packageInfo: ctx.selectedPackage,
          departureInfo: depSnap,
          travellerDetails: {
            ...ctx.customerDetails,
            adults: ctx.adultsCount || 2,
            children: ctx.childrenCount || 0,
            travelDate: depSnap?.startDate || ctx.preferredTravelDateISO || ctx.travelDates || "To be finalized",
            specialRequirements: ctx.customerRequirements || "None",
          },
          quote: quoteData,
          seatIssue,
          requiresAuth: true,
        },
        actions: [
          { label: "Log In to Complete Booking", subtitle: "/login (resumes booking)", to: "/login", loginFrom: "/home" },
          { label: "Submit as Public Enquiry Instead", subtitle: "No login needed", prompt: "__switch_to_enquiry__" },
        ],
        followUpPills: ["Modify Details", "Cancel Workflow"],
        completionStatus: "auth_required",
      },
    };
  }

  if (mode === "booking" && seatIssue) {
    return {
      ctx,
      payload: {
        text: `${seatIssue} You can adjust traveller count, choose another departure, or send a custom enquiry.`,
        bookingReview: {
          mode,
          packageInfo: ctx.selectedPackage,
          departureInfo: depSnap,
          travellerDetails: {
            ...ctx.customerDetails,
            adults: ctx.adultsCount || 2,
            children: ctx.childrenCount || 0,
            travelDate: depSnap?.startDate || ctx.preferredTravelDateISO || ctx.travelDates,
            specialRequirements: ctx.customerRequirements || "None",
          },
          quote: quoteData,
          seatIssue,
        },
        followUpPills: ["Submit as Public Enquiry", "Change my selection", "Modify Details"],
        completionStatus: "seat_unavailable",
      },
    };
  }

  const promptText =
    mode === "booking"
      ? "Please review your travel details. Would you like me to submit this booking request?"
      : "Please review your enquiry details. Would you like me to submit this enquiry?";

  return {
    ctx,
    payload: {
      text: `${ackText ? `${ackText} ` : ""}${promptText}`,
      spokenSummary: promptText,
      nextQuestion: promptText,
      bookingReview: {
        mode,
        packageInfo: ctx.selectedPackage,
        departureInfo: depSnap,
        travellerDetails: {
          ...ctx.customerDetails,
          adults: ctx.adultsCount || 2,
          children: ctx.childrenCount || 0,
          travelDate: depSnap?.startDate || ctx.preferredTravelDateISO || ctx.travelDates || "Flexible",
          alternateDate: ctx.alternateDate || null,
          specialRequirements: ctx.customerRequirements || "None",
        },
        quote: quoteData,
        seatIssue: null,
        requiresAuth: false,
      },
      followUpPills: ["Confirm & Submit", "Modify Details", "Cancel Booking Request"],
      completionStatus: "awaiting_confirmation",
    },
  };
}

function appendResumePlanningHintIfActive(replyPayload, activeCtx) {
  if (!activeCtx?.stage || activeCtx.stage === "complete") {
    return replyPayload;
  }
  const existingActions = replyPayload.actions || [];
  return {
    ...replyPayload,
    text: `${replyPayload.text} Whenever you're ready, we can continue your ${
      activeCtx.tripType || "holiday"
    } plan.`,
    actions: [
      ...existingActions,
      { label: "Continue Trip Plan", subtitle: `Resume (${activeCtx.tripType || "planner"})`, prompt: "__resume__" },
    ],
  };
}

export async function resolveAssistantConversationTurn(
  rawInput,
  { pathname = "/", isAuthenticated = false, user = null, whatsappNumber = "", tripContext } = {}
) {
  const q = rawInput.trim().toLowerCase();
  let activeCtx = tripContext || createInitialTripContext();
  if (isAuthenticated && user) {
    activeCtx = prefillCustomerFromAuth(activeCtx, user);
  }

  // Support Retry after network/API error
  if (q === "__retry__" || q === "retry") {
    clearTravelCatalogCache();
    if (
      activeCtx.bookingWorkflowStage === "failure" &&
      activeCtx.submissionType
    ) {
      return resolveAssistantConversationTurn("__confirm_submit__", {
        pathname,
        isAuthenticated,
        user,
        whatsappNumber,
        tripContext: activeCtx,
      });
    }
    const lastQ = activeCtx.lastRecommendationQuery;
    if (lastQ) {
      return resolveAssistantConversationTurn(lastQ, {
        pathname,
        isAuthenticated,
        user,
        whatsappNumber,
        tripContext: activeCtx,
      });
    }
  }

  // Resume authenticated booking review seamlessly after /login
  if (q === "__resume_booking_after_login__" && activeCtx.selectedPackageId) {
    const cleanCtx = { ...activeCtx, pendingResumeAfterLogin: false };
    const { ctx: reviewedCtx, payload } = await prepareBookingReviewTurn(cleanCtx, {
      mode: cleanCtx.submissionType || "booking",
      isAuthenticated,
      user,
      ackText: "Welcome back! I've revalidated your selected package and live pricing.",
    });
    return buildStandardContract({
      replyPayload: payload,
      intent: INTENTS.BOOKING_ASSISTANCE,
      nextContext: reviewedCtx,
    });
  }

  const destSnapshotRes = await fetchAllActiveDestinationsFlat();
  const knownDestinations = destSnapshotRes.ok ? destSnapshotRes.data : [];

  // Truthful Q&A on cancellation policy while preserving booking context
  if (
    q.includes("cancellation policy") ||
    q.includes("refund policy") ||
    q.includes("booking conditions")
  ) {
    const policyText = getGroundedCancellationResponse(activeCtx);
    return buildStandardContract({
      replyPayload: {
        text: policyText,
        spokenSummary: policyText,
        followUpPills: activeCtx.selectedPackageId
          ? ["Continue Review", "Talk to Travel Expert"]
          : ["Find Holiday Packages", "Talk to Travel Expert"],
        actions: [{ label: "Customer Portal", subtitle: "/portal", to: "/portal" }],
      },
      intent: INTENTS.FOLLOW_UP,
      nextContext: activeCtx,
    });
  }

  // Cancel / Restart active booking or enquiry workflow safely
  if (
    q === "__cancel_booking__" ||
    q === "cancel booking request" ||
    q === "cancel workflow" ||
    (activeCtx.bookingWorkflowStage === "customer_confirmation" &&
      /^(no|nope|dont submit|don't submit|cancel)$/i.test(q))
  ) {
    const cancelledCtx = {
      ...activeCtx,
      bookingWorkflowStage: activeCtx.selectedPackageId ? "package_selected" : null,
      activeCollectionField: null,
      pendingResumeAfterLogin: false,
    };
    clearBookingResumeFromSession();
    return buildStandardContract({
      replyPayload: {
        text: "No problem — I have not submitted anything. Your selected package and details are still here if you'd like to modify any field or choose a different holiday.",
        followUpPills: activeCtx.selectedPackageId
          ? ["Modify Details", "Change my selection", "Restart Workflow"]
          : ["Find Holiday Packages", "Plan My Trip"],
        completionStatus: "cancelled_by_customer",
      },
      intent: INTENTS.BOOKING_ASSISTANCE,
      nextContext: cancelledCtx,
    });
  }

  if (q === "restart workflow") {
    clearBookingResumeFromSession();
    const freshCtx = {
      ...createInitialTripContext(),
      customerDetails: activeCtx.customerDetails,
    };
    return buildStandardContract({
      replyPayload: {
        text: "I've reset the booking workflow while keeping you ready to explore fresh packages or group departures.",
        followUpPills: ["Find Holiday Packages", "Show group tours", "Plan My Trip"],
      },
      intent: INTENTS.BOOKING_ASSISTANCE,
      nextContext: freshCtx,
    });
  }

  // Handle explicit departure selection ("__select_departure__:<id>")
  if (q.startsWith("__select_departure__:")) {
    const depId = Number(rawInput.split(":")[1]);
    const depRes = await fetchDepartureAvailability(depId);
    if (!depRes.ok || !depRes.data) {
      return buildStandardContract({
        replyPayload: {
          text: `Unable to load live departure availability right now (${depRes.error || "unavailable"}).`,
          actions: [{ label: "Group Tours", subtitle: "/group-tours", to: "/group-tours" }],
        },
        intent: INTENTS.GROUP_TOURS,
        nextContext: activeCtx,
      });
    }
    const depSnap = normalizeDepartureSnapshot(depRes.data);
    let pkgSnap = activeCtx.selectedPackage;
    if (depSnap.packageSlug || depSnap.packageId) {
      const pRes = await fetchPackageDetailBySlug(depSnap.packageSlug || depSnap.packageId);
      if (pRes.ok && pRes.data) {
        pkgSnap = normalizePackageSnapshot(pRes.data);
      }
    }
    const nextCtx = {
      ...activeCtx,
      selectedPackage: pkgSnap,
      selectedPackageId: pkgSnap?.id || depSnap.packageId,
      selectedPackageSlug: pkgSnap?.slug || depSnap.packageSlug || null,
      selectedDeparture: depSnap,
      selectedDepartureId: depSnap.id,
      preferredTravelDateISO: depSnap.startDate || activeCtx.preferredTravelDateISO,
      travelDates: depSnap.startDate || activeCtx.travelDates,
      bookingWorkflowStage: "package_selected",
      submissionType: null,
      enquirySubmissionStatus: "idle",
      bookingSubmissionStatus: "idle",
    };
    const depText = `Selected departure for ${pkgSnap?.title || "Group Tour"} departing ${depSnap.startDate}${
      depSnap.departureCity ? ` from ${depSnap.departureCity}` : ""
    }.${
      typeof depSnap.seatsLeft === "number"
        ? ` Live availability shows ${depSnap.seatsLeft} seat${depSnap.seatsLeft === 1 ? "" : "s"} left (not reserved until booking is submitted).`
        : ""
    } Would you like to book this departure or submit an enquiry?`;
    return buildStandardContract({
      replyPayload: {
        text: depText,
        spokenSummary: depText,
        selectedPackageCard: pkgSnap,
        selectedDepartureCard: depSnap,
        followUpPills: ["Book this package", "Submit Enquiry", "Change my selection"],
      },
      intent: INTENTS.BOOKING_ASSISTANCE,
      nextContext: nextCtx,
    });
  }

  // Handle package selection ("__select_package__:<slug>", "I like this package", "Tell me more", "Book this package", "Submit Enquiry")
  const explicitSelectPrefix = q.startsWith("__select_package__:");
  const explicitBookAction =
    q === "__start_booking__" ||
    q.includes("book this package") ||
    q.includes("i want to book") ||
    q === "book now" ||
    q === "start booking";
  const explicitEnquiryAction =
    q === "__start_enquiry__" ||
    q === "__switch_to_enquiry__" ||
    q === "submit enquiry" ||
    q === "submit as public enquiry" ||
    q.includes("enquire about");
  const isTellMeMore =
    q.includes("i like this package") ||
    q.includes("interested in this") ||
    q.includes("tell me more") ||
    q === "select package";

  if (explicitSelectPrefix || explicitBookAction || explicitEnquiryAction || isTellMeMore) {
    let targetSlug = explicitSelectPrefix ? rawInput.split(":")[1]?.trim() : null;
    if (!targetSlug) {
      let matchedPkg = findMatchingPackageFromInput(rawInput, activeCtx, []);
      if (!matchedPkg && !activeCtx.selectedPackageSlug) {
        const catRes = await fetchAllPublishedPackagesCatalog();
        if (catRes.ok) {
          matchedPkg = findMatchingPackageFromInput(rawInput, activeCtx, catRes.data.items);
        }
      }
      targetSlug = matchedPkg?.slug || matchedPkg?.id || activeCtx.selectedPackageSlug || activeCtx.selectedPackageId;
    }

    if (!targetSlug) {
      return buildStandardContract({
        replyPayload: {
          text: "Let's pick a published package first so I can pull live pricing and inclusions for you. Which destination or holiday style would you like?",
          followUpPills: ["Find Holiday Packages", "Show group tours", "Plan My Trip"],
        },
        intent: INTENTS.FIND_HOLIDAY_PACKAGES,
        nextContext: activeCtx,
      });
    }

    const detailRes = await fetchPackageDetailBySlug(targetSlug);
    if (!detailRes.ok || !detailRes.data) {
      return buildStandardContract({
        replyPayload: {
          text: `I could not retrieve live package details right now (${detailRes.error || "unavailable"}). You can browse packages directly or retry.`,
          actions: [{ label: "Browse Packages", subtitle: "/packages", to: "/packages" }],
        },
        intent: INTENTS.BOOKING_ASSISTANCE,
        nextContext: activeCtx,
      });
    }

    const pkgSnap = normalizePackageSnapshot(detailRes.data);
    const samePackage = Number(activeCtx.selectedPackageId) === Number(pkgSnap.id);
    const nextCtxBase = {
      ...activeCtx,
      selectedPackage: pkgSnap,
      selectedPackageId: pkgSnap.id,
      selectedPackageSlug: pkgSnap.slug,
      selectedDeparture: samePackage ? activeCtx.selectedDeparture : null,
      selectedDepartureId: samePackage ? activeCtx.selectedDepartureId : null,
      quoteSnapshot: null,
      enquirySubmissionStatus: "idle",
      bookingSubmissionStatus: "idle",
      bookingWorkflowStage: "package_selected",
    };

    if (explicitBookAction || explicitEnquiryAction) {
      const targetMode = explicitEnquiryAction ? "enquiry" : "booking";
      const { ctx: stepCtx, payload } = await prepareBookingReviewTurn(nextCtxBase, {
        mode: targetMode,
        isAuthenticated,
        user,
        ackText: `Selected ${pkgSnap.title} (${pkgSnap.durationDays}D/${pkgSnap.durationNights}N${
          pkgSnap.basePricePaise ? `, from ${formatINR(pkgSnap.basePricePaise)}/person` : ""
        }).`,
      });
      return buildStandardContract({
        replyPayload: { ...payload, selectedPackageCard: pkgSnap },
        intent: INTENTS.BOOKING_ASSISTANCE,
        nextContext: stepCtx,
      });
    }

    const depsRes = await fetchPackageDepartures(pkgSnap.id);
    const upcomingDeps = depsRes.ok && Array.isArray(depsRes.data) ? depsRes.data.slice(0, 2) : [];
    const summaryLine = `${pkgSnap.title}${
      pkgSnap.destinationName ? ` in ${pkgSnap.destinationName}` : ""
    } is a ${pkgSnap.durationDays}-day itinerary${
      pkgSnap.basePricePaise ? ` starting from ${formatINR(pkgSnap.basePricePaise)} per person` : ""
    }. Would you like to book this package, submit an enquiry, or compare another option?`;

    return buildStandardContract({
      replyPayload: {
        text: summaryLine,
        spokenSummary: summaryLine,
        selectedPackageCard: { ...pkgSnap, upcomingDepartures: upcomingDeps },
        followUpPills: [
          "Book this package",
          "Submit Enquiry",
          "Show another package",
          "Change my selection",
        ],
        actions: [
          { label: `Open ${pkgSnap.title}`, subtitle: `/packages/${pkgSnap.slug}`, to: `/packages/${pkgSnap.slug}` },
        ],
      },
      intent: INTENTS.BOOKING_ASSISTANCE,
      nextContext: nextCtxBase,
    });
  }

  // Change / switch package while preserving traveller info
  if (q === "change my selection" || q === "change package" || q === "show another package") {
    const nextOffset = (activeCtx.recommendationOffset || 0) + 1;
    const swappedCtx = {
      ...activeCtx,
      selectedPackage: null,
      selectedPackageId: null,
      selectedPackageSlug: null,
      selectedDeparture: null,
      selectedDepartureId: null,
      quoteSnapshot: null,
      bookingWorkflowStage: null,
      activeCollectionField: null,
      recommendationOffset: q === "show another package" ? nextOffset : activeCtx.recommendationOffset,
    };
    const rec = await runSmartRecommendations({
      ctx: swappedCtx,
      intent: INTENTS.FIND_HOLIDAY_PACKAGES,
      needPackages: true,
      knownDestinations,
      offset: q === "show another package" ? nextOffset : 0,
      sortMode: swappedCtx.sortPreference || "recommended",
      baseText:
        "I've kept all your traveller and contact details intact. Here are published packages you can select instead:",
    });
    swappedCtx.lastRecommendedPackages = rec.matchedPackages.map((r) => r.pkg);
    return buildStandardContract({
      replyPayload: {
        text: rec.text,
        shouldFetchPackages: true,
        completionStatus: "ready_for_recommendations",
      },
      intent: INTENTS.FIND_HOLIDAY_PACKAGES,
      nextContext: swappedCtx,
      recOutcome: rec,
    });
  }

  // Handle Modify Details / Edit Travel Date
  if (q === "modify details" || q === "modify" || q === "modify dates" || q === "can i change the travel date?") {
    const editCtx = {
      ...activeCtx,
      bookingWorkflowStage: "travel_preferences",
      activeCollectionField: q.includes("date") ? "preferredDate" : "adults",
      ...(q.includes("date") ? { preferredTravelDateISO: null, travelDates: null } : {}),
    };
    const askText = q.includes("date")
      ? "Sure — what new preferred travel date would you like? (e.g., 2027-07-15)"
      : "Sure! Tell me what you'd like to update (for example: '3 adults', 'add 1 child', 'date 2027-07-15', or updated phone/email).";
    return buildStandardContract({
      replyPayload: {
        text: askText,
        nextQuestion: askText,
        followUpPills: ["Continue Review", "Cancel Workflow"],
      },
      intent: INTENTS.BOOKING_ASSISTANCE,
      nextContext: editCtx,
    });
  }

  // Handle Explicit Submission Confirmation (__confirm_submit__ or affirmative in confirmation stage)
  const isConfirmationStage =
    activeCtx.bookingWorkflowStage === "customer_confirmation" ||
    activeCtx.bookingWorkflowStage === "booking_review";
  const isExplicitConfirm =
    q === "__confirm_submit__" ||
    q === "confirm & submit" ||
    q === "submit booking" ||
    q === "submit this booking" ||
    q === "continue review" ||
    (isConfirmationStage &&
      /^(yes|yeah|yep|confirm|submit|proceed|go ahead|ok|okay|do it|book it)\b/i.test(q));

  if (isExplicitConfirm && activeCtx.selectedPackageId) {
    if (q === "continue review") {
      const { ctx: reviewedCtx, payload } = await prepareBookingReviewTurn(activeCtx, {
        mode: activeCtx.submissionType || "enquiry",
        isAuthenticated,
        user,
      });
      return buildStandardContract({
        replyPayload: payload,
        intent: INTENTS.BOOKING_ASSISTANCE,
        nextContext: reviewedCtx,
      });
    }

    const mode = activeCtx.submissionType || "enquiry";
    const validationErrors = validateBookingOrEnquiryContext(activeCtx, mode);
    if (Object.keys(validationErrors).length > 0) {
      const firstErr = Object.values(validationErrors)[0];
      return buildStandardContract({
        replyPayload: {
          text: `${firstErr} Please update the details before submitting.`,
          validationErrors,
          followUpPills: ["Modify Details", "Cancel Workflow"],
        },
        intent: INTENTS.BOOKING_ASSISTANCE,
        nextContext: activeCtx,
      });
    }

    const idempotencyKey = buildSubmissionIdempotencyKey(mode, activeCtx);

    if (mode === "enquiry") {
      if (
        activeCtx.enquirySubmissionStatus === "submitting" ||
        (activeCtx.enquirySubmissionStatus === "submitted" &&
          activeCtx.lastSubmittedEnquiryKey === idempotencyKey)
      ) {
        return buildStandardContract({
          replyPayload: {
            text: `Your enquiry (${activeCtx.enquiryReference || "received"}) has already been recorded for these exact details — no duplicate enquiry was created.`,
            submissionResult: {
              type: "enquiry",
              reference: activeCtx.enquiryReference,
              duplicatePrevented: true,
            },
            actions: [{ label: "Browse Packages", subtitle: "/packages", to: "/packages" }],
          },
          intent: INTENTS.BOOKING_ASSISTANCE,
          nextContext: activeCtx,
        });
      }

      const leadPayload = buildLeadPayloadFromContext(activeCtx);
      const leadRes = await submitPublicEnquiryLead(leadPayload, {
        packageId: activeCtx.selectedPackageId,
        departureId: activeCtx.selectedDepartureId,
      });

      if (!leadRes.ok || !leadRes.data) {
        const errCtx = {
          ...activeCtx,
          bookingWorkflowStage: "failure",
          enquirySubmissionStatus: "error",
        };
        return buildStandardContract({
          replyPayload: {
            text: `I could not submit your enquiry right now (${leadRes.error || "network error"}). You can retry or contact our travel team directly.`,
            submissionResult: { type: "enquiry", error: leadRes.error || "Request failed" },
            followUpPills: ["Retry", "Modify Details"],
            actions: [{ label: "Contact Travel Desk", subtitle: "/contact", to: "/contact" }],
            includeWhatsapp: Boolean(whatsappNumber),
          },
          intent: INTENTS.BOOKING_ASSISTANCE,
          nextContext: errCtx,
        });
      }

      const refStr = `#${leadRes.data.id}`;
      const successCtx = {
        ...activeCtx,
        bookingWorkflowStage: "success",
        activeCollectionField: null,
        enquirySubmissionStatus: "submitted",
        enquiryReference: refStr,
        lastSubmittedEnquiryKey: idempotencyKey,
      };
      const doneText = `Your travel enquiry (${refStr}, status: ${leadRes.data.status}) has been submitted to our Roamy Vibes concierge team. Please note this is an enquiry request rather than a confirmed booking — a travel specialist will follow up with your itinerary options.`;
      return buildStandardContract({
        replyPayload: {
          text: doneText,
          spokenSummary: `Enquiry ${refStr} submitted successfully. Our travel specialist will follow up shortly.`,
          submissionResult: {
            type: "enquiry",
            id: leadRes.data.id,
            reference: refStr,
            status: leadRes.data.status,
            score: leadRes.data.score,
          },
          actions: [
            { label: "View Package", subtitle: `/packages/${activeCtx.selectedPackageSlug}`, to: `/packages/${activeCtx.selectedPackageSlug}` },
            { label: "Explore More", subtitle: "/packages", to: "/packages" },
          ],
          completionStatus: "submitted",
        },
        intent: INTENTS.BOOKING_ASSISTANCE,
        nextContext: successCtx,
      });
    }

    // Authenticated Booking submission (POST /api/v1/bookings)
    if (!isAuthenticated) {
      saveBookingResumeToSession({ ...activeCtx, pendingResumeAfterLogin: true });
      return buildStandardContract({
        replyPayload: {
          text: "Authentication is required before creating a booking. Please log in with your Roamy Vibes customer account — your selected package and details are saved.",
          actions: [
            { label: "Log In to Complete Booking", subtitle: "/login (resumes booking)", to: "/login", loginFrom: "/home" },
            { label: "Submit as Public Enquiry Instead", subtitle: "No login needed", prompt: "__switch_to_enquiry__" },
          ],
          completionStatus: "auth_required",
        },
        intent: INTENTS.BOOKING_ASSISTANCE,
        nextContext: { ...activeCtx, bookingWorkflowStage: "booking_review", pendingResumeAfterLogin: true },
      });
    }

    if (
      activeCtx.bookingSubmissionStatus === "submitting" ||
      (activeCtx.bookingSubmissionStatus === "submitted" &&
        activeCtx.lastSubmittedBookingKey === idempotencyKey)
    ) {
      return buildStandardContract({
        replyPayload: {
          text: `Your booking request (${activeCtx.bookingReference || activeCtx.bookingRecord?.reference}) has already been created — duplicate submission prevented.`,
          submissionResult: {
            type: "booking",
            ...(activeCtx.bookingRecord || {}),
            duplicatePrevented: true,
          },
          actions: [{ label: "View My Bookings", subtitle: "/portal", to: "/portal" }],
        },
        intent: INTENTS.BOOKING_ASSISTANCE,
        nextContext: activeCtx,
      });
    }

    // Revalidate live departure seats immediately before POST /bookings
    if (activeCtx.selectedDepartureId) {
      const depCheck = await fetchDepartureAvailability(activeCtx.selectedDepartureId);
      if (depCheck.ok && depCheck.data) {
        const needed = (activeCtx.adultsCount || 2) + (activeCtx.childrenCount || 0);
        if (
          depCheck.data.sales_closed ||
          depCheck.data.status === "SOLD_OUT" ||
          (typeof depCheck.data.seats_left === "number" && needed > depCheck.data.seats_left)
        ) {
          const freshDep = normalizeDepartureSnapshot(depCheck.data, activeCtx.selectedPackage);
          return buildStandardContract({
            replyPayload: {
              text: `Availability updated: ${
                typeof freshDep.seatsLeft === "number"
                  ? `only ${freshDep.seatsLeft} seats remain`
                  : "this departure is no longer available"
              } for ${needed} travellers. No booking was created.`,
              followUpPills: ["Modify Details", "Submit as Public Enquiry", "Change my selection"],
            },
            intent: INTENTS.BOOKING_ASSISTANCE,
            nextContext: { ...activeCtx, selectedDeparture: freshDep, bookingWorkflowStage: "failure" },
          });
        }
      }
    }

    const bookingPayload = buildBookingPayloadFromContext(activeCtx);
    const bookRes = await submitAuthenticatedBooking(bookingPayload);

    if (!bookRes.ok || !bookRes.data) {
      if (bookRes.authExpired) {
        saveBookingResumeToSession({ ...activeCtx, pendingResumeAfterLogin: true });
        return buildStandardContract({
          replyPayload: {
            text: "Your login session expired before creating the booking. Please sign in again and we will resume right at this confirmation step.",
            actions: [{ label: "Log In to Resume", subtitle: "/login", to: "/login", loginFrom: "/home" }],
            completionStatus: "auth_required",
          },
          intent: INTENTS.BOOKING_ASSISTANCE,
          nextContext: { ...activeCtx, bookingWorkflowStage: "booking_review", pendingResumeAfterLogin: true },
        });
      }

      const failCtx = {
        ...activeCtx,
        bookingWorkflowStage: "failure",
        bookingSubmissionStatus: "error",
      };
      return buildStandardContract({
        replyPayload: {
          text: `Booking creation could not be completed (${bookRes.error || "API error"}). Please review your details or retry.`,
          submissionResult: { type: "booking", error: bookRes.error || "Booking failed" },
          followUpPills: ["Retry", "Modify Details", "Submit as Public Enquiry"],
        },
        intent: INTENTS.BOOKING_ASSISTANCE,
        nextContext: failCtx,
      });
    }

    clearBookingResumeFromSession();
    const recData = bookRes.data;
    const bookedCtx = {
      ...activeCtx,
      bookingWorkflowStage: "success",
      activeCollectionField: null,
      bookingSubmissionStatus: "submitted",
      bookingReference: recData.reference,
      bookingRecord: {
        id: recData.id,
        reference: recData.reference,
        status: recData.status,
        totalAmountPaise: recData.total_amount,
        paidAmountPaise: recData.paid_amount,
        priceBreakdown: recData.price_breakdown,
        travelDate: recData.travel_date,
      },
      lastSubmittedBookingKey: idempotencyKey,
      pendingResumeAfterLogin: false,
    };

    const doneText = `Booking request created! Reference: ${recData.reference} (#${recData.id}), current status: ${recData.status}, total payable: ${formatINR(recData.total_amount)}. To confirm seats and complete payment, please open your Customer Portal.`;
    return buildStandardContract({
      replyPayload: {
        text: doneText,
        spokenSummary: `Booking request ${recData.reference} created with status ${recData.status}. Open Customer Portal to review and complete payment.`,
        submissionResult: {
          type: "booking",
          id: recData.id,
          reference: recData.reference,
          status: recData.status,
          total_amount: recData.total_amount,
          paid_amount: recData.paid_amount,
          travel_date: recData.travel_date,
        },
        actions: [
          { label: "Open My Bookings (/portal)", subtitle: "/portal", to: "/portal" },
          { label: "View Package", subtitle: `/packages/${activeCtx.selectedPackageSlug}`, to: `/packages/${activeCtx.selectedPackageSlug}` },
        ],
        completionStatus: "submitted",
      },
      intent: INTENTS.BOOKING_ASSISTANCE,
      nextContext: bookedCtx,
    });
  }

  // Handle ongoing conversational traveller / date / special requirement collection or mid-flow field edits
  const inBookingCollection =
    activeCtx.selectedPackageId &&
    (activeCtx.bookingWorkflowStage === "traveller_details" ||
      activeCtx.bookingWorkflowStage === "travel_preferences" ||
      activeCtx.bookingWorkflowStage === "booking_review" ||
      activeCtx.bookingWorkflowStage === "customer_confirmation");

  const fieldExtract = extractBookingFieldUpdates(
    rawInput,
    activeCtx.activeCollectionField,
    activeCtx
  );
  const hasBookingFieldUpdate =
    fieldExtract.touchedFields.length > 0 ||
    Object.keys(fieldExtract.validationErrors).length > 0;

  if ((inBookingCollection || (activeCtx.selectedPackageId && hasBookingFieldUpdate)) && !q.includes("plan my trip")) {
    if (Object.keys(fieldExtract.validationErrors).length > 0 && fieldExtract.touchedFields.length === 0) {
      const errText = Object.values(fieldExtract.validationErrors)[0];
      return buildStandardContract({
        replyPayload: {
          text: errText,
          validationErrors: fieldExtract.validationErrors,
          followUpPills: ["Modify Details", "Cancel Workflow"],
        },
        intent: INTENTS.BOOKING_ASSISTANCE,
        nextContext: activeCtx,
      });
    }

    const updatedCtx = {
      ...activeCtx,
      customerDetails: {
        ...(activeCtx.customerDetails || {}),
        ...fieldExtract.customerDetails,
      },
      ...(fieldExtract.adultsCount !== undefined ? { adultsCount: fieldExtract.adultsCount } : {}),
      ...(fieldExtract.childrenCount !== undefined ? { childrenCount: fieldExtract.childrenCount } : {}),
      ...(fieldExtract.adultsCount !== undefined || fieldExtract.childrenCount !== undefined
        ? {
            travellersCount:
              (fieldExtract.adultsCount ?? activeCtx.adultsCount ?? 2) +
              (fieldExtract.childrenCount ?? activeCtx.childrenCount ?? 0),
          }
        : {}),
      ...(fieldExtract.preferredTravelDateISO !== undefined
        ? { preferredTravelDateISO: fieldExtract.preferredTravelDateISO }
        : {}),
      ...(fieldExtract.travelDates !== undefined ? { travelDates: fieldExtract.travelDates } : {}),
      ...(fieldExtract.alternateDate !== undefined ? { alternateDate: fieldExtract.alternateDate } : {}),
      ...(fieldExtract.customerRequirements !== undefined
        ? { customerRequirements: fieldExtract.customerRequirements }
        : {}),
      quoteSnapshot: null,
    };

    const { ctx: stepCtx, payload } = await prepareBookingReviewTurn(updatedCtx, {
      mode: updatedCtx.submissionType || "enquiry",
      isAuthenticated,
      user,
      ackText: Object.keys(fieldExtract.validationErrors).length > 0
        ? Object.values(fieldExtract.validationErrors)[0]
        : "Got it, updated.",
    });
    return buildStandardContract({
      replyPayload: payload,
      intent: INTENTS.BOOKING_ASSISTANCE,
      nextContext: stepCtx,
    });
  }

  // Phase 3C Recommendation Follow-Up Intents (Show more, Cheapest, Luxury, Compare)
  if (q === "show me more" || q === "show more" || q === "more packages" || q === "more options") {
    const nextOffset = (activeCtx.recommendationOffset || 0) + 3;
    const nextCtx = { ...activeCtx, recommendationOffset: nextOffset };
    const rec = await runSmartRecommendations({
      ctx: nextCtx,
      intent: INTENTS.FIND_HOLIDAY_PACKAGES,
      needPackages: true,
      knownDestinations,
      offset: nextOffset,
      sortMode: nextCtx.sortPreference || "recommended",
      baseText: "Here are more published packages matching your preferences:",
    });
    nextCtx.lastRecommendedPackages = rec.matchedPackages.map((r) => r.pkg);
    nextCtx.lastRecommendationQuery = "show me more";
    return buildStandardContract({
      replyPayload: {
        text: rec.text,
        shouldFetchPackages: true,
        actions: [{ label: "Browse All Packages", subtitle: resolvePackagesFilterPath(nextCtx), to: resolvePackagesFilterPath(nextCtx) }],
        completionStatus: "ready_for_recommendations",
      },
      intent: INTENTS.FIND_HOLIDAY_PACKAGES,
      nextContext: nextCtx,
      recOutcome: rec,
    });
  }

  if (q.includes("cheapest") || q.includes("most affordable") || q.includes("lowest price")) {
    const nextCtx = { ...activeCtx, sortPreference: "cheapest", recommendationOffset: 0 };
    const rec = await runSmartRecommendations({
      ctx: nextCtx,
      intent: INTENTS.FIND_HOLIDAY_PACKAGES,
      needPackages: true,
      knownDestinations,
      offset: 0,
      sortMode: "cheapest",
      baseText: "I've sorted our live published packages starting with the most affordable per-person base fares:",
    });
    nextCtx.lastRecommendedPackages = rec.matchedPackages.map((r) => r.pkg);
    nextCtx.lastRecommendationQuery = rawInput;
    return buildStandardContract({
      replyPayload: {
        text: rec.text,
        shouldFetchPackages: true,
        actions: [{ label: "View Packages", subtitle: resolvePackagesFilterPath(nextCtx), to: resolvePackagesFilterPath(nextCtx) }],
        completionStatus: "ready_for_recommendations",
      },
      intent: INTENTS.FIND_HOLIDAY_PACKAGES,
      nextContext: nextCtx,
      recOutcome: rec,
    });
  }

  if (q.includes("luxury") && !q.includes("plan my trip")) {
    const nextCtx = { ...activeCtx, sortPreference: "luxury", recommendationOffset: 0 };
    const rec = await runSmartRecommendations({
      ctx: nextCtx,
      intent: INTENTS.FIND_HOLIDAY_PACKAGES,
      needPackages: true,
      knownDestinations,
      offset: 0,
      sortMode: "luxury",
      baseText: "Here are our curated luxury and premium published Roamy Vibes packages:",
    });
    nextCtx.lastRecommendedPackages = rec.matchedPackages.map((r) => r.pkg);
    nextCtx.lastRecommendationQuery = rawInput;
    return buildStandardContract({
      replyPayload: {
        text: rec.text,
        shouldFetchPackages: true,
        actions: [{ label: "Luxury Wellness", subtitle: "/packages?category=luxury-wellness", to: "/packages?category=luxury-wellness" }],
        completionStatus: "ready_for_recommendations",
      },
      intent: INTENTS.FIND_HOLIDAY_PACKAGES,
      nextContext: nextCtx,
      recOutcome: rec,
    });
  }

  if (q.includes("compare")) {
    let pool = activeCtx.lastRecommendedPackages || [];
    if (pool.length < 2) {
      const catRes = await fetchAllPublishedPackagesCatalog();
      if (catRes.ok) {
        const ranked = scoreAndRankPackages(catRes.data.items, activeCtx, knownDestinations);
        pool = ranked.allRanked.slice(0, 3).map((r) => r.pkg);
      }
    }
    const comparison = comparePackages(pool);
    if (!comparison) {
      return buildStandardContract({
        replyPayload: {
          text: "I need at least two published packages to compare. Would you like me to fetch package options first?",
          actions: [{ label: "Find Holiday Packages", subtitle: "Browse packages", prompt: "Find Holiday Packages" }],
        },
        intent: INTENTS.FIND_HOLIDAY_PACKAGES,
        nextContext: activeCtx,
      });
    }
    return buildStandardContract({
      replyPayload: {
        text: comparison.insight,
        actions: comparison.items.map((item) => ({
          label: `View ${item.title}`,
          subtitle: item.priceFormatted,
          to: `/packages/${item.slug}`,
        })),
        followUpPills: ["Cheapest option", "Talk to Travel Expert", "Restart Planning"],
        completionStatus: "ready_for_recommendations",
      },
      intent: INTENTS.FIND_HOLIDAY_PACKAGES,
      nextContext: activeCtx,
      comparison,
    });
  }

  if (q === "increase budget") {
    const nextCtx = { ...activeCtx, travelBudget: null, budgetPaise: null, stage: "budget" };
    return buildStandardContract({
      replyPayload: {
        text: "Of course! What updated budget would you like me to filter with? (You can type an amount like ₹1.5 lakh or pick a range.)",
        nextQuestion: "What updated budget would you like?",
        stepPrompt: {
          step: "budget",
          options: ["₹50,000 – ₹1,00,000", "₹1,00,000+", "Flexible"],
          multiSelect: false,
          canBack: true,
        },
      },
      intent: INTENTS.FOLLOW_UP,
      nextContext: nextCtx,
    });
  }

  if (q === "change destination") {
    const nextCtx = { ...activeCtx, preferredDestination: null, destinationPreference: null, stage: "destination_preference" };
    return buildStandardContract({
      replyPayload: {
        text: "Sure — would you like to look at destinations in India or International destinations instead?",
        nextQuestion: "India or International?",
        stepPrompt: {
          step: "destination_preference",
          options: ["India", "International", "Not Decided"],
          multiSelect: false,
          canBack: true,
        },
      },
      intent: INTENTS.FOLLOW_UP,
      nextContext: nextCtx,
    });
  }

  const { intent, entities } = classifyTravelIntent(rawInput, activeCtx, knownDestinations);

  // 1. Check guided planning & live preference corrections
  const guided = processGuidedPlanningInput(rawInput, activeCtx, knownDestinations);
  if (guided) {
    const nextCtx = {
      ...guided.nextContext,
      lastIntent: intent,
      recommendationOffset: 0,
      lastRecommendationQuery: rawInput,
    };
    const needDest = Boolean(guided.response.shouldFetchDestinations);
    const needPkg = Boolean(guided.response.shouldFetchPackages);
    const rec =
      needDest || needPkg
        ? await runSmartRecommendations({
            ctx: nextCtx,
            intent,
            needDestinations: needDest,
            needPackages: needPkg,
            knownDestinations,
            offset: 0,
            sortMode: nextCtx.sortPreference || "recommended",
            baseText: guided.response.text,
          })
        : null;

    if (rec?.matchedPackages?.length) {
      nextCtx.lastRecommendedPackages = rec.matchedPackages.map((r) => r.pkg);
    }

    return buildStandardContract({
      replyPayload: guided.response,
      intent,
      extractedEntities: guided.extractedEntities || entities,
      nextContext: nextCtx,
      recOutcome: rec,
    });
  }

  const mergedCtx = mergeEntitiesIntoContext(
    { ...activeCtx, lastIntent: intent },
    entities
  );
  const homePath = isAuthenticated ? "/home" : "/";
  const currentGuide = getPageGuidance(pathname, isAuthenticated);

  // 2. Page guidance
  if (intent === INTENTS.PAGE_GUIDANCE) {
    const payload = appendResumePlanningHintIfActive(
      { text: currentGuide.summary, actions: currentGuide.shortcuts },
      mergedCtx
    );
    return buildStandardContract({
      replyPayload: payload,
      intent,
      extractedEntities: entities,
      nextContext: mergedCtx,
    });
  }

  // 3. Booking assistance
  if (intent === INTENTS.BOOKING_ASSISTANCE) {
    const payload = !isAuthenticated
      ? {
          text: "To book a package or review your bookings in the Customer Portal, please sign in or pick a published package first.",
          actions: [
            { label: "Customer Login", subtitle: "/login", to: "/login" },
            { label: "Browse Packages", subtitle: "/packages", to: "/packages" },
            { label: "Talk to Travel Expert", subtitle: "/contact", to: "/contact" },
          ],
        }
      : {
          text: "You can inspect your existing reservations in the Customer Portal or open any published package to proceed toward booking.",
          actions: [
            { label: "My Bookings Portal", subtitle: "/portal", to: "/portal" },
            { label: "Browse Packages", subtitle: "/packages", to: "/packages" },
            { label: "Talk to Travel Expert", subtitle: "/contact", to: "/contact" },
          ],
        };
    return buildStandardContract({
      replyPayload: appendResumePlanningHintIfActive(payload, mergedCtx),
      intent,
      extractedEntities: entities,
      nextContext: mergedCtx,
    });
  }

  // 4. Category-specific smart package & destination discovery
  if (
    intent === INTENTS.FRIENDS_TRIPS ||
    intent === INTENTS.SPIRITUAL_TRIPS ||
    intent === INTENTS.ADVENTURE_HOLIDAYS ||
    intent === INTENTS.INTERNATIONAL_HOLIDAYS ||
    intent === INTENTS.DOMESTIC_HOLIDAYS
  ) {
    const pkgPath = resolvePackagesFilterPath(mergedCtx);
    const destPath = resolveDestinationsPath(mergedCtx);
    mergedCtx.lastRecommendationQuery = rawInput;
    const rec = await runSmartRecommendations({
      ctx: mergedCtx,
      intent,
      needDestinations: true,
      needPackages: true,
      knownDestinations,
      sortMode: mergedCtx.sortPreference || "recommended",
      baseText: `Here are recommended ${
        mergedCtx.tripType || mergedCtx.destinationPreference || "travel"
      } packages and destinations from our live Roamy Vibes catalog:`,
    });
    mergedCtx.lastRecommendedPackages = rec.matchedPackages.map((r) => r.pkg);

    return buildStandardContract({
      replyPayload: {
        text: rec.text,
        shouldFetchDestinations: true,
        shouldFetchPackages: true,
        actions: [
          { label: "View Matching Packages", subtitle: pkgPath, to: pkgPath },
          { label: "Explore Destinations", subtitle: destPath, to: destPath },
          { label: "Plan My Trip", subtitle: "Guided consultation", prompt: "Plan My Trip" },
        ],
        completionStatus: "ready_for_recommendations",
      },
      intent,
      extractedEntities: entities,
      nextContext: mergedCtx,
      recOutcome: rec,
    });
  }

  // 5. Group Tours live recommendations + navigation
  if (intent === INTENTS.GROUP_TOURS) {
    const onGroupTours = pathname === "/group-tours" || pathname.startsWith("/group-tours/");
    const shouldAutoNav = !onGroupTours && (isExplicitNavigationPhrase(q) || q === "group tours");
    mergedCtx.lastRecommendationQuery = rawInput;
    const rec = await runSmartRecommendations({
      ctx: mergedCtx,
      intent,
      needDepartures: true,
      knownDestinations,
      baseText: onGroupTours
        ? currentGuide.summary
        : "Here are actual upcoming published Roamy Vibes Group Tour departures:",
    });

    return buildStandardContract({
      replyPayload: appendResumePlanningHintIfActive(
        {
          text: rec.text,
          shouldFetchDepartures: true,
          navigateTo: shouldAutoNav ? { path: "/group-tours" } : undefined,
          actions: [
            { label: "Browse Group Tours", subtitle: "/group-tours", to: "/group-tours" },
            { label: "Explore Calendar View", subtitle: "/group-tours?view=calendar", to: "/group-tours?view=calendar" },
            { label: "Talk to Travel Expert", subtitle: "/contact", to: "/contact" },
          ],
          completionStatus: "ready_for_recommendations",
        },
        mergedCtx
      ),
      intent,
      extractedEntities: entities,
      nextContext: mergedCtx,
      recOutcome: rec,
    });
  }

  // 6. Explore Destinations with live matching
  if (intent === INTENTS.EXPLORE_DESTINATIONS) {
    const onDestinations = pathname === "/destinations" || pathname.startsWith("/destinations/");
    const shouldAutoNav = !onDestinations && isExplicitNavigationPhrase(q) && q.includes("destination");
    const destPath = resolveDestinationsPath(mergedCtx);
    mergedCtx.lastRecommendationQuery = rawInput;
    const rec = await runSmartRecommendations({
      ctx: mergedCtx,
      intent,
      needDestinations: true,
      knownDestinations,
      baseText: onDestinations
        ? currentGuide.summary
        : "Here are active Roamy Vibes destinations matching your criteria:",
    });

    return buildStandardContract({
      replyPayload: appendResumePlanningHintIfActive(
        {
          text: rec.text,
          shouldFetchDestinations: true,
          navigateTo: shouldAutoNav ? { path: destPath } : undefined,
          actions: [
            { label: "Explore Destinations", subtitle: "/destinations", to: "/destinations" },
            { label: "India Destinations", subtitle: "/destinations/india", to: "/destinations/india" },
            { label: "International", subtitle: "/destinations/international", to: "/destinations/international" },
            { label: "Plan My Trip", subtitle: "Guided planner", prompt: "Plan My Trip" },
          ],
          completionStatus: "ready_for_recommendations",
        },
        mergedCtx
      ),
      intent,
      extractedEntities: entities,
      nextContext: mergedCtx,
      recOutcome: rec,
    });
  }

  // 7. Find Holiday Packages with live scored recommendations
  if (intent === INTENTS.FIND_HOLIDAY_PACKAGES) {
    const onPackages = pathname === "/packages" || pathname.startsWith("/packages/");
    const shouldAutoNav = !onPackages && isExplicitNavigationPhrase(q);
    const pkgPath = resolvePackagesFilterPath(mergedCtx);
    mergedCtx.lastRecommendationQuery = rawInput;
    const rec = await runSmartRecommendations({
      ctx: mergedCtx,
      intent,
      needPackages: true,
      knownDestinations,
      offset: 0,
      sortMode: mergedCtx.sortPreference || "recommended",
      baseText: onPackages
        ? currentGuide.summary
        : "Here are recommended published Roamy Vibes holiday packages:",
    });
    mergedCtx.lastRecommendedPackages = rec.matchedPackages.map((r) => r.pkg);

    return buildStandardContract({
      replyPayload: appendResumePlanningHintIfActive(
        {
          text: rec.text,
          shouldFetchPackages: true,
          navigateTo: shouldAutoNav ? { path: pkgPath } : undefined,
          actions: [
            { label: "Find Holiday Packages", subtitle: "/packages", to: pkgPath },
            { label: "Couple & Honeymoon", subtitle: "/packages?category=couple", to: "/packages?category=couple" },
            { label: "Family Holidays", subtitle: "/packages?category=family", to: "/packages?category=family" },
            { label: "Plan My Trip", subtitle: "Step-by-step guide", prompt: "Plan My Trip" },
          ],
          completionStatus: "ready_for_recommendations",
        },
        mergedCtx
      ),
      intent,
      extractedEntities: entities,
      nextContext: mergedCtx,
      recOutcome: rec,
    });
  }

  // 8. Human Travel Expert handoff
  if (intent === INTENTS.TALK_TO_TRAVEL_EXPERT) {
    const onContact = pathname === "/contact";
    const shouldAutoNav = !onContact && (isExplicitNavigationPhrase(q) || q.includes("speak") || q.includes("talk"));
    const payload = appendResumePlanningHintIfActive(
      {
        text: onContact
          ? currentGuide.summary
          : "I'd be happy to connect you with one of our Roamy Vibes travel consultants for personalized advice.",
        navigateTo: shouldAutoNav ? { path: "/contact", sectionId: "contact-form" } : undefined,
        actions: [
          { label: "Talk to Travel Expert", subtitle: "/contact", to: "/contact", sectionId: "contact-form" },
          { label: "Explore Packages", subtitle: "/packages", to: "/packages" },
        ],
        includeWhatsapp: Boolean(whatsappNumber),
        completionStatus: "handoff",
      },
      mergedCtx
    );
    return buildStandardContract({
      replyPayload: payload,
      intent,
      extractedEntities: entities,
      nextContext: mergedCtx,
      humanHandoffRequired: true,
    });
  }

  if (q.includes("company") || q.includes("about")) {
    const payload = appendResumePlanningHintIfActive(
      {
        text: "Learn about Roamy Vibes' story, awards, testimonials, and travel FAQs on our Company page.",
        navigateTo: isExplicitNavigationPhrase(q) ? { path: "/company" } : undefined,
        actions: [{ label: "Company Page", subtitle: "/company", to: "/company" }],
      },
      mergedCtx
    );
    return buildStandardContract({
      replyPayload: payload,
      intent,
      extractedEntities: entities,
      nextContext: mergedCtx,
    });
  }

  if (q === "home" || q.includes("go home")) {
    const payload = appendResumePlanningHintIfActive(
      {
        text: "Taking you to Roamy Vibes Home.",
        navigateTo: pathname !== homePath ? { path: homePath } : undefined,
        actions: [{ label: "Go Home", subtitle: homePath, to: homePath }],
      },
      mergedCtx
    );
    return buildStandardContract({
      replyPayload: payload,
      intent,
      extractedEntities: entities,
      nextContext: mergedCtx,
    });
  }

  return buildStandardContract({
    replyPayload: {
      text: "I can help you plan a custom trip step by step, recommend live destinations and published packages, compare options, or connect you with a travel specialist.",
      actions: [
        { label: "Plan My Trip", subtitle: "Guided planner", prompt: "Plan My Trip" },
        { label: "Explore Destinations", subtitle: "/destinations", to: "/destinations" },
        { label: "Find Holiday Packages", subtitle: "/packages", to: "/packages" },
        { label: "Group Tours", subtitle: "/group-tours", to: "/group-tours" },
        { label: "Talk to Travel Expert", subtitle: "/contact", to: "/contact" },
      ],
      includeWhatsapp: Boolean(whatsappNumber),
    },
    intent,
    extractedEntities: entities,
    nextContext: mergedCtx,
  });
}
