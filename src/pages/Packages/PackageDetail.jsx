import { useEffect, useState, useMemo, useRef } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import gsap from "gsap";
import useApi from "../../hooks/useApi";
import useAuth from "../../hooks/useAuth";
import { getDepartures, getPackage, getQuote, recordPackageEvent, searchPackages } from "../../services/package.service";
import { getPublicDepartures } from "../../services/departure.service";
import { createBooking } from "../../services/booking.service";
import { errorMessage } from "../../services/api";
import { formatDate, formatINR } from "../../utils/formatter";
import { PACKAGE_FALLBACK_IMAGE, resolveImageUrl } from "../../utils/helper";
import { useWishlistStore } from "../../store/wishlistStore";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import EnquiryForm from "../../components/forms/EnquiryForm";
import WaitlistModal from "../GroupTours/WaitlistModal";
import ReservationModal from "../../components/reservation/ReservationModal";
import PackageCard from "../../components/common/PackageCard";
import PackageHero from "../../components/packageDetail/PackageHero";
import PackageQuickFacts from "../../components/packageDetail/PackageQuickFacts";
import PackageOverview from "../../components/packageDetail/PackageOverview";
import PackagePlacesSection from "../../components/packageDetail/PackagePlacesSection";
import PackageItineraryTimeline from "../../components/packageDetail/PackageItineraryTimeline";
import PackageInclusionsSection from "../../components/packageDetail/PackageInclusionsSection";
import CategoryInsightsSection from "../../components/packageDetail/CategoryInsightsSection";
import { resolvePackageGallery, resolvePackagePlaces } from "../../data/packagePlacesData";
import { resolvePackageItinerary } from "../../data/packageItineraryData";
import { resolvePackageInclusions } from "../../data/packageInclusionsData";
import { resolveCategorySections, resolvePlacesSectionIcon } from "../../services/packageContentResolver";
import { groupToursTranslations } from "../../locales/groupTours";
import styles from "./PackageDetail.module.css";

