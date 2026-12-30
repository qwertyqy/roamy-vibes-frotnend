import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { getDepartures, getPackage, getQuote } from "../../services/package.service";
import { createSeatHold } from "../../services/departure.service";
import { createBooking, getInvoiceUrl, payBooking } from "../../services/booking.service";
import api, { errorMessage } from "../../services/api";
import { formatDate, formatINR } from "../../utils/formatter";
import { PACKAGE_FALLBACK_IMAGE, resolveImageUrl } from "../../utils/helper";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import styles from "./PackageBookPage.module.css";

const STEPS = [
  { num: 1, label: "Trip & Date" },
  { num: 2, label: "Travellers" },
  { num: 3, label: "Review & Payment" },
  { num: 4, label: "Confirmed" },
];

function getSessionId() {
  let sid = localStorage.getItem("roamy_session_id");
  if (!sid) {
    sid = "sess_" + Math.random().toString(36).substring(2, 12) + Date.now().toString(36);
    localStorage.setItem("roamy_session_id", sid);
  }
  return sid;
}

function addDaysIso(dateStr, daysToAdd) {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + Math.max(0, daysToAdd - 1));
  return d.toISOString().slice(0, 10);
}

function defaultCustomDate() {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().slice(0, 10);
}

export default function PackageBookPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const draftKey = `roamy_book_draft_${slug}`;
  const savedDraft = useMemo(() => {
    try {
      const raw = sessionStorage.getItem(draftKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [draftKey]);

  const initialDepId = searchParams.get("departureId") || savedDraft?.departureId || "";
  const initialAdults = Math.max(1, Number(searchParams.get("adults") || savedDraft?.adults || 2));
  const initialChildren = Math.max(0, Number(searchParams.get("children") || savedDraft?.children || 0));

  const [pkg, setPkg] = useState(null);
  const [departures, setDepartures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState("");

  const [step, setStep] = useState(() => {
    const reqStep = Number(searchParams.get("step") || savedDraft?.step || 1);
    return reqStep >= 1 && reqStep <= 3 ? reqStep : 1;
  });

  // Step 1 state
  const [tripMode, setTripMode] = useState(
    savedDraft?.tripMode || (initialDepId ? "departure" : "custom")
  );
  const [departureId, setDepartureId] = useState(String(initialDepId || ""));
  const [customDate, setCustomDate] = useState(savedDraft?.customDate || defaultCustomDate());
  const [adults, setAdults] = useState(initialAdults);
  const [children, setChildren] = useState(initialChildren);
  const [roomType, setRoomType] = useState(savedDraft?.roomType || "twin");
  const [childrenWithBed, setChildrenWithBed] = useState(savedDraft?.childrenWithBed || 0);
  const [childrenNoBed, setChildrenNoBed] = useState(savedDraft?.childrenNoBed || 0);
  const [singleRooms, setSingleRooms] = useState(savedDraft?.singleRooms || 0);

  // Live quote state
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

  // Step 2 state
  const [travellers, setTravellers] = useState(savedDraft?.travellers || []);
  const [categoryNote, setCategoryNote] = useState(savedDraft?.categoryNote || "");
  const [passportConfirmed, setPassportConfirmed] = useState(Boolean(savedDraft?.passportConfirmed));
  const [stepErr, setStepErr] = useState("");

  // Step 3 & 4 state
  const [paymentPlan, setPaymentPlan] = useState("ADVANCE");
  const [hold, setHold] = useState(null);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [paying, setPaying] = useState(false);
  const [payErr, setPayErr] = useState("");

  // Load package & departures
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadErr("");
    getPackage(slug)
      .then(async (p) => {
        if (!active) return;
        setPkg(p);
        try {
          const deps = await getDepartures(p.id);
          if (!active) return;
          const openDeps = (Array.isArray(deps) ? deps : []).filter(
            (d) => d.status !== "CANCELLED" && !d.sales_closed
          );
          setDepartures(openDeps);
          if (initialDepId && openDeps.some((d) => String(d.id) === String(initialDepId))) {
            setTripMode("departure");
            setDepartureId(String(initialDepId));
          } else if (!savedDraft?.tripMode && openDeps.length > 0) {
            // Keep custom default unless departureId was passed; allow easy switch
          }
        } catch {
          if (active) setDepartures([]);
        }
      })
      .catch((err) => {
        if (active) setLoadErr(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const selectedDeparture = useMemo(
    () => departures.find((d) => String(d.id) === String(departureId)) || null,
    [departures, departureId]
  );

  // Sync single rooms automatically
  useEffect(() => {
    if (roomType === "single") {
      setSingleRooms(adults);
    } else if (roomType === "twin" && adults % 2 !== 0) {
      setSingleRooms(1);
    } else {
      setSingleRooms(0);
    }
  }, [roomType, adults]);

  // Keep children bed counts in sync with children count
  useEffect(() => {
    if (children === 0) {
      setChildrenWithBed(0);
      setChildrenNoBed(0);
    } else if (childrenWithBed + childrenNoBed !== children) {
      setChildrenWithBed(children);
      setChildrenNoBed(0);
    }
  }, [children]);

  // Dynamic quote call via POST /api/v1/packages/{id}/quote
  useEffect(() => {
    if (!pkg?.id) return;
    let active = true;
    setQuoteLoading(true);
    const depParam = tripMode === "departure" && selectedDeparture ? selectedDeparture.id : null;
    getQuote(pkg.id, { adults, children, departure_id: depParam })
      .then((q) => {
        if (active) setQuote(q);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setQuoteLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pkg?.id, adults, children, tripMode, selectedDeparture]);

  // Maintain traveller rows
  const totalSeats = adults + children;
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

  // Persist draft for seamless return after login
  useEffect(() => {
    if (step === 4) {
      sessionStorage.removeItem(draftKey);
      return;
    }
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          step,
          tripMode,
          departureId,
          customDate,
          adults,
          children,
          roomType,
          childrenWithBed,
          childrenNoBed,
          singleRooms,
          travellers,
          categoryNote,
          passportConfirmed,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [
    draftKey,
    step,
    tripMode,
    departureId,
    customDate,
    adults,
    children,
    roomType,
    childrenWithBed,
    childrenNoBed,
    singleRooms,
    travellers,
    categoryNote,
    passportConfirmed,
  ]);

  if (loading) return <Loader text="Preparing checkout..." />;
  if (loadErr || !pkg) {
    return (
      <div className={styles.pageWrap}>
        <ErrorState message={loadErr || "Package not found."} />
      </div>
    );
  }

  const coverUrl = resolveImageUrl(pkg.cover_image) || PACKAGE_FALLBACK_IMAGE;
  const days = pkg.duration_days ?? 1;
  const nights = pkg.duration_nights ?? Math.max(0, days - 1);
  const categoryLower = String(pkg.category || pkg.package_category?.slug || "").toLowerCase();
  const isInternational = categoryLower.includes("international");
  const isHoneymoon = categoryLower.includes("couple") || categoryLower.includes("honeymoon");
  const isFamily = categoryLower.includes("family");

  const effectiveStartDate =
    tripMode === "departure" && selectedDeparture ? selectedDeparture.start_date : customDate;
  const effectiveEndDate =
    tripMode === "departure" && selectedDeparture
      ? selectedDeparture.end_date || addDaysIso(selectedDeparture.start_date, days)
      : addDaysIso(customDate, days);

  const totalAmountPaise = quote?.total ?? (pkg.base_price || 0) * adults;
  const advanceAmountPaise = quote?.advance ?? Math.round(totalAmountPaise * 0.3);
  const payableNowPaise = paymentPlan === "FULL" ? totalAmountPaise : advanceAmountPaise;

  const handleStep1Next = () => {
    setStepErr("");
    if (tripMode === "departure") {
      if (!selectedDeparture) {
        setStepErr("Please select an available fixed departure or switch to Custom Private Trip.");
        return;
      }
      const avail = selectedDeparture.seats_left ?? selectedDeparture.capacity - selectedDeparture.booked;
      if (totalSeats > avail) {
        setStepErr(`Only ${avail} seat(s) remain on this departure.`);
        return;
      }
    } else if (!customDate) {
      setStepErr("Please select your preferred start date.");
      return;
    }
    setStep(2);
  };

  const handleLoginRedirect = () => {
    const qs = new URLSearchParams({
      adults: String(adults),
      children: String(children),
      step: "2",
      ...(tripMode === "departure" && departureId ? { departureId } : {}),
    }).toString();
    navigate("/login", { state: { from: `${location.pathname}?${qs}` } });
  };

  const handleStep2Next = (e) => {
    e.preventDefault();
    setStepErr("");
    for (let i = 0; i < travellers.length; i++) {
      const tr = travellers[i];
      if (!tr.name?.trim() || tr.name.trim().length < 2) {
        setStepErr(`Please enter a valid full name for Traveller ${i + 1}.`);
        return;
      }
      if (!tr.age || Number(tr.age) < 1 || Number(tr.age) > 110) {
        setStepErr(`Please enter a valid age for Traveller ${i + 1}.`);
        return;
      }
    }
    if (isInternational && !passportConfirmed) {
      setStepErr("Please confirm passport validity (6+ months) for international travel.");
      return;
    }
    setStep(3);
  };

  const handlePaySecurely = async () => {
    setPayErr("");
    setPaying(true);
    try {
      let activeBooking = createdBooking;

      if (!activeBooking) {
        let activeHold = hold;
        if (tripMode === "departure" && selectedDeparture && !activeHold) {
          try {
            activeHold = await createSeatHold(selectedDeparture.id, {
              seats: totalSeats,
              session_id: getSessionId(),
              user_id: user?.id || null,
            });
            setHold(activeHold);
          } catch {
            // Proceed cleanly even if hold creation falls back to direct seat check in createBooking
          }
        }

        const travellersPayload = travellers.map((t, idx) => ({
          ...t,
          ...(idx === 0 && categoryNote.trim() ? { preference_note: categoryNote.trim() } : {}),
        }));

        activeBooking = await createBooking({
          package_id: pkg.id,
          departure_id: tripMode === "departure" && selectedDeparture ? selectedDeparture.id : null,
          hold_id: activeHold?.id || null,
          payment_plan: paymentPlan,
          travel_date: effectiveStartDate || null,
          adults,
          children,
          room_type: roomType,
          children_with_bed: childrenWithBed,
          children_no_bed: childrenNoBed,
          single_rooms: singleRooms,
          travellers: travellersPayload,
        });
        setCreatedBooking(activeBooking);
      }

      const duePaise = Math.max(0, (activeBooking.total_amount || 0) - (activeBooking.paid_amount || 0));
      const amountToPay =
        paymentPlan === "FULL"
          ? duePaise
          : Math.min(duePaise, activeBooking.price_breakdown?.advance || payableNowPaise);

      const paidBooking = await payBooking(activeBooking.id, {
        method: "MOCK",
        amount: amountToPay > 0 ? amountToPay : undefined,
      });
      setCreatedBooking(paidBooking);
      setStep(4);
    } catch (err) {
      setPayErr(errorMessage(err));
    } finally {
      setPaying(false);
    }
  };

  const handleOpenInvoice = async () => {
    if (!createdBooking?.id) return;
    try {
      const res = await api.get(`/bookings/${createdBooking.id}/invoice`, { responseType: "text" });
      const blob = new Blob([res.data], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      window.open(getInvoiceUrl(createdBooking.id), "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className={styles.pageWrap}>
      <div className={styles.container}>
        {/* Breadcrumb */}
        <div className={styles.breadcrumb}>
          <Link to="/packages">Packages</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/packages/${pkg.slug}`}>{pkg.title}</Link>
          <span aria-hidden="true">/</span>
          <span>Checkout</span>
        </div>

        {/* 4-Step Progress Indicator */}
        <nav className={styles.stepper} aria-label="Booking steps">
          {STEPS.map((s, idx) => {
            const isDone = step > s.num;
            const isActive = step === s.num;
            return (
              <div key={s.num} className={styles.stepItem}>
                <div
                  className={`${styles.stepCircle} ${
                    isActive ? styles.stepCircleActive : isDone ? styles.stepCircleDone : ""
                  }`}
                >
                  {isDone ? "✓" : s.num}
                </div>
                <span className={`${styles.stepLabel} ${isActive ? styles.stepLabelActive : ""}`}>
                  {s.label}
                </span>
                {idx < STEPS.length - 1 && <div className={styles.stepLine} aria-hidden="true" />}
              </div>
            );
          })}
        </nav>

        <div className={styles.checkoutGrid}>
          {/* ── LEFT COLUMN (65%): Active Step Form ─────────────────── */}
          <div className={styles.mainCol}>
            {stepErr && (
              <div className={styles.errorBanner} role="alert">
                {stepErr}
              </div>
            )}

            {/* STEP 1: TRIP & DATE */}
            {step === 1 && (
              <section className={styles.card}>
                <h1 className={styles.stepTitle}>1. Select Trip Type, Dates &amp; Travellers</h1>
                <p className={styles.stepSub}>
                  Choose a fixed group departure or customize your own private travel dates.
                </p>

                <div className={styles.modeToggleGrid}>
                  <button
                    type="button"
                    className={`${styles.modeCard} ${tripMode === "departure" ? styles.modeCardActive : ""}`}
                    onClick={() => {
                      setTripMode("departure");
                      if (!departureId && departures.length > 0) {
                        setDepartureId(String(departures[0].id));
                      }
                    }}
                  >
                    <strong>Fixed Group Departure</strong>
                    <span>
                      {departures.length > 0
                        ? `${departures.length} scheduled batch(es)`
                        : "No open batches currently"}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`${styles.modeCard} ${tripMode === "custom" ? styles.modeCardActive : ""}`}
                    onClick={() => setTripMode("custom")}
                  >
                    <strong>Custom Private Trip</strong>
                    <span>Pick any preferred start date</span>
                  </button>
                </div>

                {tripMode === "departure" ? (
                  <div className={styles.fieldBlock}>
                    <label htmlFor="dep-select" className={styles.label}>
                      Select Group Departure Batch
                    </label>
                    {departures.length === 0 ? (
                      <div className={styles.infoNote}>
                        No fixed group departures are available for this package right now. Switch
                        to <strong>Custom Private Trip</strong> above to pick your own dates.
                      </div>
                    ) : (
                      <select
                        id="dep-select"
                        className={styles.select}
                        value={departureId}
                        onChange={(e) => setDepartureId(e.target.value)}
                      >
                        <option value="">-- Choose a departure --</option>
                        {departures.map((d) => {
                          const avail = d.seats_left ?? d.capacity - d.booked;
                          return (
                            <option key={d.id} value={d.id} disabled={avail <= 0}>
                              {formatDate(d.start_date)} ({d.departure_city}) · {avail} seats left ·{" "}
                              {formatINR(d.price_from || d.price || pkg.base_price)}
                            </option>
                          );
                        })}
                      </select>
                    )}
                  </div>
                ) : (
                  <div className={styles.twoCol}>
                    <div className={styles.fieldBlock}>
                      <label htmlFor="custom-start-date" className={styles.label}>
                        Preferred Start Date
                      </label>
                      <input
                        id="custom-start-date"
                        type="date"
                        className={styles.input}
                        min={new Date().toISOString().slice(0, 10)}
                        value={customDate}
                        onChange={(e) => setCustomDate(e.target.value)}
                      />
                    </div>
                    <div className={styles.fieldBlock}>
                      <span className={styles.label}>Estimated Return Date</span>
                      <div className={styles.readOnlyBox}>
                        {effectiveEndDate ? formatDate(effectiveEndDate) : "Select start date"}
                      </div>
                    </div>
                  </div>
                )}

                <div className={styles.countersGrid}>
                  <div className={styles.counterCard}>
                    <div>
                      <strong>Adults (12+ yrs)</strong>
                      <span>Standard twin/triple bed</span>
                    </div>
                    <div className={styles.counterBtns}>
                      <button
                        type="button"
                        aria-label="Decrease adults"
                        onClick={() => setAdults((a) => Math.max(1, a - 1))}
                      >
                        −
                      </button>
                      <span>{adults}</span>
                      <button
                        type="button"
                        aria-label="Increase adults"
                        onClick={() => setAdults((a) => Math.min(20, a + 1))}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className={styles.counterCard}>
                    <div>
                      <strong>Children (2–11 yrs)</strong>
                      <span>With or without extra bed</span>
                    </div>
                    <div className={styles.counterBtns}>
                      <button
                        type="button"
                        aria-label="Decrease children"
                        onClick={() => setChildren((c) => Math.max(0, c - 1))}
                      >
                        −
                      </button>
                      <span>{children}</span>
                      <button
                        type="button"
                        aria-label="Increase children"
                        onClick={() => setChildren((c) => Math.min(10, c + 1))}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className={styles.twoCol}>
                  <div className={styles.fieldBlock}>
                    <label htmlFor="room-type" className={styles.label}>
                      Room Preference
                    </label>
                    <select
                      id="room-type"
                      className={styles.select}
                      value={roomType}
                      onChange={(e) => setRoomType(e.target.value)}
                    >
                      <option value="twin">Twin Sharing (2 per room)</option>
                      <option value="triple">Triple Sharing (3 per room)</option>
                      <option value="single">Single Occupancy</option>
                    </select>
                  </div>

                  {children > 0 && (
                    <div className={styles.fieldBlock}>
                      <label htmlFor="child-bed" className={styles.label}>
                        Children With Extra Bed
                      </label>
                      <select
                        id="child-bed"
                        className={styles.select}
                        value={childrenWithBed}
                        onChange={(e) => {
                          const wb = Number(e.target.value);
                          setChildrenWithBed(wb);
                          setChildrenNoBed(Math.max(0, children - wb));
                        }}
                      >
                        {Array.from({ length: children + 1 }, (_, n) => (
                          <option key={n} value={n}>
                            {n} with bed, {children - n} no bed
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className={styles.stepFooter}>
                  <Link to={`/packages/${pkg.slug}`} className={styles.btnGhost}>
                    &larr; Back to Details
                  </Link>
                  <button type="button" className={styles.btnPrimary} onClick={handleStep1Next}>
                    <span>Continue to Travellers</span>
                    <span aria-hidden="true">&rarr;</span>
                  </button>
                </div>
              </section>
            )}

            {/* STEP 2: TRAVELLER DETAILS */}
            {step === 2 && (
              <section className={styles.card}>
                <h1 className={styles.stepTitle}>2. Traveller Details</h1>
                <p className={styles.stepSub}>
                  Provide guest details for reservations, vouchers, and tour coordination.
                </p>

                {!isAuthenticated ? (
                  <div className={styles.authGuardBox}>
                    <h3>Sign in to Continue Your Booking</h3>
                    <p>
                      Log in or create an account to save your traveller details and link this
                      booking to <strong>My Bookings</strong>. Your trip selection will be preserved.
                    </p>
                    <div className={styles.authGuardActions}>
                      <button type="button" className={styles.btnGhost} onClick={() => setStep(1)}>
                        &larr; Back
                      </button>
                      <button type="button" className={styles.btnPrimary} onClick={handleLoginRedirect}>
                        Login / Register to Continue &rarr;
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleStep2Next} className={styles.travellersForm}>
                    {travellers.map((tr, idx) => (
                      <div key={idx} className={styles.travellerBox}>
                        <div className={styles.travellerHeader}>
                          <strong>
                            Traveller {idx + 1} {idx === 0 ? "(Lead Guest)" : tr.is_child ? "(Child)" : "(Adult)"}
                          </strong>
                        </div>
                        <div className={styles.travellerGrid}>
                          <div className={styles.fieldBlock}>
                            <label className={styles.label}>Full Name *</label>
                            <input
                              type="text"
                              className={styles.input}
                              value={tr.name}
                              onChange={(e) => {
                                const next = [...travellers];
                                next[idx] = { ...tr, name: e.target.value };
                                setTravellers(next);
                              }}
                              required
                            />
                          </div>
                          <div className={styles.fieldBlock}>
                            <label className={styles.label}>Age *</label>
                            <input
                              type="number"
                              min={1}
                              max={110}
                              className={styles.input}
                              value={tr.age}
                              onChange={(e) => {
                                const next = [...travellers];
                                next[idx] = { ...tr, age: Number(e.target.value) };
                                setTravellers(next);
                              }}
                              required
                            />
                          </div>
                          <div className={styles.fieldBlock}>
                            <label className={styles.label}>Gender</label>
                            <select
                              className={styles.select}
                              value={tr.gender}
                              onChange={(e) => {
                                const next = [...travellers];
                                next[idx] = { ...tr, gender: e.target.value };
                                setTravellers(next);
                              }}
                            >
                              <option value="M">Male</option>
                              <option value="F">Female</option>
                              <option value="O">Other</option>
                            </select>
                          </div>
                          {idx === 0 && (
                            <>
                              <div className={styles.fieldBlock}>
                                <label className={styles.label}>Phone Number</label>
                                <input
                                  type="tel"
                                  className={styles.input}
                                  value={tr.mobile}
                                  onChange={(e) => {
                                    const next = [...travellers];
                                    next[idx] = { ...tr, mobile: e.target.value };
                                    setTravellers(next);
                                  }}
                                />
                              </div>
                              <div className={styles.fieldBlock}>
                                <label className={styles.label}>Email</label>
                                <input
                                  type="email"
                                  className={styles.input}
                                  value={tr.email}
                                  onChange={(e) => {
                                    const next = [...travellers];
                                    next[idx] = { ...tr, email: e.target.value };
                                    setTravellers(next);
                                  }}
                                />
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    ))}

                    {(isHoneymoon || isFamily || isInternational) && (
                      <div className={styles.categoryPrefsBox}>
                        {isInternational && (
                          <label className={styles.checkboxLabel}>
                            <input
                              type="checkbox"
                              checked={passportConfirmed}
                              onChange={(e) => setPassportConfirmed(e.target.checked)}
                            />
                            <span>
                              I confirm all travellers hold passports valid for at least 6 months
                              beyond the return date.
                            </span>
                          </label>
                        )}
                        <div className={styles.fieldBlock}>
                          <label htmlFor="cat-note" className={styles.label}>
                            {isHoneymoon
                              ? "Honeymoon Room / Celebration Preferences (Optional)"
                              : isFamily
                              ? "Family Bedding / Meal Preferences (Optional)"
                              : "Special Requests / Dietary Notes (Optional)"}
                          </label>
                          <input
                            id="cat-note"
                            type="text"
                            className={styles.input}
                            placeholder="e.g. King bed, vegetarian meals, adjoining rooms..."
                            value={categoryNote}
                            onChange={(e) => setCategoryNote(e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    <div className={styles.stepFooter}>
                      <button type="button" className={styles.btnGhost} onClick={() => setStep(1)}>
                        &larr; Back
                      </button>
                      <button type="submit" className={styles.btnPrimary}>
                        <span>Continue to Review &amp; Payment</span>
                        <span aria-hidden="true">&rarr;</span>
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {/* STEP 3: REVIEW & PAYMENT */}
            {step === 3 && (
              <section className={styles.card}>
                <h1 className={styles.stepTitle}>3. Review &amp; Payment</h1>
                <p className={styles.stepSub}>
                  Verify your itinerary, passenger list, and choose your payment plan.
                </p>

                {payErr && (
                  <div className={styles.errorBanner} role="alert">
                    {payErr}
                  </div>
                )}

                <div className={styles.reviewBlock}>
                  <div className={styles.reviewHead}>
                    <strong>Trip &amp; Dates</strong>
                    <button type="button" className={styles.editLink} onClick={() => setStep(1)}>
                      Edit
                    </button>
                  </div>
                  <p>
                    {tripMode === "departure" && selectedDeparture
                      ? `Fixed Departure · ${formatDate(selectedDeparture.start_date)} (${selectedDeparture.departure_city})`
                      : `Custom Private Trip · ${formatDate(effectiveStartDate)} → ${formatDate(effectiveEndDate)}`}
                  </p>
                  <p>
                    {adults} Adult(s)
                    {children > 0 ? `, ${children} Child(ren)` : ""} · Room: {roomType}
                  </p>
                </div>

                <div className={styles.reviewBlock}>
                  <div className={styles.reviewHead}>
                    <strong>Travellers ({travellers.length})</strong>
                    <button type="button" className={styles.editLink} onClick={() => setStep(2)}>
                      Edit
                    </button>
                  </div>
                  <ul className={styles.reviewList}>
                    {travellers.map((t, i) => (
                      <li key={i}>
                        {t.name} ({t.age} yrs, {t.gender})
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={styles.planSelector}>
                  <label
                    className={`${styles.planCard} ${
                      paymentPlan === "ADVANCE" ? styles.planCardActive : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentPlan"
                      value="ADVANCE"
                      checked={paymentPlan === "ADVANCE"}
                      onChange={() => setPaymentPlan("ADVANCE")}
                    />
                    <div>
                      <strong>Pay 30% Advance Now</strong>
                      <span>{formatINR(advanceAmountPaise)} due now · Balance prior to departure</span>
                    </div>
                  </label>

                  <label
                    className={`${styles.planCard} ${
                      paymentPlan === "FULL" ? styles.planCardActive : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentPlan"
                      value="FULL"
                      checked={paymentPlan === "FULL"}
                      onChange={() => setPaymentPlan("FULL")}
                    />
                    <div>
                      <strong>Pay Full Amount Now</strong>
                      <span>{formatINR(totalAmountPaise)} · Complete settlement</span>
                    </div>
                  </label>
                </div>

                <div className={styles.stepFooter}>
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={() => setStep(2)}
                    disabled={paying}
                  >
                    &larr; Back
                  </button>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={handlePaySecurely}
                    disabled={paying}
                  >
                    <span>
                      {paying
                        ? "Processing Payment..."
                        : `Pay Securely (${formatINR(payableNowPaise)}) →`}
                    </span>
                  </button>
                </div>
              </section>
            )}

            {/* STEP 4: BOOKING CONFIRMATION */}
            {step === 4 && createdBooking && (
              <section className={styles.card}>
                <div className={styles.confirmBox}>
                  <div className={styles.confirmIcon} aria-hidden="true">✓</div>
                  <h1 className={styles.stepTitle}>Booking Confirmed!</h1>
                  <p className={styles.stepSub}>
                    Your booking has been recorded and verified. A confirmation is available in your
                    portal.
                  </p>

                  <div className={styles.refBadge}>
                    Booking Reference: <strong>{createdBooking.reference}</strong>
                  </div>

                  <div className={styles.confirmDetails}>
                    <div>
                      <span>Package</span>
                      <strong>{pkg.title}</strong>
                    </div>
                    <div>
                      <span>Travel Date</span>
                      <strong>{formatDate(createdBooking.travel_date || effectiveStartDate)}</strong>
                    </div>
                    <div>
                      <span>Status</span>
                      <strong>{createdBooking.status}</strong>
                    </div>
                    <div>
                      <span>Paid / Total</span>
                      <strong>
                        {formatINR(createdBooking.paid_amount)} / {formatINR(createdBooking.total_amount)}
                      </strong>
                    </div>
                  </div>

                  <div className={styles.confirmActions}>
                    <button type="button" className={styles.btnGhost} onClick={handleOpenInvoice}>
                      Download / View Invoice
                    </button>
                    <Link to="/portal" className={styles.btnPrimary}>
                      View in My Bookings &rarr;
                    </Link>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* ── RIGHT COLUMN (35%): Sticky Order Summary ──────────────── */}
          <aside className={styles.summaryCol} aria-label="Order Summary">
            <div className={styles.summaryCard}>
              <div className={styles.summaryPkgRow}>
                <img src={coverUrl} alt={pkg.title} className={styles.summaryThumb} />
                <div>
                  <h2 className={styles.summaryTitle}>{pkg.title}</h2>
                  <p className={styles.summaryMeta}>
                    {days} Days / {nights} Nights
                  </p>
                </div>
              </div>

              <div className={styles.summaryDivider} />

              <div className={styles.summaryRows}>
                <div className={styles.summaryRow}>
                  <span>Trip Type</span>
                  <strong>{tripMode === "departure" ? "Group Departure" : "Custom Private"}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Start Date</span>
                  <strong>{effectiveStartDate ? formatDate(effectiveStartDate) : "Select date"}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Travellers</span>
                  <strong>
                    {adults} Adult{adults > 1 ? "s" : ""}
                    {children > 0 ? `, ${children} Child${children > 1 ? "ren" : ""}` : ""}
                  </strong>
                </div>
              </div>

              <div className={styles.summaryDivider} />

              <div className={styles.summaryRows}>
                <div className={styles.summaryRow}>
                  <span>Base Fare</span>
                  <strong>
                    {quoteLoading ? "..." : formatINR(quote?.subtotal ?? (pkg.base_price || 0) * adults)}
                  </strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>GST (5%)</span>
                  <strong>
                    {quoteLoading
                      ? "..."
                      : formatINR(quote?.gst ?? Math.round((pkg.base_price || 0) * adults * 0.05))}
                  </strong>
                </div>
                <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
                  <span>Total Amount</span>
                  <strong>{quoteLoading ? "..." : formatINR(totalAmountPaise)}</strong>
                </div>
                <div className={`${styles.summaryRow} ${styles.summaryPayable}`}>
                  <span>{paymentPlan === "FULL" ? "Full Payable Now" : "30% Advance Payable"}</span>
                  <strong>{quoteLoading ? "..." : formatINR(payableNowPaise)}</strong>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
