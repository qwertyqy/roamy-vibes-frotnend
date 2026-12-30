/**
 * Phase 3D Booking & Enquiry Workflow Engine.
 * Strictly maps to live Roamy Vibes backend schemas (LeadIn, BookingIn, QuoteIn, DepartureDetailOut).
 * Never fabricates confirmation status, seat holds, or cancellation penalty tables.
 */

import { formatINR } from "../utils/formatter.js";
import { isEmail, isMobile } from "../utils/validator.js";

const RESUME_STORAGE_KEY = "rv_ai_concierge_booking_resume_v1";

const MONTHS = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

export function normalizePhoneDigits(raw = "") {
  return String(raw || "").trim().replace(/\s+/g, " ");
}

export function isValidName(name = "") {
  const cleaned = String(name || "").trim();
  return cleaned.length >= 2 && cleaned.length <= 120;
}

export function isValidPhone(phone = "") {
  const cleaned = normalizePhoneDigits(phone);
  const digits = cleaned.replace(/\D/g, "");
  return isMobile(cleaned) && digits.length >= 8 && digits.length <= 15;
}

export function parseTravelDateToISO(raw = "") {
  const txt = String(raw || "").trim();
  if (!txt) return null;

  // 1. Strict YYYY-MM-DD
  const isoMatch = txt.match(/\b(202[5-9]|203\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = txt.match(/\b(0?[1-9]|[12]\d|3[01])[\/\-](0?[1-9]|1[0-2])[\/\-](202[5-9]|203\d)\b/);
  if (dmyMatch) {
    const dd = String(Number(dmyMatch[1])).padStart(2, "0");
    const mm = String(Number(dmyMatch[2])).padStart(2, "0");
    return `${dmyMatch[3]}-${mm}-${dd}`;
  }

  // 3. "15 May 2027" or "May 15 2027"
  const m1 = txt
    .toLowerCase()
    .match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s*,?\s*(202[5-9]|203\d))?\b/);
  if (m1) {
    const day = Number(m1[1]);
    const month = MONTHS[m1[2]];
    const now = new Date();
    const fallbackYear =
      month < now.getMonth() + 1 || (month === now.getMonth() + 1 && day < now.getDate())
        ? now.getFullYear() + 1
        : now.getFullYear();
    const year = m1[3] ? Number(m1[3]) : fallbackYear;
    if (day >= 1 && day <= 31 && month) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const m2 = txt
    .toLowerCase()
    .match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(202[5-9]|203\d))?\b/);
  if (m2) {
    const month = MONTHS[m2[1]];
    const day = Number(m2[2]);
    const now = new Date();
    const fallbackYear =
      month < now.getMonth() + 1 || (month === now.getMonth() + 1 && day < now.getDate())
        ? now.getFullYear() + 1
        : now.getFullYear();
    const year = m2[3] ? Number(m2[3]) : fallbackYear;
    if (day >= 1 && day <= 31 && month) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  return null;
}

export function normalizePackageSnapshot(pkg) {
  if (!pkg) return null;
  return {
    id: Number(pkg.id),
    slug: pkg.slug,
    title: pkg.title,
    destinationName: pkg.destination?.name || pkg.region?.name || "",
    durationDays: pkg.duration_days || null,
    durationNights: pkg.duration_nights ?? (pkg.duration_days ? Math.max(0, pkg.duration_days - 1) : null),
    basePricePaise: pkg.base_price ?? null,
    category: pkg.package_category?.name || pkg.category || "",
    highlights: Array.isArray(pkg.highlights) ? pkg.highlights.slice(0, 4) : [],
    coverImage: pkg.cover_image || "",
  };
}

export function normalizeDepartureSnapshot(dep, fallbackPkg = null) {
  if (!dep) return null;
  const pkg = dep.package || fallbackPkg;
  return {
    id: Number(dep.id),
    packageId: Number(dep.package_id || pkg?.id || 0) || null,
    packageSlug: pkg?.slug || null,
    packageTitle: pkg?.title || null,
    startDate: dep.start_date || null,
    endDate: dep.end_date || null,
    departureCity: dep.departure_city || dep.city || null,
    seatsLeft: typeof dep.seats_left === "number" ? dep.seats_left : null,
    capacity: typeof dep.capacity === "number" ? dep.capacity : null,
    priceFromPaise: dep.price_from || dep.price || pkg?.base_price || null,
    status: dep.status || null,
    salesClosed: Boolean(dep.sales_closed),
  };
}

