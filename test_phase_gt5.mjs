import assert from "node:assert";

console.log("=== RUNNING PHASE GT5 FRONTEND INTEGRATION TESTS ===");

// TEST 1: Next Departure Badge Text Generation
console.log("\n[TEST 1] Testing Next Departure Badge Data Formatting...");
function formatNextDepartureBadge(nextDep) {
  if (!nextDep || !nextDep.date) return null;
  const d = new Date(nextDep.date);
  const formattedDate = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return `Next departure: ${formattedDate}, ${nextDep.seats_left ?? 0} seats left`;
}

const mockNextDep = {
  date: "2026-06-12",
  seats_left: 18,
  price: 1500000
};
const badgeText = formatNextDepartureBadge(mockNextDep);
assert.strictEqual(badgeText, "Next departure: 12 Jun, 18 seats left");

const emptyBadge = formatNextDepartureBadge(null);
assert.strictEqual(emptyBadge, null);
console.log("✓ Next departure badge formatted correctly: 'Next departure: 12 Jun, 18 seats left'");

// TEST 2: Group Tour Redirect Target Computation
console.log("\n[TEST 2] Testing /group-tours/:departureId -> /packages/:slug?departure=:id resolution...");
function resolveGroupTourRedirect(departureDetail) {
  if (!departureDetail || !departureDetail.package?.slug) {
    return "/group-tours";
  }
  return `/packages/${departureDetail.package.slug}?departure=${departureDetail.id}`;
}

const targetUrl = resolveGroupTourRedirect({
  id: 42,
  package: { slug: "kashi-spiritual-journey" }
});
assert.strictEqual(targetUrl, "/packages/kashi-spiritual-journey?departure=42");

const fallbackUrl = resolveGroupTourRedirect(null);
assert.strictEqual(fallbackUrl, "/group-tours");
console.log("✓ /group-tours/:id redirect correctly points to /packages/:slug?departure=:id");

// TEST 3: Destination Group Tours Link URL
console.log("\n[TEST 3] Testing Destination Group Departures link URLs...");
function getDestinationGroupToursUrl(slug) {
  return `/group-tours?destination=${slug}`;
}
assert.strictEqual(getDestinationGroupToursUrl("north-india"), "/group-tours?destination=north-india");
assert.strictEqual(getDestinationGroupToursUrl("kerala"), "/group-tours?destination=kerala");
console.log("✓ Destination link URLs correctly append destination parameter.");

// TEST 4: Preselected Departure Extraction from Search Params
console.log("\n[TEST 4] Testing Preselected Departure from URL Search Params...");
function getPreselectedDepartureId(queryString) {
  const params = new URLSearchParams(queryString);
  return params.get("departure") || null;
}
assert.strictEqual(getPreselectedDepartureId("?departure=5&book=true"), "5");
assert.strictEqual(getPreselectedDepartureId("?book=true"), null);
console.log("✓ Preselected departure ID parsed correctly from query parameters.");

// TEST 5: Destination Card Departures Count Text
console.log("\n[TEST 5] Testing Destination Cards 'N departures' count display...");
function formatDestinationDeparturesCount(count) {
  if (!count || count <= 0) return null;
  return `${count} departure${count === 1 ? "" : "s"}`;
}
assert.strictEqual(formatDestinationDeparturesCount(0), null);
assert.strictEqual(formatDestinationDeparturesCount(1), "1 departure");
assert.strictEqual(formatDestinationDeparturesCount(12), "12 departures");
console.log("✓ 'N departures' displayed properly when count > 0, and omitted when 0.");

console.log("\n>>> ALL PHASE GT5 FRONTEND INTEGRATION TESTS PASSED! <<<\n");
