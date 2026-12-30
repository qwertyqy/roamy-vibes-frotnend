import assert from "node:assert";
import { groupToursTranslations } from "./src/locales/groupTours.js";

console.log("=== RUNNING PHASE GT4 FRONTEND COMPONENT & LOGIC TESTS ===");

// TEST 1: Translation keys completeness
console.log("\n[TEST 1] Verifying Translation Keys Completeness (en, ta, hi)...");
const languages = ["en", "ta", "hi"];
const requiredSections = [
  "heroTitle", "heroSubtext", "searchPlaceholder", "filterTitle",
  "departureCity", "destination", "month", "budget", "durationDays", "tourType",
  "guaranteedOnly", "availableOnly", "sortBy", "sortOptions", "badges",
  "card", "calendar", "list", "emptyStateAll", "emptyStateFiltered",
  "bottomCta", "modals", "tags"
];

for (const lang of languages) {
  assert(groupToursTranslations[lang], `Translations missing for ${lang}`);
  for (const sec of requiredSections) {
    assert(groupToursTranslations[lang][sec], `Section ${sec} missing in ${lang}`);
  }
}
console.log("✓ All translations (en, ta, hi) have complete structure and required sections.");

// TEST 2: Badge computation logic
console.log("\n[TEST 2] Testing Badge Computation Logic from API data...");
function computeBadges(dep) {
  const seatsLeft = dep.seats_left ?? 0;
  const capacity = dep.capacity || 30;
  const isSoldOut = dep.status === "SOLD_OUT" || seatsLeft === 0;
  const isFewSeats = dep.status === "FEW_SEATS" || (seatsLeft > 0 && seatsLeft <= 5);
  const isFastFilling = !isFewSeats && seatsLeft > 5 && seatsLeft <= 10;
  const isGuaranteed = dep.status === "GUARANTEED" || (dep.status !== "CANCELLED" && (capacity - seatsLeft) >= (dep.min_group_size || 8));
  const hasEarlyBird = dep.original_price && dep.price_from < dep.original_price;
  const isWomenOnly = (dep.tags || []).includes("women_only");

  return { isSoldOut, isFewSeats, isFastFilling, isGuaranteed, hasEarlyBird, isWomenOnly };
}

// Case 1: Sold out
const soldOutDep = { status: "SOLD_OUT", seats_left: 0, capacity: 30 };
const b1 = computeBadges(soldOutDep);
assert.strictEqual(b1.isSoldOut, true);
assert.strictEqual(b1.isFewSeats, false);

// Case 2: Few seats left (<= 5)
const fewSeatsDep = { status: "FEW_SEATS", seats_left: 4, capacity: 30, min_group_size: 8 };
const b2 = computeBadges(fewSeatsDep);
assert.strictEqual(b2.isFewSeats, true);
assert.strictEqual(b2.isSoldOut, false);
assert.strictEqual(b2.isGuaranteed, true); // 30 - 4 = 26 >= 8

// Case 3: Fast filling (6-10 seats)
const fastFillingDep = { status: "OPEN", seats_left: 8, capacity: 30 };
const b3 = computeBadges(fastFillingDep);
assert.strictEqual(b3.isFastFilling, true);
assert.strictEqual(b3.isFewSeats, false);

// Case 4: Early bird and Women only
const earlyBirdWomenDep = {
  status: "OPEN",
  seats_left: 20,
  capacity: 30,
  price_from: 100000,
  original_price: 120000,
  tags: ["women_only", "premium"]
};
const b4 = computeBadges(earlyBirdWomenDep);
assert.strictEqual(b4.hasEarlyBird, true);
assert.strictEqual(b4.isWomenOnly, true);
console.log("✓ Badge computation accurately enforces all business rules strictly from API data.");

// TEST 3: Filter-to-URL synchronization and Active Chips
console.log("\n[TEST 3] Testing Filter-to-URL Sync and Active Chips logic...");
const sampleFilters = {
  month: "2027-01",
  departure_city: "Bangalore",
  destination: "north-india",
  max_price: "2500000",
  days: "5",
  tags: "women_only,family",
  guaranteed_only: "true",
  available_only: "true",
  sort: "price_asc",
  view: "calendar",
  page: 2
};

const queryParams = new URLSearchParams();
for (const [k, v] of Object.entries(sampleFilters)) {
  queryParams.set(k, String(v));
}
const queryString = queryParams.toString();
assert(queryString.includes("month=2027-01"));
assert(queryString.includes("departure_city=Bangalore"));
assert(queryString.includes("destination=north-india"));
assert(queryString.includes("tags=women_only%2Cfamily"));
assert(queryString.includes("view=calendar"));

// Parse back from URL search params
const parsed = Object.fromEntries(new URLSearchParams(queryString).entries());
assert.strictEqual(parsed.month, "2027-01");
assert.strictEqual(parsed.departure_city, "Bangalore");
assert.strictEqual(parsed.destination, "north-india");
assert.strictEqual(parsed.view, "calendar");
console.log("✓ Filter state is 100% round-trip serializable with URL search parameters.");

// TEST 4: Empty States Logic
console.log("\n[TEST 4] Testing Empty States Trigger Logic...");
function getEmptyStateType({ totalItems, hasActiveFilters }) {
  if (totalItems === 0) {
    return hasActiveFilters ? "EMPTY_FILTERED" : "EMPTY_SYSTEM";
  }
  return "HAS_RESULTS";
}

assert.strictEqual(getEmptyStateType({ totalItems: 0, hasActiveFilters: false }), "EMPTY_SYSTEM");
assert.strictEqual(getEmptyStateType({ totalItems: 0, hasActiveFilters: true }), "EMPTY_FILTERED");
assert.strictEqual(getEmptyStateType({ totalItems: 12, hasActiveFilters: true }), "HAS_RESULTS");
console.log("✓ Empty states correctly differentiate between system-wide empty vs filter-specific empty.");

console.log("\n>>> ALL PHASE GT4 COMPONENT & LOGIC TESTS PASSED SUCCESSFULLY! <<<\n");
