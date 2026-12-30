import React, { useState, useEffect, useMemo, useContext } from "react";
import styles from "./ReservationModal.module.css";
import { AuthContext } from "../../context/AuthContext";
import { createSeatHold, getDepartureDetail } from "../../services/departure.service";
import { createBooking, payBooking, getInvoiceUrl } from "../../services/booking.service";
import { whatsappLink } from "../../utils/helper";

const getSessionId = () => {
  let s = sessionStorage.getItem("rv_session_id");
  if (!s) {
    s = "sess_" + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    sessionStorage.setItem("rv_session_id", s);
  }
  return s;
};

const STEP_TRAVELLERS = 1;
const STEP_AUTH = 2;
const STEP_DETAILS = 3;
const STEP_PAYMENT = 4;
const STEP_SUCCESS = 5;

export default function ReservationModal({
  departure,
  onClose,
  onSuccess,
  initialAdults = 2,
  initialChildren = 0,
}) {
  const { user, isAuthenticated, login, register } = useContext(AuthContext);

  const [step, setStep] = useState(STEP_TRAVELLERS);
  const [depData, setDepData] = useState(departure || null);

  // Configuration
  const [adults, setAdults] = useState(Math.max(1, Number(initialAdults) || 2));
  const [childrenWithBed, setChildrenWithBed] = useState(Math.max(0, Number(initialChildren) || 0));
  const [childrenNoBed, setChildrenNoBed] = useState(0);
  const [roomType, setRoomType] = useState("twin"); // twin, triple, single
  const [singleRooms, setSingleRooms] = useState(0);

  // Seat hold state
  const [hold, setHold] = useState(null);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState(0);
  const [isHoldExpired, setIsHoldExpired] = useState(false);

  // Auth form state for guest
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authMobile, setAuthMobile] = useState("");
  const [authError, setAuthError] = useState("");

  // Traveller details
  const totalSeats = adults + childrenWithBed + childrenNoBed;
  const [travellers, setTravellers] = useState([]);

  // Payment plan
  const [paymentPlan, setPaymentPlan] = useState("ADVANCE"); // ADVANCE or FULL
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  // Loading & error
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Refresh latest departure details on mount
  useEffect(() => {
    if (departure?.id) {
      getDepartureDetail(departure.id)
        .then((data) => setDepData(data))
        .catch(() => {});
    }
  }, [departure?.id]);

  // Total seats available
  const availableSeats = depData?.available_seats ?? depData?.seats_left ?? 0;

  // Single supplement detection
  const needsSingleSupplement = useMemo(() => {
    if (roomType === "single") return true;
    if (roomType === "twin" && adults % 2 !== 0) return true;
    return false;
  }, [roomType, adults]);

  useEffect(() => {
    if (roomType === "single") {
      setSingleRooms(adults);
    } else if (roomType === "twin" && adults % 2 !== 0) {
      setSingleRooms(1);
    } else {
      setSingleRooms(0);
    }
  }, [roomType, adults]);

  // Live price quote calculation (backend amounts are in paise)
  const quote = useMemo(() => {
    const baseAdult = depData?.price_from
      ? depData.price_from / 100
      : depData?.price
        ? depData.price / 100
        : depData?.price_override
          ? depData.price_override / 100
          : 10000;
    const pRoom = depData?.price_by_room || {};

    const twinRateExact = pRoom.twin ? pRoom.twin / 100 : baseAdult;
    const tripleRateExact = pRoom.triple ? pRoom.triple / 100 : baseAdult;
    const singleSuppExact = pRoom.single_supplement ? pRoom.single_supplement / 100 : Math.round(baseAdult * 0.35);
    const childWithBedRateExact = pRoom.child_with_bed ? pRoom.child_with_bed / 100 : Math.round(baseAdult * 0.75);
    const childNoBedRateExact = pRoom.child_no_bed ? pRoom.child_no_bed / 100 : Math.round(baseAdult * 0.5);

    const adultRateExact = roomType === "triple" ? tripleRateExact : twinRateExact;
    const adultRate = Math.round(adultRateExact);
    const singleSupp = Math.round(singleSuppExact);
    const childWithBedRate = Math.round(childWithBedRateExact);
    const childNoBedRate = Math.round(childNoBedRateExact);

    const adultsCost = Math.round(adultRateExact * adults);
    const singleCost = Math.round(singleSuppExact * singleRooms);
    const childWithBedCost = Math.round(childWithBedRateExact * childrenWithBed);
    const childNoBedCost = Math.round(childNoBedRateExact * childrenNoBed);

    const subtotal = adultsCost + singleCost + childWithBedCost + childNoBedCost;
    const gst = Math.round(subtotal * 0.05);
    const total = subtotal + gst;
    const advance = Math.round(total * 0.30);
    const balance = total - advance;

    return {
      adultRate,
      adultsCost,
      singleSupp,
      singleCost,
      childWithBedRate,
      childWithBedCost,
      childNoBedRate,
      childNoBedCost,
      subtotal,
      gst,
      total,
      advance,
      balance,
    };
  }, [depData, adults, childrenWithBed, childrenNoBed, roomType, singleRooms]);

  // Prepopulate travellers array when seats change
  useEffect(() => {
    setTravellers((prev) => {
      const next = [];
      for (let i = 0; i < totalSeats; i++) {
        const isLead = i === 0;
        const isChild = i >= adults;
        const existing = prev[i] || {};
        next.push({
          name: existing.name || (isLead && user?.name ? user.name : ""),
          age: existing.age || (isChild ? 8 : 28),
          gender: existing.gender || "M",
          mobile: existing.mobile || (isLead && user?.mobile ? user.mobile : ""),
          email: existing.email || (isLead && user?.email ? user.email : ""),
          is_child: isChild,
        });
      }
      return next;
    });
  }, [totalSeats, adults, user]);

  // Hold Timer countdown
  useEffect(() => {
    if (!hold?.expires_at) return;

    const target = new Date(hold.expires_at).getTime();

    const updateTimer = () => {
      const now = Date.now();
      const diff = Math.floor((target - now) / 1000);
      if (diff <= 0) {
        setHoldSecondsLeft(0);
        setIsHoldExpired(true);
      } else {
        setHoldSecondsLeft(diff);
        setIsHoldExpired(false);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [hold]);

  const formatTimer = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Step 1: Lock Seat Hold
  const handleCreateHold = async () => {
    if (totalSeats > availableSeats) {
      setError(`Only ${availableSeats} seat(s) currently available on this departure.`);
      return;
    }
    setError("");
    setBusy(true);

    try {
      const sessionId = getSessionId();
      const res = await createSeatHold(depData.id, {
        seats: totalSeats,
        session_id: sessionId,
        user_id: user?.id || null,
      });

      setHold(res);
      setIsHoldExpired(false);

      if (!isAuthenticated) {
        setStep(STEP_AUTH);
      } else {
        setStep(STEP_DETAILS);
      }
    } catch (err) {
      console.error("Hold failed:", err);
      const msg = err?.response?.data?.error?.message || err?.response?.data?.detail || err?.message || "Failed to hold seats";
      setError(msg);
      // Refresh departure availability
      if (depData?.id) {
        getDepartureDetail(depData.id).then((d) => setDepData(d)).catch(() => {});
      }
    } finally {
      setBusy(false);
    }
  };

  // Inline Auth for Guests
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setBusy(true);

    try {
      if (isRegisterMode) {
        await register({
          name: authName,
          email: authEmail,
          mobile: authMobile,
          password: authPassword,
        });
      } else {
        await login(authEmail, authPassword);
      }
      setStep(STEP_DETAILS);
    } catch (err) {
      setAuthError(err?.response?.data?.error?.message || err?.response?.data?.detail || err?.message || "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  // Step 3 -> 4: Validate Travellers
  const handleDetailsSubmit = (e) => {
    e.preventDefault();
    for (let i = 0; i < travellers.length; i++) {
      if (!travellers[i].name?.trim()) {
        setError(`Please enter the full name for Traveller #${i + 1}`);
        return;
      }
    }
    setError("");
    setStep(STEP_PAYMENT);
  };

  // Step 4: Pay & Confirm Reservation
  const handlePayAndConfirm = async () => {
    if (isHoldExpired) {
      setError("Your seat hold has expired. Please hold again.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const payload = {
        package_id: depData.package?.id || depData.package_id,
        departure_id: depData.id,
        hold_id: hold?.id || null,
        payment_plan: paymentPlan,
        adults: adults,
        children: childrenWithBed + childrenNoBed,
        room_type: roomType,
        children_with_bed: childrenWithBed,
        children_no_bed: childrenNoBed,
        single_rooms: singleRooms,
        travellers: travellers,
      };

      const booking = await createBooking(payload);

      // Execute mock payment (Advance or Full)
      const payAmountPaise = paymentPlan === "FULL"
        ? booking.total_amount
        : (booking.price_breakdown?.advance || booking.total_amount);

      const updatedBooking = await payBooking(booking.id, {
        amount: payAmountPaise,
        method: "MOCK",
      });

      setConfirmedBooking(updatedBooking);
      setStep(STEP_SUCCESS);
      if (onSuccess) onSuccess(updatedBooking);
    } catch (err) {
      console.error("Booking error:", err);
      const msg = err?.response?.data?.error?.message || err?.response?.data?.detail || err?.message || "Failed to confirm booking";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        {/* HEADER */}
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>
              {step === STEP_SUCCESS ? "Reservation Confirmed!" : `Reserve Seats: ${depData?.package?.title || "Group Tour"}`}
            </h2>
            <p className={styles.subtitle}>
              📅 {depData?.start_date} to {depData?.end_date} • 📍 From {depData?.departure_city}
            </p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* STEPPER */}
        {step !== STEP_SUCCESS && (
          <div className={styles.stepper}>
            <div className={`${styles.stepItem} ${step === STEP_TRAVELLERS ? styles.active : step > STEP_TRAVELLERS ? styles.done : ""}`}>
              <div className={styles.stepDot}>1</div>
              <span>Travellers</span>
            </div>
            {!isAuthenticated && (
              <div className={`${styles.stepItem} ${step === STEP_AUTH ? styles.active : step > STEP_AUTH ? styles.done : ""}`}>
                <div className={styles.stepDot}>2</div>
                <span>Account</span>
              </div>
            )}
            <div className={`${styles.stepItem} ${step === STEP_DETAILS ? styles.active : step > STEP_DETAILS ? styles.done : ""}`}>
              <div className={styles.stepDot}>{!isAuthenticated ? 3 : 2}</div>
              <span>Passenger Info</span>
            </div>
            <div className={`${styles.stepItem} ${step === STEP_PAYMENT ? styles.active : ""}`}>
              <div className={styles.stepDot}>{!isAuthenticated ? 4 : 3}</div>
              <span>Payment</span>
            </div>
          </div>
        )}

        {/* ACTIVE HOLD BANNER */}
        {hold && step !== STEP_SUCCESS && (
          <div className={`${styles.holdBanner} ${isHoldExpired ? styles.expired : ""}`}>
            <div>
              {isHoldExpired ? (
                <span>⚠️ Your seat hold has expired. Seats returned to pool.</span>
              ) : (
                <span>⏱️ Seats held! Complete booking within:</span>
              )}
            </div>
            <div className={styles.timer}>
              {isHoldExpired ? "EXPIRED" : formatTimer(holdSecondsLeft)}
            </div>
          </div>
        )}

        {/* BODY */}
        <div className={styles.content}>
          {error && <div className={styles.alertError}>{error}</div>}

          {/* STEP 1: CHOOSE TRAVELLERS */}
          {step === STEP_TRAVELLERS && (
            <div>
              <div className={styles.grid2}>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Adults (Age 12+)</label>
                  <select
                    className={styles.select}
                    value={adults}
                    onChange={(e) => setAdults(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <option key={n} value={n} disabled={n > availableSeats}>
                        {n} Adult{n > 1 ? "s" : ""} {n > availableSeats ? "(Exceeds availability)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Room Arrangement</label>
                  <select
                    className={styles.select}
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                  >
                    <option value="twin">Twin / Double Sharing</option>
                    <option value="triple">Triple Sharing (3 in room)</option>
                    <option value="single">Single Room (Private)</option>
                  </select>
                </div>
              </div>

              <div className={styles.grid2}>
                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Child with Bed (Age 5-11)</label>
                  <select
                    className={styles.select}
                    value={childrenWithBed}
                    onChange={(e) => setChildrenWithBed(Number(e.target.value))}
                  >
                    {[0, 1, 2, 3, 4].map((n) => (
                      <option key={n} value={n} disabled={adults + n > availableSeats}>
                        {n} Child{n > 1 ? "ren" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Child without Bed (Age 2-4)</label>
                  <select
                    className={styles.select}
                    value={childrenNoBed}
                    onChange={(e) => setChildrenNoBed(Number(e.target.value))}
                  >
                    {[0, 1, 2, 3, 4].map((n) => (
                      <option key={n} value={n} disabled={adults + childrenWithBed + n > availableSeats}>
                        {n} Child{n > 1 ? "ren" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Single supplement notice */}
              {needsSingleSupplement && (
                <div className={styles.alertWarning}>
                  <span>ℹ️</span>
                  <div>
                    <strong>Single Supplement Notice:</strong> A supplement of ₹{quote.singleSupp.toLocaleString("en-IN")} applies for solo room arrangement ({singleRooms} single room).
                  </div>
                </div>
              )}

              {/* Live Price Quote Box */}
              <div className={styles.priceBox}>
                <div className={styles.priceRow}>
                  <span>Adults ({adults} × ₹{quote.adultRate.toLocaleString("en-IN")}):</span>
                  <span>₹{quote.adultsCost.toLocaleString("en-IN")}</span>
                </div>
                {quote.singleCost > 0 && (
                  <div className={styles.priceRow}>
                    <span>Single Supplement ({singleRooms} room):</span>
                    <span>₹{quote.singleCost.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {quote.childWithBedCost > 0 && (
                  <div className={styles.priceRow}>
                    <span>Child with Bed ({childrenWithBed} × ₹{quote.childWithBedRate.toLocaleString("en-IN")}):</span>
                    <span>₹{quote.childWithBedCost.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {quote.childNoBedCost > 0 && (
                  <div className={styles.priceRow}>
                    <span>Child no Bed ({childrenNoBed} × ₹{quote.childNoBedRate.toLocaleString("en-IN")}):</span>
                    <span>₹{quote.childNoBedCost.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className={styles.priceRow}>
                  <span>GST (5%):</span>
                  <span>₹{quote.gst.toLocaleString("en-IN")}</span>
                </div>
                <div className={styles.priceRowTotal}>
                  <span>Total Tour Cost:</span>
                  <span>₹{quote.total.toLocaleString("en-IN")}</span>
                </div>
                <div className={styles.priceRowAdvance}>
                  <span>Deposit Payable Now (30%):</span>
                  <span>₹{quote.advance.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: INLINE LOGIN / SIGNUP FOR GUESTS */}
          {step === STEP_AUTH && (
            <div>
              <div style={{ marginBottom: 16 }}>
                <h3 style={{ margin: 0, fontSize: "1.1rem" }}>
                  {isRegisterMode ? "Create Your Account" : "Log In to Finalize"}
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "#6b7280" }}>
                  Your seats are locked and on hold. Log in or create an account to save your reservation.
                </p>
              </div>

              {authError && <div className={styles.alertError}>{authError}</div>}

              <form onSubmit={handleAuthSubmit}>
                {isRegisterMode && (
                  <div className={styles.grid2}>
                    <div className={styles.fieldGroup}>
                      <label className={styles.label}>Full Name</label>
                      <input
                        className={styles.input}
                        required
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="John Doe"
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label className={styles.label}>Mobile Number</label>
                      <input
                        className={styles.input}
                        required
                        value={authMobile}
                        onChange={(e) => setAuthMobile(e.target.value)}
                        placeholder="9876543210"
                      />
                    </div>
                  </div>
                )}

                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Email Address</label>
                  <input
                    type="email"
                    className={styles.input}
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.label}>Password</label>
                  <input
                    type="password"
                    className={styles.input}
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 20 }}>
                  <button
                    type="button"
                    style={{ background: "none", border: "none", color: "#0d9488", cursor: "pointer", fontSize: "0.875rem" }}
                    onClick={() => setIsRegisterMode(!isRegisterMode)}
                  >
                    {isRegisterMode ? "Already have an account? Log in" : "New traveller? Create account"}
                  </button>

                  <button type="submit" className={styles.btnPrimary} disabled={busy}>
                    {busy ? "Signing in..." : isRegisterMode ? "Create Account & Continue" : "Log In & Continue"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 3: TRAVELLER DETAILS */}
          {step === STEP_DETAILS && (
            <form onSubmit={handleDetailsSubmit}>
              <h3 style={{ margin: "0 0 16px", fontSize: "1.1rem" }}>Passenger Information</h3>
              {travellers.map((tr, idx) => (
                <div key={idx} style={{ background: "var(--surface-alt, #f5f3ec)", border: "1px solid var(--border, #e5e7eb)", borderRadius: 10, padding: 16, marginBottom: 14 }}>
                  <div style={{ fontWeight: 700, fontSize: "0.9rem", marginBottom: 10, color: "var(--text, #111827)" }}>
                    Passenger #{idx + 1} {idx === 0 ? "(Lead Passenger)" : tr.is_child ? "(Child)" : "(Adult)"}
                  </div>
                  <div className={styles.grid3}>
                    <div className={styles.fieldGroup}>
                      <label className={styles.label}>Full Name *</label>
                      <input
                        className={styles.input}
                        required
                        value={tr.name}
                        onChange={(e) => {
                          const copy = [...travellers];
                          copy[idx].name = e.target.value;
                          setTravellers(copy);
                        }}
                        placeholder="As on Government ID"
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label className={styles.label}>Age *</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        className={styles.input}
                        required
                        value={tr.age}
                        onChange={(e) => {
                          const copy = [...travellers];
                          copy[idx].age = Number(e.target.value);
                          setTravellers(copy);
                        }}
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label className={styles.label}>Gender</label>
                      <select
                        className={styles.select}
                        value={tr.gender}
                        onChange={(e) => {
                          const copy = [...travellers];
                          copy[idx].gender = e.target.value;
                          setTravellers(copy);
                        }}
                      >
                        <option value="M">Male</option>
                        <option value="F">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  {idx === 0 && (
                    <div className={styles.grid2}>
                      <div className={styles.fieldGroup}>
                        <label className={styles.label}>Contact Mobile *</label>
                        <input
                          className={styles.input}
                          required
                          value={tr.mobile}
                          onChange={(e) => {
                            const copy = [...travellers];
                            copy[idx].mobile = e.target.value;
                            setTravellers(copy);
                          }}
                          placeholder="Lead traveller mobile"
                        />
                      </div>
                      <div className={styles.fieldGroup}>
                        <label className={styles.label}>Contact Email *</label>
                        <input
                          type="email"
                          className={styles.input}
                          required
                          value={tr.email}
                          onChange={(e) => {
                            const copy = [...travellers];
                            copy[idx].email = e.target.value;
                            setTravellers(copy);
                          }}
                          placeholder="Confirmation email"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </form>
          )}

          {/* STEP 4: PAYMENT PLAN & PAY */}
          {step === STEP_PAYMENT && (
            <div>
              <h3 style={{ margin: "0 0 8px", fontSize: "1.1rem" }}>Select Payment Option</h3>
              <p style={{ margin: "0 0 16px", fontSize: "0.85rem", color: "#6b7280" }}>
                Choose whether to secure your seats with a 30% advance or pay in full today.
              </p>

              <div className={styles.planCards}>
                <div
                  className={`${styles.planCard} ${paymentPlan === "ADVANCE" ? styles.selected : ""}`}
                  onClick={() => setPaymentPlan("ADVANCE")}
                >
                  <div className={styles.planTitle}>Pay 30% Advance</div>
                  <div className={styles.planAmount}>₹{quote.advance.toLocaleString("en-IN")}</div>
                  <div className={styles.planDesc}>
                    Lock seats now. Balance ₹{quote.balance.toLocaleString("en-IN")} payable 15 days before departure.
                  </div>
                </div>

                <div
                  className={`${styles.planCard} ${paymentPlan === "FULL" ? styles.selected : ""}`}
                  onClick={() => setPaymentPlan("FULL")}
                >
                  <div className={styles.planTitle}>Pay Full Amount</div>
                  <div className={styles.planAmount}>₹{quote.total.toLocaleString("en-IN")}</div>
                  <div className={styles.planDesc}>
                    One-time complete payment. Instant voucher and priority check-in.
                  </div>
                </div>
              </div>

              <div className={styles.priceBox}>
                <div className={styles.priceRow}>
                  <span>Total Booking Amount:</span>
                  <span>₹{quote.total.toLocaleString("en-IN")}</span>
                </div>
                <div className={styles.priceRowAdvance}>
                  <span>Amount Payable Now:</span>
                  <span>₹{(paymentPlan === "FULL" ? quote.total : quote.advance).toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: SUCCESS CONFIRMATION */}
          {step === STEP_SUCCESS && confirmedBooking && (
            <div className={styles.successBox}>
              <svg className={styles.successIcon} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 style={{ margin: "0 0 4px", fontSize: "1.4rem", color: "var(--text, #111827)" }}>
                Your Seat is Confirmed!
              </h3>
              <p style={{ margin: 0, color: "#6b7280", fontSize: "0.95rem" }}>
                Your reservation for {depData?.package?.title} starting on {depData?.start_date} is secured.
              </p>

              <div className={styles.refBadge}>
                Ref: {confirmedBooking.reference}
              </div>

              <div className={styles.actionsGrid}>
                <a
                  href={getInvoiceUrl(confirmedBooking.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnPrimary}
                  style={{ justifyContent: "center", textDecoration: "none" }}
                >
                  📄 Download Tax Invoice (PDF)
                </a>

                <a
                  href={whatsappLink(
                    "919876543210",
                    `Hi Roamy Vibes, I've confirmed my group departure booking ${confirmedBooking.reference} for ${depData?.package?.title} on ${depData?.start_date}!`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnSecondary}
                  style={{ textAlign: "center", textDecoration: "none" }}
                >
                  💬 Share on WhatsApp
                </a>

                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => {
                    onClose();
                    window.location.href = "/portal";
                  }}
                >
                  View in My Bookings
                </button>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER ACTIONS */}
        {step !== STEP_SUCCESS && (
          <div className={styles.footer}>
            {step === STEP_TRAVELLERS ? (
              <button type="button" className={styles.btnSecondary} onClick={onClose}>
                Cancel
              </button>
            ) : isHoldExpired ? (
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={handleCreateHold}
                disabled={busy}
              >
                🔄 Hold Again
              </button>
            ) : (
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                disabled={busy}
              >
                Back
              </button>
            )}

            {step === STEP_TRAVELLERS && (
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={handleCreateHold}
                disabled={busy || totalSeats > availableSeats}
              >
                {busy ? "Locking seats..." : "Lock Seats & Continue →"}
              </button>
            )}

            {step === STEP_DETAILS && (
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={handleDetailsSubmit}
                disabled={busy || isHoldExpired}
              >
                Proceed to Payment →
              </button>
            )}

            {step === STEP_PAYMENT && (
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={handlePayAndConfirm}
                disabled={busy || isHoldExpired}
              >
                {busy ? "Confirming..." : `Pay ₹${(paymentPlan === "FULL" ? quote.total : quote.advance).toLocaleString("en-IN")} & Confirm`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