export default function PackageDetail() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const nav = useNavigate();
  const { isAuthenticated } = useAuth();
  const pkg = useApi(() => getPackage(slug), [slug]);

  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  // Read departure param from URL (e.g. /packages/kashi?departure=2)
  const initialDepId = searchParams.get("departure") || "";
  const [departureId, setDepartureId] = useState(initialDepId);
  const [deps, setDeps] = useState([]);
  const [depsLoadedForId, setDepsLoadedForId] = useState(null);
  const [quote, setQuote] = useState(null);
  const [enquiry, setEnquiry] = useState(false);
  const [waitlistDep, setWaitlistDep] = useState(null);
  const [reservationDep, setReservationDep] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const lastViewedIdRef = useRef(null);
  const pageRef = useRef(null);

  const wished = useWishlistStore((s) => s.slugs.includes(slug));
  const toggle = useWishlistStore((s) => s.toggle);
  const id = pkg.data?.id;

  // Subtle hero entrance (GSAP) & scroll-reveal (IntersectionObserver) respecting reduced motion
  useEffect(() => {
    if (pkg.loading || !id || !pageRef.current) return undefined;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    const revealEls = Array.from(pageRef.current.querySelectorAll("[data-reveal]"));
    if (prefersReduced) {
      revealEls.forEach((el) => el.classList.add(styles.revealVisible));
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.from("[data-hero-animate]", {
        y: 16,
        opacity: 0,
        duration: 0.5,
        ease: "power2.out",
        stagger: 0.06,
        clearProps: "transform,opacity",
      });
    }, pageRef);

    let observer;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add(styles.revealVisible);
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
      );
      revealEls.forEach((el) => observer.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add(styles.revealVisible));
    }

    return () => {
      ctx.revert();
      observer?.disconnect();
    };
  }, [pkg.loading, id]);

  // Reset transient package state on slug navigation
  useEffect(() => {
    setDeps([]);
    setDepsLoadedForId(null);
    setQuote(null);
    setErr("");
    setReservationDep(null);
    setWaitlistDep(null);
    setEnquiry(false);
    lastViewedIdRef.current = null;
  }, [slug]);

  // Sync departureId cleanly with URL params
  useEffect(() => {
    const fromUrl = searchParams.get("departure") || "";
    setDepartureId((prev) => (prev === fromUrl ? prev : fromUrl));
  }, [searchParams, slug]);

  // Scroll to booking box if book=true once package and departures have settled
  useEffect(() => {
    if (pkg.loading || !id) return;
    if (searchParams.get("book") !== "true") return;
    if (depsLoadedForId !== id) return;
    const timer = setTimeout(() => {
      const el = document.getElementById("booking-box");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
    return () => clearTimeout(timer);
  }, [searchParams, pkg.loading, id, depsLoadedForId]);

  // Fetch package departures and enrich with public departure metadata (end_date, early bird, tour leader)
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    Promise.allSettled([
      getDepartures(id),
      getPublicDepartures({ package_id: id, page_size: 50 }),
    ]).then(([pkgDepsRes, pubDepsRes]) => {
      if (cancelled) return;
      const rawDeps = pkgDepsRes.status === "fulfilled" ? pkgDepsRes.value || [] : [];
      const pubItems = pubDepsRes.status === "fulfilled" ? pubDepsRes.value?.items || [] : [];
      const pubMap = new Map(pubItems.map((item) => [item.id, item]));
      const merged = rawDeps.map((d) => {
        const pub = pubMap.get(d.id);
        return pub ? { ...d, ...pub, price_override: d.price_override ?? pub.original_price } : d;
      });
      setDeps(merged);
      setDepsLoadedForId(id);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Find currently selected departure object (scoped to current package departures)
  const selectedDep = useMemo(() => {
    return deps.find((d) => String(d.id) === String(departureId)) || null;
  }, [deps, departureId]);

  const isSelectedSoldOut = Boolean(
    selectedDep && (selectedDep.status === "SOLD_OUT" || (selectedDep.seats_left ?? 0) === 0)
  );

  // Record VIEW analytics event once per package load
  useEffect(() => {
    if (!id || lastViewedIdRef.current === id) return;
    lastViewedIdRef.current = id;
    const urlDep = searchParams.get("departure");
    recordPackageEvent(id, {
      event_type: "VIEW",
      departure_id: selectedDep ? Number(selectedDep.id) : urlDep ? Number(urlDep) : null,
    });
  }, [id, selectedDep, searchParams]);

  // Fetch dynamic quote based on selected departure and passenger count
  useEffect(() => {
    if (!id) return;
    const urlDep = searchParams.get("departure");
    const validDepId = selectedDep ? Number(selectedDep.id) : urlDep ? Number(urlDep) : null;
    getQuote(id, { adults, children, departure_id: validDepId })
      .then(setQuote)
      .catch((e) => setErr(errorMessage(e)));
  }, [id, adults, children, selectedDep, searchParams]);

  // Fetch related packages from the same category or destination
  const relatedApi = useApi(
    () =>
      pkg.data?.category
        ? searchPackages({ category: pkg.data.category, page_size: 4 })
        : Promise.resolve({ items: [] }),
    [pkg.data?.category]
  );

  const relatedPackages = useMemo(() => {
    if (!relatedApi.data?.items) return [];
    return relatedApi.data.items.filter((item) => item.id !== id).slice(0, 3);
  }, [relatedApi.data, id]);

  // Select departure action
  const handleSelectDeparture = (dep) => {
    setDepartureId(String(dep.id));
    const next = new URLSearchParams(searchParams);
    next.set("departure", String(dep.id));
    setSearchParams(next, { replace: true });

    setTimeout(() => {
      const el = document.getElementById("booking-box");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }, 150);
  };

  const handleCustomDate = () => {
    setDepartureId("");
    const next = new URLSearchParams(searchParams);
    next.delete("departure");
    setSearchParams(next, { replace: true });
  };

  const book = async () => {
    if (selectedDep) {
      const depWithPkg = selectedDep.package ? selectedDep : { ...selectedDep, package: p };
      if (isSelectedSoldOut) {
        setWaitlistDep(depWithPkg);
        return;
      }
      setReservationDep(depWithPkg);
      return;
    }
    if (!isAuthenticated) {
      const qs = searchParams.toString();
      const returnTo = qs ? `/packages/${slug}?${qs}` : `/packages/${slug}`;
      return nav("/login", { state: { from: returnTo } });
    }
    setBusy(true);
    setErr("");
    try {
      await createBooking({
        package_id: id,
        adults,
        children,
        departure_id: null,
      });
      nav("/portal");
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const openEnquiry = () => {
    if (id) {
      recordPackageEvent(id, {
        event_type: "ENQUIRY",
        departure_id: departureId ? Number(departureId) : null,
      });
    }
    setEnquiry(true);
  };

  if (pkg.loading) return <Loader text="Loading extraordinary journey..." />;
  if (pkg.error) {
    return (
      <div className={styles.container} style={{ paddingTop: 40 }}>
        <ErrorState message={pkg.error} onRetry={pkg.run} />
      </div>
    );
  }

  const p = pkg.data;
  if (!p) return null;

  // Compute active price to show on price card (aligned with live quote when loaded)
  const activeBasePrice = selectedDep
    ? (quote?.per_adult || selectedDep.price || selectedDep.early_bird_price || selectedDep.price_override || p.base_price)
    : (quote?.per_adult || p.base_price);

  // Resolve package-level gallery (kept separate from individual place galleries)
  const galleryImages = resolvePackageGallery(p);
  const { places } = resolvePackagePlaces(p);
  const itinerary = resolvePackageItinerary(p);
  const { inclusions, exclusions } = resolvePackageInclusions(p);
  const categorySections = resolveCategorySections(p, deps);
  const placesIcon = resolvePlacesSectionIcon(p, deps);
  const mainCoverUrl = galleryImages[0]?.url || PACKAGE_FALLBACK_IMAGE;
  const activeDisplayImage = mainCoverUrl;

  const scrollToBookingBox = () => {
    const el = document.getElementById("booking-box");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const categoryTitle =
    p.package_category?.name ||
    (p.category ? p.category.charAt(0).toUpperCase() + p.category.slice(1) : "Curated Tour");

  return (
    <div ref={pageRef} className={styles.pageWrapper}>
      <div className={styles.container}>
        {/* ── Sections A & B: Breadcrumb & Premium Hero ─────────────── */}
        <PackageHero
          pkg={p}
          displayImage={activeDisplayImage}
          categoryTitle={categoryTitle}
          wished={wished}
          onToggleWishlist={() => toggle(slug)}
          onBookClick={scrollToBookingBox}
          onEnquireClick={openEnquiry}
        />

        {/* ── Section C: Package Quick Facts ────────────────────────── */}
        <PackageQuickFacts
          pkg={p}
          categoryTitle={categoryTitle}
          departuresCount={deps.length}
        />

        {/* ── 4. Main 2-Column Grid (Overview & Category Insights + Sticky Booking) ─ */}
        <div className={styles.mainLayoutGrid}>
          {/* LEFT COLUMN: Overview, Compact Category Insights, Group Departures */}
          <div className={styles.leftPrimaryColumn}>
            {/* Section D: Package Overview */}
            <PackageOverview pkg={p} />

            {/* Phase 9: Compact Category-Specific Insights */}
            <CategoryInsightsSection sections={categorySections} />

            {/* Group Departures Section */}
            {deps.length > 0 && (
              <section id="group-departures-section" className={styles.sectionCard} aria-labelledby="departures-heading">
                <div className={styles.sectionHeader}>
                  <div>
                    <h2 id="departures-heading" className={styles.sectionTitle}>
                      <span className={styles.sectionTitleIcon} aria-hidden="true">🗓️</span>
                      <span>Upcoming Group Departures</span>
                    </h2>
                    <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--text-muted, #64748b)" }}>
                      Guaranteed departures with verified tour leaders, reserved group seats, and transparent early-bird pricing.
                    </p>
                  </div>
                  <Link
                    to={`/group-tours?package_id=${p.id}`}
                    style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--teal, #0e9ead)", textDecoration: "none" }}
                  >
                    View All Calendar &rarr;
                  </Link>
                </div>

                <div className={styles.departuresContainer}>
                  {deps.map((dep) => {
                    const isSelected = String(dep.id) === String(departureId);
                    const seatsLeft = dep.seats_left ?? 0;
                    const isSoldOut = dep.status === "SOLD_OUT" || seatsLeft === 0;
                    const isFewSeats = dep.status === "FEW_SEATS" || (seatsLeft > 0 && seatsLeft <= 5);
                    const isGuaranteed = dep.status === "GUARANTEED";
                    const price = dep.price || dep.early_bird_price || dep.price_override || p.base_price;
                    const hasEarlyBird =
                      (dep.original_price && price < dep.original_price) ||
                      (dep.early_bird_price && dep.price_override && dep.early_bird_price < dep.price_override) ||
                      dep.badges?.some((b) => b.key === "early_bird");

                    return (
                      <div
                        key={dep.id}
                        className={`${styles.departureRowCard} ${isSelected ? styles.departureSelected : ""}`}
                      >
                        <div className={styles.depDatesWrap}>
                          <div className={styles.depDatesText}>
                            {dep.end_date
                              ? `${formatDate(dep.start_date)} - ${formatDate(dep.end_date)}`
                              : formatDate(dep.start_date)}
                          </div>
                          <div className={styles.depCitySub}>
                            Departs: <strong>{dep.departure_city}</strong>
                          </div>
                        </div>

                        {dep.tour_leader && (
                          <div className={styles.depLeaderWrap}>
                            {dep.tour_leader.photo ? (
                              <img
                                src={dep.tour_leader.photo}
                                alt={dep.tour_leader.name}
                                className={styles.depLeaderPhoto}
                              />
                            ) : (
                              <div className={styles.depLeaderAvatar}>
                                {dep.tour_leader.name?.[0] || "T"}
                              </div>
                            )}
                            <div>
                              <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>{dep.tour_leader.name}</div>
                              {dep.tour_leader.languages && (
                                <div style={{ fontSize: "0.75rem", color: "var(--text-muted, #64748b)" }}>
                                  {Array.isArray(dep.tour_leader.languages) ? dep.tour_leader.languages.join(", ") : dep.tour_leader.languages}
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                          {isGuaranteed && (
                            <span style={{ background: "#10b981", color: "#fff", padding: "3px 8px", borderRadius: 4, fontSize: "0.7rem", fontWeight: 700 }}>
                              GUARANTEED
                            </span>
                          )}
                          {isFewSeats && (
                            <span style={{ background: "#ef4444", color: "#fff", padding: "3px 8px", borderRadius: 4, fontSize: "0.7rem", fontWeight: 700 }}>
                              FEW SEATS
                            </span>
                          )}
                          {hasEarlyBird && (
                            <span style={{ background: "#6366f1", color: "#fff", padding: "3px 8px", borderRadius: 4, fontSize: "0.7rem", fontWeight: 700 }}>
                              EARLY BIRD
                            </span>
                          )}
                          {isSoldOut && (
                            <span style={{ background: "#64748b", color: "#fff", padding: "3px 8px", borderRadius: 4, fontSize: "0.7rem", fontWeight: 700 }}>
                              SOLD OUT
                            </span>
                          )}
                        </div>

                        <div className={styles.depPriceWrap}>
                          <div className={`${styles.depSeatsLeft} ${isFewSeats ? styles.depSeatsFew : ""}`}>
                            {isSoldOut ? "0 seats left" : `${seatsLeft} seats left`}
                          </div>
                          <div className={styles.depPriceAmount}>
                            {formatINR(price)}
                            <span style={{ fontSize: "0.72rem", color: "var(--text-muted, #64748b)", fontWeight: 400 }}> / person</span>
                          </div>
                        </div>

                        <div>
                          {isSoldOut ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setWaitlistDep(dep.package ? dep : { ...dep, package: p })}
                              style={{ background: "#f59e0b", color: "#fff", borderColor: "#f59e0b" }}
                            >
                              Join Waitlist
                            </Button>
                          ) : isSelected ? (
                            <Button
                              size="sm"
                              onClick={handleCustomDate}
                              style={{ background: "#10b981", borderColor: "#10b981" }}
                            >
                              ✓ Selected
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => {
                                handleSelectDeparture(dep);
                                setReservationDep(dep.package ? dep : { ...dep, package: p });
                              }}
                            >
                              Reserve Seat
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Custom Date Option Link */}
                <div style={{ marginTop: 16, textAlign: "right" }}>
                  <button
                    type="button"
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--teal, #0e9ead)",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      textDecoration: "underline",
                    }}
                    onClick={handleCustomDate}
                  >
                    Prefer custom travel dates? Choose your own dates &rarr;
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* RIGHT COLUMN: STICKY BOOKING ASIDE */}
          <aside id="booking-box" className={styles.bookingAside} aria-label="Booking and Price Panel">
            <div className={styles.bookingPriceHeader}>
              <div className={styles.priceSubLabel}>
                {selectedDep ? "Selected Group Departure Price" : "Starting Price"}
              </div>
              <div className={styles.priceMainRow}>
                <span className={styles.priceNumber}>{formatINR(activeBasePrice)}</span>
                <span className={styles.pricePerUnit}>/ person</span>
              </div>
              {selectedDep && (
                <div className={styles.selectedDepPill}>
                  <span aria-hidden="true">🗓️</span>
                  <span>{formatDate(selectedDep.start_date)} ({selectedDep.departure_city})</span>
                </div>
              )}
            </div>

            {err && (
              <div className="alert" style={{ marginBottom: 14 }}>
                {err}
              </div>
            )}

            {/* Passenger Stepper: Adults */}
            <div className={styles.passengerControlRow}>
              <div>
                <div className={styles.passengerLabel}>Adults</div>
                <div className={styles.passengerSub}>Age 12+ years</div>
              </div>
              <div className={styles.stepperWrap}>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  onClick={() => setAdults(Math.max(1, adults - 1))}
                  disabled={adults <= 1}
                  aria-label="Decrease adults"
                >
                  -
                </button>
                <span className={styles.stepperValue}>{adults}</span>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  onClick={() => setAdults(adults + 1)}
                  aria-label="Increase adults"
                >
                  +
                </button>
              </div>
            </div>

            {/* Passenger Stepper: Children */}
            <div className={styles.passengerControlRow}>
              <div>
                <div className={styles.passengerLabel}>Children</div>
                <div className={styles.passengerSub}>Under 12 years</div>
              </div>
              <div className={styles.stepperWrap}>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  onClick={() => setChildren(Math.max(0, children - 1))}
                  disabled={children <= 0}
                  aria-label="Decrease children"
                >
                  -
                </button>
                <span className={styles.stepperValue}>{children}</span>
                <button
                  type="button"
                  className={styles.stepperBtn}
                  onClick={() => setChildren(children + 1)}
                  aria-label="Increase children"
                >
                  +
                </button>
              </div>
            </div>

            {/* Departure Dropdown Selector */}
            {deps.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <label style={{ fontSize: "0.82rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-muted, #64748b)", display: "block", marginBottom: 6 }}>
                  Departure Option
                </label>
                <select
                  style={{
                    width: "100%",
                    height: 42,
                    padding: "0 12px",
                    borderRadius: 10,
                    border: "1px solid var(--border, #cbd5e1)",
                    background: "var(--surface-alt, #f8fafc)",
                    color: "var(--text, #0b2233)",
                    fontSize: "0.88rem",
                    fontWeight: 600,
                    outline: "none",
                  }}
                  value={departureId}
                  onChange={(e) => {
                    setDepartureId(e.target.value);
                    const next = new URLSearchParams(searchParams);
                    if (e.target.value) next.set("departure", e.target.value);
                    else next.delete("departure");
                    setSearchParams(next, { replace: true });
                  }}
                >
                  <option value="">Custom Private Trip (Choose My Own Dates)</option>
                  {deps.map((d) => {
                    const soldOut = d.status === "SOLD_OUT" || (d.seats_left ?? 0) === 0;
                    return (
                      <option key={d.id} value={d.id}>
                        {formatDate(d.start_date)} · {d.departure_city} ({soldOut ? "Sold Out - Waitlist" : `${d.seats_left} seats left`})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* Dynamic Quote Breakdown */}
            {quote && (
              <div className={styles.quoteTableCard}>
                <div className={styles.quoteRow}>
                  <span>Base Total ({adults + children} travellers)</span>
                  <span style={{ fontWeight: 600 }}>{formatINR(quote.subtotal)}</span>
                </div>
                <div className={styles.quoteRow}>
                  <span>GST ({quote.gst_percent}%)</span>
                  <span>{formatINR(quote.gst)}</span>
                </div>
                {quote.tcs > 0 && (
                  <div className={styles.quoteRow}>
                    <span>TCS ({quote.tcs_percent}%)</span>
                    <span>{formatINR(quote.tcs)}</span>
                  </div>
                )}
                <div className={styles.quoteTotalRow}>
                  <span>Total Amount</span>
                  <span className={styles.totalPriceHighlight}>{formatINR(quote.total)}</span>
                </div>
                <div className={styles.advanceHighlightRow}>
                  <span>Payable Advance ({quote.advance_percent}%)</span>
                  <span>{formatINR(quote.advance)}</span>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <button
              type="button"
              className={styles.bookMainBtn}
              onClick={book}
              disabled={busy}
            >
              {busy
                ? "Processing..."
                : isSelectedSoldOut
                  ? "Join Waitlist"
                  : selectedDep
                    ? "Reserve Seat Now"
                    : "Book Custom Dates"}
            </button>

            <div className={styles.asideSecondaryActions}>
              <button
                type="button"
                className={styles.enquireBtn}
                onClick={openEnquiry}
              >
                Enquire Now
              </button>
              <button
                type="button"
                className={styles.saveAsideBtn}
                onClick={() => toggle(slug)}
              >
                {wished ? "♥ Saved" : "♡ Save"}
              </button>
            </div>
          </aside>
        </div>

        {/* ── 5. Full-Width Lower Sections (Zero Right-Side Whitespace) ─ */}
        <div className={styles.fullWidthSections}>
          {/* Places You'll Explore (with PlaceDetailModal & ImageLightbox) */}
          <PackagePlacesSection places={places} sectionIcon={placesIcon} />

          {/* Interactive Day-wise Itinerary Timeline */}
          <PackageItineraryTimeline itinerary={itinerary} packageTitle={p.title} />

          {/* Inclusions & Exclusions */}
          <PackageInclusionsSection inclusions={inclusions} exclusions={exclusions} />
        </div>

        {/* ── 6. Related Packages Section ────────────────────────────── */}
        {relatedPackages.length > 0 && (
          <section className={styles.relatedSection} aria-labelledby="related-heading">
            <div className={styles.relatedHeader}>
              <div className={styles.relatedBadge}>Curated Recommendations</div>
              <h2 id="related-heading" className={styles.relatedTitle}>
                Journeys You May Also Love
              </h2>
            </div>
            <div className={styles.relatedGrid}>
              {relatedPackages.map((pkgItem) => (
                <PackageCard key={pkgItem.id} pkg={pkgItem} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ── 6. Sticky Mobile Bottom Action Bar ──────────────────────── */}
      <div className={styles.mobileStickyBar}>
        <div className={styles.mobilePriceWrap}>
          <span className={styles.mobilePriceLabel}>
            {selectedDep ? `🗓️ ${formatDate(selectedDep.start_date)}` : "Price from"}
          </span>
          <span className={styles.mobilePriceValue}>
            {formatINR(activeBasePrice)}
          </span>
        </div>
        <div className={styles.mobileBtnRow}>
          <button
            type="button"
            className={styles.mobileEnquireBtn}
            onClick={openEnquiry}
          >
            Enquire
          </button>
          <button
            type="button"
            className={styles.mobileBookBtn}
            onClick={() => {
              const el = document.getElementById("booking-box");
              if (el) el.scrollIntoView({ behavior: "smooth" });
              else book();
            }}
          >
            {isSelectedSoldOut ? "Waitlist" : selectedDep ? "Reserve" : "Book"}
          </button>
        </div>
      </div>

      {/* ── 7. Modals ──────────────────────────────────────────────── */}
      <Modal open={enquiry} title={`Enquire about ${p.title}`} onClose={() => setEnquiry(false)}>
        <EnquiryForm
          source="PACKAGE_PAGE"
          defaultDestination={p.destination?.name || ""}
          initialNotes={
            selectedDep
              ? `Regarding departure on ${selectedDep.start_date} from ${selectedDep.departure_city}`
              : ""
          }
        />
      </Modal>

      {reservationDep && (
        <ReservationModal
          departure={reservationDep}
          initialAdults={adults}
          initialChildren={children}
          onClose={() => setReservationDep(null)}
        />
      )}

      {waitlistDep && (
        <WaitlistModal
          departure={waitlistDep}
          t={groupToursTranslations.en}
          onClose={() => setWaitlistDep(null)}
        />
      )}
    </div>
  );
}