export function prefillCustomerFromAuth(ctx, user) {
  if (!user) return ctx;
  const existing = ctx.customerDetails || { name: "", email: "", phone: "", message: "" };
  return {
    ...ctx,
    customerDetails: {
      name: existing.name || user.name || "",
      email: existing.email || user.email || "",
      phone: existing.phone || user.mobile || "",
      message: existing.message || "",
    },
  };
}

export function extractBookingFieldUpdates(rawInput, activeField = null, currentCtx = {}) {
  const txt = String(rawInput || "").trim();
  const q = txt.toLowerCase();
  const updates = {
    customerDetails: {},
    validationErrors: {},
    touchedFields: [],
  };

  if (!txt) return updates;

  // Email anywhere in text
  const emailMatch = txt.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  if (emailMatch) {
    updates.customerDetails.email = emailMatch[1].trim();
    updates.touchedFields.push("email");
  } else if (activeField === "email" && txt.includes("@")) {
    updates.validationErrors.email = "Please enter a valid email address (for example, name@example.com).";
  }

  // Phone anywhere in text
  const phoneMatch = txt.match(/(?:\+?\d[\d\s-]{6,15}\d)/);
  if (phoneMatch) {
    const candidate = normalizePhoneDigits(phoneMatch[0]);
    if (isValidPhone(candidate)) {
      updates.customerDetails.phone = candidate;
      updates.touchedFields.push("phone");
    } else if (activeField === "phone") {
      updates.validationErrors.phone = "Please provide a valid phone number (8 to 15 digits).";
    }
  } else if (activeField === "phone" && !/^(skip|cancel|no|back|change)/i.test(q)) {
    updates.validationErrors.phone = "Please enter a valid mobile number (e.g., 9876543210).";
  }

  // Explicit name pattern: "my name is X", "name: X", "I am X"
  const nameIntro = txt.match(/(?:my name is|name\s*[:\-]|i am|this is)\s+([a-zA-Z][a-zA-Z\s.'-]{1,60})/i);
  if (nameIntro) {
    const candidateName = nameIntro[1].split(/[,\n]|with email|email|phone|mobile|\d/i)[0].trim();
    if (isValidName(candidateName)) {
      updates.customerDetails.name = candidateName;
      updates.touchedFields.push("name");
    }
  } else if (activeField === "name" && !emailMatch && !phoneMatch) {
    const clean = txt.split(/[,\n]/)[0].trim();
    if (isValidName(clean) && !/^(cancel|restart|no|back)$/i.test(q)) {
      updates.customerDetails.name = clean;
      updates.touchedFields.push("name");
    } else if (clean.length > 0 && clean.length < 2) {
      updates.validationErrors.name = "Please enter your full name (at least 2 characters).";
    }
  }

  // Adult / Child explicit updates ("three adults", "add 1 child", "2 adults 1 child")
  const adultWordMap = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
  const norm = q.replace(/\b(one|two|three|four|five|six|seven|eight)\b/g, (m) => String(adultWordMap[m]));
  const adultsMatch = norm.match(/\b(\d{1,2})\s*adults?\b/);
  if (adultsMatch) {
    const val = Number(adultsMatch[1]);
    if (val >= 1 && val <= 50) {
      updates.adultsCount = val;
      updates.touchedFields.push("adults");
    } else {
      updates.validationErrors.adults = "Adults count must be between 1 and 50.";
    }
  }

  const addChildMatch = norm.match(/\badd\s+(\d{1,2})\s*(?:child|children|kid|kids)\b/);
  const explicitChildMatch = norm.match(/\b(\d{1,2})\s*(?:child|children|kid|kids)\b/);
  if (addChildMatch) {
    const delta = Number(addChildMatch[1]);
    updates.childrenCount = Math.min(50, (currentCtx.childrenCount || 0) + delta);
    updates.touchedFields.push("children");
  } else if (explicitChildMatch) {
    const val = Number(explicitChildMatch[1]);
    if (val >= 0 && val <= 50) {
      updates.childrenCount = val;
      updates.touchedFields.push("children");
    }
  } else if (/\b(no kids|no children|zero children)\b/.test(norm)) {
    updates.childrenCount = 0;
    updates.touchedFields.push("children");
  }

  if (activeField === "adults" && updates.adultsCount === undefined) {
    const bare = norm.match(/^(\d{1,2})$/);
    if (bare) {
      const val = Number(bare[1]);
      if (val >= 1 && val <= 50) {
        updates.adultsCount = val;
        updates.touchedFields.push("adults");
      } else {
        updates.validationErrors.adults = "Adults count must be between 1 and 50.";
      }
    }
  }

  // Date parsing
  const isoDate = parseTravelDateToISO(txt);
  if (isoDate) {
    if (q.includes("alternate")) {
      updates.alternateDate = isoDate;
      updates.touchedFields.push("alternateDate");
    } else {
      updates.preferredTravelDateISO = isoDate;
      updates.travelDates = isoDate;
      updates.touchedFields.push("preferredDate");
    }
  } else if (activeField === "preferredDate" && !/^(flexible|skip|any|not decided|same)/i.test(q)) {
    // Allow descriptive month text in enquiry mode, flag invalid exact date in booking mode
    if (/\d/.test(txt) && txt.length >= 4) {
      updates.travelDates = txt;
      updates.validationErrors.preferredDateHint = "Tip: For a booking request, please provide an exact date such as 2027-06-15 or 15 June 2027.";
    }
  } else if (activeField === "preferredDate" && /^(flexible|skip|any|not decided)$/i.test(q)) {
    updates.travelDates = "Flexible";
    updates.touchedFields.push("preferredDate");
  }

  // Special requirements / message capture
  if (activeField === "specialRequirements") {
    if (/^(none|no|nothing|skip|nil|na)$/i.test(q)) {
      updates.customerRequirements = "None";
      updates.touchedFields.push("specialRequirements");
    } else if (!/^(cancel|restart|back)/i.test(q)) {
      updates.customerRequirements = txt;
      updates.customerDetails.message = txt;
      updates.touchedFields.push("specialRequirements");
    }
  } else if (/(?:special request|special requirement|dietary|vegetarian|jain|wheelchair|anniversary|room|message)\b/i.test(q)) {
    updates.customerRequirements = txt;
    updates.customerDetails.message = txt;
    updates.touchedFields.push("specialRequirements");
  }

  return updates;
}

export function validateBookingOrEnquiryContext(ctx, mode = "enquiry") {
  const errors = {};
  const details = ctx.customerDetails || {};

  if (!ctx.selectedPackageId) {
    errors.package = "Please select a published Roamy Vibes package first.";
  }

  if (mode === "enquiry") {
    if (!isValidName(details.name)) {
      errors.name = "Customer full name (minimum 2 characters) is required.";
    }
    if (!isValidPhone(details.phone)) {
      errors.phone = "Valid mobile number (8–15 digits) is required for enquiry follow-up.";
    }
    if (details.email && !isEmail(details.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
  }

  const adults = ctx.adultsCount ?? 2;
  const children = ctx.childrenCount ?? 0;
  if (adults < 1 || adults > 50) {
    errors.adults = "Number of adults must be between 1 and 50.";
  }
  if (children < 0 || children > 50) {
    errors.children = "Number of children must be between 0 and 50.";
  }

  if (mode === "booking") {
    if (details.email && !isEmail(details.email.trim())) {
      errors.email = "Please provide a valid email address.";
    }
    if (details.phone && !isValidPhone(details.phone)) {
      errors.phone = "Please provide a valid phone number.";
    }
    const effectiveDate = ctx.selectedDeparture?.startDate || ctx.preferredTravelDateISO;
    if (!effectiveDate) {
      errors.preferredDate = "Please provide a preferred travel date (for example, 2027-06-15).";
    }
  }

  return errors;
}

export function getNextCollectionStep(ctx, mode = "enquiry") {
  const details = ctx.customerDetails || {};

  if (!isValidName(details.name)) {
    return {
      field: "name",
      stage: "traveller_details",
      prompt: "May I have your full name for this travel request?",
    };
  }
  if (!details.email || !isEmail(details.email.trim())) {
    return {
      field: "email",
      stage: "traveller_details",
      prompt: `Thanks, ${details.name.trim()}. What email address should we use for updates?`,
    };
  }
  if (!isValidPhone(details.phone)) {
    return {
      field: "phone",
      stage: "traveller_details",
      prompt: "Please share your mobile / WhatsApp number so our concierge can coordinate with you.",
    };
  }
  if (!ctx.adultsCount) {
    return {
      field: "adults",
      stage: "travel_preferences",
      prompt: "How many adults will be travelling? (And feel free to mention any children too.)",
    };
  }
  const hasDate = Boolean(
    ctx.selectedDeparture?.startDate ||
      ctx.preferredTravelDateISO ||
      (mode === "enquiry" && ctx.travelDates)
  );
  if (!hasDate) {
    return {
      field: "preferredDate",
      stage: "travel_preferences",
      prompt: "What is your preferred travel date? (e.g., 2027-06-15 or 15 June 2027)",
    };
  }
  if (!ctx.customerRequirements) {
    return {
      field: "specialRequirements",
      stage: "travel_preferences",
      prompt:
        'Do you have any special requirements or preferences (such as meals, celebration setup, or pickup city)? You can type "None" to skip.',
    };
  }

  return {
    field: "confirm",
    stage: "booking_review",
    prompt:
      mode === "booking"
        ? "Please review your travel details below. Would you like me to submit this booking request?"
        : "Please review your enquiry details below. Would you like me to submit this enquiry?",
  };
}

export function buildLeadPayloadFromContext(ctx) {
  const details = ctx.customerDetails || {};
  const adults = Math.max(1, Number(ctx.adultsCount || 2));
  const children = Math.max(0, Number(ctx.childrenCount || 0));
  const pkg = ctx.selectedPackage;
  const dep = ctx.selectedDeparture;

  const msgParts = [];
  if (pkg?.title) msgParts.push(`Selected Package: ${pkg.title}`);
  if (dep?.startDate) {
    msgParts.push(`Departure: ${dep.startDate}${dep.departureCity ? ` (${dep.departureCity})` : ""}`);
  }
  if (ctx.alternateDate) msgParts.push(`Alternate Date: ${ctx.alternateDate}`);
  if (ctx.customerRequirements && ctx.customerRequirements !== "None") {
    msgParts.push(`Requirements: ${ctx.customerRequirements}`);
  }
  if (details.message && details.message !== ctx.customerRequirements) {
    msgParts.push(details.message);
  }

  return {
    name: String(details.name || "").trim(),
    mobile: normalizePhoneDigits(details.phone || ""),
    whatsapp: normalizePhoneDigits(details.phone || ""),
    email: details.email ? details.email.trim() : null,
    destination: pkg?.destinationName || ctx.preferredDestination?.name || ctx.destinationPreference || null,
    travel_date: dep?.startDate || ctx.preferredTravelDateISO || ctx.travelDates || null,
    people_count: adults + children,
    vacation_type: ctx.tripType || pkg?.category || null,
    budget:
      ctx.travelBudget ||
      (pkg?.basePricePaise ? `${formatINR(pkg.basePricePaise)} / person base` : null),
    message: msgParts.join(" | ") || null,
    source: "AI_CHAT",
    consent: true,
    extra: {
      channel: "ai_concierge_phase_3d",
      package_id: pkg?.id || ctx.selectedPackageId || null,
      package_slug: pkg?.slug || ctx.selectedPackageSlug || null,
      package_title: pkg?.title || null,
      departure_id: dep?.id || ctx.selectedDepartureId || null,
      departure_city: dep?.departureCity || null,
      departure_start_date: dep?.startDate || null,
      adults,
      children,
      alternate_date: ctx.alternateDate || null,
      special_requirements:
        ctx.customerRequirements && ctx.customerRequirements !== "None"
          ? ctx.customerRequirements
          : null,
    },
  };
}

export function buildBookingPayloadFromContext(ctx) {
  const details = ctx.customerDetails || {};
  const adults = Math.max(1, Number(ctx.adultsCount || 2));
  const children = Math.max(0, Number(ctx.childrenCount || 0));
  const leadTraveller = {
    name: String(details.name || "").trim() || "Primary Traveller",
    email: details.email ? details.email.trim() : undefined,
    phone: details.phone ? normalizePhoneDigits(details.phone) : undefined,
    is_lead: true,
  };
  if (ctx.customerRequirements && ctx.customerRequirements !== "None") {
    leadTraveller.notes = ctx.customerRequirements;
  }

  return {
    package_id: Number(ctx.selectedPackageId),
    departure_id: ctx.selectedDepartureId ? Number(ctx.selectedDepartureId) : null,
    hold_id: null,
    payment_plan: "ADVANCE",
    travel_date: ctx.selectedDeparture?.startDate || ctx.preferredTravelDateISO || null,
    adults,
    children,
    room_type: "twin",
    children_with_bed: children,
    children_no_bed: 0,
    single_rooms: 0,
    travellers: [leadTraveller],
  };
}

export function buildSubmissionIdempotencyKey(type, ctx) {
  const details = ctx.customerDetails || {};
  return [
    type,
    ctx.selectedPackageId || "none",
    ctx.selectedDepartureId || "custom",
    ctx.selectedDeparture?.startDate || ctx.preferredTravelDateISO || ctx.travelDates || "nodate",
    ctx.adultsCount || 2,
    ctx.childrenCount || 0,
    normalizePhoneDigits(details.phone || ""),
    String(details.email || "").trim().toLowerCase(),
  ].join("|");
}

export function getGroundedCancellationResponse(ctx = {}) {
  const depText = ctx.selectedDeparture
    ? ` for the ${ctx.selectedDeparture.startDate} group departure (${ctx.selectedDeparture.departureCity || "scheduled city"})`
    : "";
  return `Cancellation terms depend on the specific itinerary, supplier terms, and departure schedule${depText}, so I will not invent fixed penalty slabs. Detailed terms are confirmed by our travel consultant before payment, and once a booking is created you can review or request cancellation directly from your Customer Portal (/portal).`;
}

export function saveBookingResumeToSession(ctx) {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return;
    if (!ctx?.selectedPackageId) {
      window.sessionStorage.removeItem(RESUME_STORAGE_KEY);
      return;
    }
    const safeSnapshot = {
      tripType: ctx.tripType,
      destinationPreference: ctx.destinationPreference,
      preferredDestination: ctx.preferredDestination,
      travelDates: ctx.travelDates,
      tripDuration: ctx.tripDuration,
      durationDays: ctx.durationDays,
      adultsCount: ctx.adultsCount,
      childrenCount: ctx.childrenCount,
      travellersCount: ctx.travellersCount,
      travelGroup: ctx.travelGroup,
      travelBudget: ctx.travelBudget,
      budgetPaise: ctx.budgetPaise,
      budgetScope: ctx.budgetScope,
      preferredExperiences: ctx.preferredExperiences || [],
      customerRequirements: ctx.customerRequirements || "",
      selectedPackage: ctx.selectedPackage,
      selectedPackageId: ctx.selectedPackageId,
      selectedPackageSlug: ctx.selectedPackageSlug,
      selectedDeparture: ctx.selectedDeparture,
      selectedDepartureId: ctx.selectedDepartureId,
      customerDetails: {
        name: ctx.customerDetails?.name || "",
        email: ctx.customerDetails?.email || "",
        phone: ctx.customerDetails?.phone || "",
        message: ctx.customerDetails?.message || "",
      },
      preferredTravelDateISO: ctx.preferredTravelDateISO,
      alternateDate: ctx.alternateDate,
      bookingWorkflowStage: ctx.bookingWorkflowStage,
      submissionType: ctx.submissionType,
      pendingResumeAfterLogin: Boolean(ctx.pendingResumeAfterLogin),
      savedAt: Date.now(),
    };
    window.sessionStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(safeSnapshot));
  } catch {
    // ignore storage errors
  }
}

export function loadBookingResumeFromSession() {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(RESUME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.selectedPackageId) return null;
    // Expire stale resume state after 2 hours
    if (parsed.savedAt && Date.now() - parsed.savedAt > 2 * 60 * 60 * 1000) {
      window.sessionStorage.removeItem(RESUME_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearBookingResumeFromSession() {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return;
    window.sessionStorage.removeItem(RESUME_STORAGE_KEY);
  } catch {
    // ignore
  }
}
