import assert from "node:assert";

console.log("Running Phase GT6 frontend test suite...");

// 1. Single supplement rule test
function calculateSingleRooms(adults, roomType) {
  if (roomType === "single") return adults;
  if (roomType === "twin" && adults % 2 !== 0) return 1;
  return 0;
}

assert.strictEqual(calculateSingleRooms(1, "twin"), 1, "Solo adult in twin room must have single supplement");
assert.strictEqual(calculateSingleRooms(2, "twin"), 0, "2 adults in twin room share a room, no single supplement");
assert.strictEqual(calculateSingleRooms(3, "twin"), 1, "3 adults in twin room requires 1 single room supplement");
assert.strictEqual(calculateSingleRooms(4, "twin"), 0, "4 adults in twin room share 2 rooms, no supplement");
assert.strictEqual(calculateSingleRooms(2, "single"), 2, "2 adults in single rooms requires 2 single supplements");

// 2. Pricing quote breakdown math test
function computeQuote({ baseAdult, singleSupplement, adults, roomType, childrenWithBed, childrenNoBed }) {
  const singleRooms = calculateSingleRooms(adults, roomType);
  const adultsCost = baseAdult * adults;
  const singleCost = singleSupplement * singleRooms;
  const childBedCost = Math.round(baseAdult * 0.75) * (childrenWithBed || 0);
  const childNoBedCost = Math.round(baseAdult * 0.5) * (childrenNoBed || 0);

  const subtotal = adultsCost + singleCost + childBedCost + childNoBedCost;
  const gst = Math.round(subtotal * 0.05);
  const total = subtotal + gst;
  const advance = Math.round(total * 0.25);
  const balance = total - advance;

  return { adultsCost, singleCost, subtotal, gst, total, advance, balance };
}

const q1 = computeQuote({
  baseAdult: 20000,
  singleSupplement: 7000,
  adults: 2,
  roomType: "twin",
  childrenWithBed: 1,
  childrenNoBed: 0,
});
// 2 adults: 40000 + child bed: 15000 = 55000
assert.strictEqual(q1.subtotal, 55000);
assert.strictEqual(q1.gst, 2750);
assert.strictEqual(q1.total, 57750);
assert.strictEqual(q1.advance, 14438);
assert.strictEqual(q1.advance + q1.balance, q1.total);

// Solo traveller test
const qSolo = computeQuote({
  baseAdult: 20000,
  singleSupplement: 7000,
  adults: 1,
  roomType: "twin",
});
// 1 adult (20000) + single supplement (7000) = 27000
assert.strictEqual(qSolo.subtotal, 27000);
assert.strictEqual(qSolo.gst, 1350);
assert.strictEqual(qSolo.total, 28350);
assert.strictEqual(qSolo.advance, 7088);

// 3. Hold timer format test
function formatTimer(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

assert.strictEqual(formatTimer(86400), "24:00:00");
assert.strictEqual(formatTimer(3665), "01:01:05");
assert.strictEqual(formatTimer(45), "00:00:45");

// 4. WhatsApp link format test
function whatsappLink(mobile, message) {
  const cleanMobile = mobile.replace(/[^0-9]/g, "");
  return `https://wa.me/${cleanMobile}?text=${encodeURIComponent(message)}`;
}

const wa = whatsappLink("+91 98765-43210", "Reservation Confirmed: BK-12345");
assert.ok(wa.includes("https://wa.me/919876543210"));
assert.ok(wa.includes("Reservation%20Confirmed%3A%20BK-12345"));

console.log("All Phase GT6 frontend unit assertions passed successfully!");
