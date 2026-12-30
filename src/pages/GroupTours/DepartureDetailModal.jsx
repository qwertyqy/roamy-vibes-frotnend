import { useState, useEffect } from "react";
import { getDepartureDetail } from "../../services/departure.service";
import { formatINR, formatDate } from "../../utils/formatter";
import { resolveImageUrl, PACKAGE_FALLBACK_IMAGE } from "../../utils/helper";
import styles from "./DepartureDetailModal.module.css";

const CATEGORY_LABELS = {
  spiritual: "Spiritual",
  domestic: "Domestic Adventure",
  friends: "Friends Holiday",
  couple: "Couple & Honeymoon",
  family: "Family Holiday",
  international: "International",
  "luxury-wellness": "Luxury Wellness & Spa",
};

export default function DepartureDetailModal({
  departureId,
  t,
  onClose,
  onReserve,
  onWaitlist,
  onEnquire,
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!departureId) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    getDepartureDetail(departureId)
      .then((data) => {
        if (mounted) setDetail(data);
      })
      .catch((err) => {
        if (mounted) {
          setError(err?.response?.data?.error?.message || err?.message || "Failed to load details");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [departureId]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  if (!departureId) return null;

  const pkg = detail?.package || {};
  const seatsLeft = detail?.seats_left ?? 0;
  const capacity = detail?.capacity || 30;
  const isSoldOut = detail ? (detail.status === "SOLD_OUT" || seatsLeft <= 0) : false;
  const isSalesClosed = Boolean(detail?.sales_closed);
  const isGuaranteed = detail?.status === "GUARANTEED";
  const isFewSeats = !isSoldOut && (detail?.status === "FEW_SEATS" || seatsLeft <= 5);
  const seatsPct = Math.min(100, Math.max(0, Math.round((seatsLeft / capacity) * 100)));
  const barColor = isSoldOut ? "#64748b" : isFewSeats ? "#ef4444" : "#10b981";

  const rawCat = pkg.category || "";
  const categoryLabel = CATEGORY_LABELS[rawCat.toLowerCase()] || rawCat;
  const hasEarlyBird = Boolean(detail?.original_price && detail.price_from < detail.original_price);

  const days = pkg.days || 0;
  const nights = pkg.nights ?? (days > 1 ? days - 1 : 0);

  // Merge spoken_languages and legacy languages list without duplicates
  const leaderLanguages = (() => {
    if (!detail?.tour_leader) return [];
    const seen = new Set();
    const list = [];
    if (Array.isArray(detail.tour_leader.spoken_languages)) {
      for (const l of detail.tour_leader.spoken_languages) {
        const key = (l.name || "").toLowerCase();
        if (key && !seen.has(key)) {
          seen.add(key);
          list.push(l.native_name ? `${l.name} (${l.native_name})` : l.name);
        }
      }
    }
    if (Array.isArray(detail.tour_leader.languages)) {
      for (const l of detail.tour_leader.languages) {
        const key = String(l).toLowerCase();
        if (key && !seen.has(key)) {
          seen.add(key);
          list.push(String(l));
        }
      }
    }
    return list;
  })();

  const hasRoomRates = Boolean(
    detail?.price_by_room &&
      Object.values(detail.price_by_room).some((v) => v && Number(v) > 0)
  );

  return (
    <div className={styles.overlay} onClick={onClose} role="dialog" aria-modal="true" aria-label={pkg.title || t?.modals?.detailsTitle || "Departure Details"}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {loading ? (
          <>
            <div className={styles.loadingHeader}>
              <h3 className={styles.loadingTitle}>{t?.modals?.detailsTitle || "Tour Departure Details"}</h3>
              <button type="button" className={styles.loadingCloseBtn} onClick={onClose} aria-label={t?.modals?.close || "Close"}>
                ×
              </button>
            </div>
            <div style={{ textAlign: "center", padding: "56px 24px", color: "var(--muted)" }}>
              Loading departure details...
            </div>
          </>
        ) : error ? (
          <>
            <div className={styles.loadingHeader}>
              <h3 className={styles.loadingTitle}>{t?.modals?.detailsTitle || "Tour Departure Details"}</h3>
              <button type="button" className={styles.loadingCloseBtn} onClick={onClose} aria-label={t?.modals?.close || "Close"}>
                ×
              </button>
            </div>
            <div style={{ padding: 24 }}>
              <div className={styles.errorAlert}>{error}</div>
            </div>
          </>
        ) : detail ? (
          <>
            {/* 1. LUXURY HERO BANNER */}
            <div className={styles.heroBanner}>
              <img
                src={resolveImageUrl(pkg.cover_image) || PACKAGE_FALLBACK_IMAGE}
                alt={pkg.title || "Group Tour"}
                className={styles.heroImg}
                onError={(e) => {
                  if (e.target.src !== PACKAGE_FALLBACK_IMAGE) e.target.src = PACKAGE_FALLBACK_IMAGE;
                }}
              />
              <div className={styles.heroGradient} aria-hidden="true" />

              <div className={styles.heroTopRow}>
                <div className={styles.badgesRow}>
                  {categoryLabel && <span className={styles.badgeCategory}>{categoryLabel}</span>}
                  {isSoldOut ? (
                    <span className={styles.badgeStatus} style={{ background: "#475569" }}>
                      {t?.badges?.soldOut || "Sold out"}
                    </span>
                  ) : isFewSeats ? (
                    <span className={styles.badgeStatus} style={{ background: "#dc2626" }}>
                      {t?.badges?.fewSeats || "Few seats left"}
                    </span>
                  ) : isGuaranteed ? (
                    <span className={styles.badgeStatus} style={{ background: "#059669" }}>
                      {t?.badges?.guaranteed || "Guaranteed"}
                    </span>
                  ) : null}
                  {hasEarlyBird && (
                    <span className={styles.badgeStatus} style={{ background: "#4f46e5" }}>
                      {t?.badges?.earlyBird || "Early bird"}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={onClose}
                  aria-label={t?.modals?.close || "Close"}
                >
                  ×
                </button>
              </div>

              <div className={styles.heroBottom}>
                <div className={styles.heroMetaPills}>
                  {pkg.destination && (
                    <span className={styles.heroMetaChip}>
                      <span aria-hidden="true">📍</span>
                      <span>{pkg.destination}</span>
                    </span>
                  )}
                  {days > 0 && (
                    <span className={styles.heroMetaChip}>
                      <span aria-hidden="true">⏱️</span>
                      <span>
                        {t?.card?.daysNights
                          ? t.card.daysNights.replace("{days}", days).replace("{nights}", nights)
                          : `${days} Days / ${nights} Nights`}
                      </span>
                    </span>
                  )}
                </div>

                <h3 className={styles.heroTitle}>{pkg.title}</h3>

                <div className={styles.heroDatesLine}>
                  <span>
                    🗓️ {formatDate(detail.start_date)}
                    {detail.end_date ? ` → ${formatDate(detail.end_date)}` : ""}
                  </span>
                  <span>•</span>
                  <span>Departs from {detail.departure_city}</span>
                </div>
              </div>
            </div>

            {/* 2. MODAL CONTENT BODY */}
            <div className={styles.bodyScroll}>
              {/* Availability & Pricing Summary */}
              <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                  <div className={styles.seatsTop}>
                    <span>💺 {seatsLeft} of {capacity} seats left</span>
                    <span
                      className={styles.seatsPill}
                      style={{
                        background: isSoldOut ? "rgba(100,116,139,0.18)" : `${barColor}22`,
                        color: isSoldOut ? "#64748b" : barColor,
                      }}
                    >
                      {isSoldOut ? "Sold Out" : isFewSeats ? "Fast Filling" : "Open for Booking"}
                    </span>
                  </div>
                  <div className={styles.progressBg}>
                    <div
                      className={styles.progressFill}
                      style={{ width: `${seatsPct}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <div className={styles.holdPolicyNote}>
                    {isSalesClosed
                      ? "Online reservations have closed for this departure. Contact concierge for assistance."
                      : detail.hold_hours
                        ? `Complimentary ${detail.hold_hours}-hour seat hold available during reservation.`
                        : "Real-time group seat inventory."}
                  </div>
                </div>

                <div className={styles.priceCard}>
                  <div className={styles.priceCaption}>Departure Price</div>
                  <div className={styles.priceValueRow}>
                    {hasEarlyBird && (
                      <span className={styles.originalPrice}>{formatINR(detail.original_price)}</span>
                    )}
                    <span className={styles.activePrice}>{formatINR(detail.price_from)}</span>
                    <span className={styles.perPerson}>/ {t?.card?.perPerson || "per person"}</span>
                  </div>
                  {hasEarlyBird && (
                    <span className={styles.earlyBirdTag}>
                      ✦ Early-bird savings applied ({formatINR(detail.original_price - detail.price_from)} off)
                    </span>
                  )}
                </div>
              </div>

              {/* Logistics & Travel Information */}
              <div>
                <h4 className={styles.sectionHeading}>
                  <span aria-hidden="true">🧳</span>
                  <span>Departure Logistics & Travel Details</span>
                </h4>
                <div className={styles.logisticsGrid}>
                  <div className={styles.infoTile}>
                    <span className={styles.infoTileLabel}>Pickup Point & Time</span>
                    <div className={styles.infoTileValue}>{detail.pickup_point || "Shared 24h before departure"}</div>
                    {detail.pickup_time && (
                      <div className={styles.infoTileSub} style={{ color: "var(--teal, #0e9ead)" }}>
                        Reporting time: {detail.pickup_time}
                      </div>
                    )}
                  </div>
                  <div className={styles.infoTile}>
                    <span className={styles.infoTileLabel}>Transport & Flights</span>
                    <div className={styles.infoTileValue} style={{ textTransform: "capitalize" }}>
                      {detail.transport_mode || "Curated Group Transfer"}
                    </div>
                    <div
                      className={styles.infoTileSub}
                      style={{ color: detail.flight_included ? "#10b981" : "var(--muted)" }}
                    >
                      {detail.flight_included ? "✈️ Flights Included" : "Land package (Flights excluded)"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes (Only if real data exists) */}
              {detail.notes && (
                <div className={styles.infoTile}>
                  <span className={styles.infoTileLabel}>Trip Overview & Important Notes</span>
                  <div style={{ fontSize: "0.86rem", lineHeight: 1.55, marginTop: 4 }}>
                    {detail.notes}
                  </div>
                </div>
              )}

              {/* Room & Occupancy Pricing */}
              <div>
                <h4 className={styles.sectionHeading}>
                  <span aria-hidden="true">🛏️</span>
                  <span>Price by Room / Occupancy</span>
                </h4>
                {hasRoomRates ? (
                  <div className={styles.roomPricingGrid}>
                    {detail.price_by_room.twin > 0 && (
                      <div className={styles.roomPriceBox}>
                        <div className={styles.roomPriceLabel}>Twin Sharing</div>
                        <div className={styles.roomPriceValue}>{formatINR(detail.price_by_room.twin)}</div>
                      </div>
                    )}
                    {detail.price_by_room.triple > 0 && (
                      <div className={styles.roomPriceBox}>
                        <div className={styles.roomPriceLabel}>Triple Sharing</div>
                        <div className={styles.roomPriceValue}>{formatINR(detail.price_by_room.triple)}</div>
                      </div>
                    )}
                    {detail.price_by_room.single_supplement > 0 && (
                      <div className={styles.roomPriceBox}>
                        <div className={styles.roomPriceLabel}>Single Supplement</div>
                        <div className={styles.roomPriceValue}>{formatINR(detail.price_by_room.single_supplement)}</div>
                      </div>
                    )}
                    {detail.price_by_room.child_with_bed > 0 && (
                      <div className={styles.roomPriceBox}>
                        <div className={styles.roomPriceLabel}>Child (With Bed)</div>
                        <div className={styles.roomPriceValue}>{formatINR(detail.price_by_room.child_with_bed)}</div>
                      </div>
                    )}
                    {detail.price_by_room.child_no_bed > 0 && (
                      <div className={styles.roomPriceBox}>
                        <div className={styles.roomPriceLabel}>Child (No Bed)</div>
                        <div className={styles.roomPriceValue}>{formatINR(detail.price_by_room.child_no_bed)}</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={styles.infoTile} style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                    Room sharing and child occupancy pricing calculated live in the reservation step based on departure rate.
                  </div>
                )}
              </div>

              {/* Tour Leader Details */}
              {detail.tour_leader && detail.tour_leader.name && (
                <div className={styles.leaderCard}>
                  <div className={styles.leaderTop}>
                    {detail.tour_leader.photo ? (
                      <img
                        src={detail.tour_leader.photo}
                        alt={detail.tour_leader.name}
                        className={styles.leaderAvatar}
                      />
                    ) : (
                      <div className={styles.leaderAvatarFallback}>
                        {detail.tour_leader.name[0]}
                      </div>
                    )}
                    <div>
                      <span className={styles.infoTileLabel} style={{ marginBottom: 2 }}>Verified Tour Leader</span>
                      <div className={styles.leaderName}>
                        {detail.tour_leader.name}
                        {detail.tour_leader.experience_years ? ` • ${detail.tour_leader.experience_years} yrs exp` : ""}
                      </div>
                      {leaderLanguages.length > 0 && (
                        <div className={styles.leaderLangs}>
                          {leaderLanguages.map((langName) => (
                            <span key={langName} className={styles.langTag}>
                              {langName}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  {detail.tour_leader.bio && (
                    <p className={styles.leaderBio}>
                      {typeof detail.tour_leader.bio === "string"
                        ? detail.tour_leader.bio
                        : detail.tour_leader.bio?.en || ""}
                    </p>
                  )}
                </div>
              )}

              {/* Conditional Itinerary Summary */}
              {detail.itinerary_summary && detail.itinerary_summary.length > 0 && (
                <div>
                  <h4 className={styles.sectionHeading}>
                    <span aria-hidden="true">🗺️</span>
                    <span>Day-wise Itinerary Highlights</span>
                  </h4>
                  <div className={styles.itineraryList}>
                    {detail.itinerary_summary.map((item, idx) => (
                      <div key={idx} className={styles.itineraryItem}>
                        {typeof item === "string"
                          ? item
                          : item.day
                            ? `Day ${item.day}: ${item.title || item.description || ""}`
                            : item.title || item.description || ""}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Conditional Inclusions & Exclusions */}
              {((detail.inclusions && detail.inclusions.length > 0) ||
                (detail.exclusions && detail.exclusions.length > 0)) && (
                <div className={styles.incExcGrid}>
                  {detail.inclusions && detail.inclusions.length > 0 && (
                    <div className={styles.incBox}>
                      <div style={{ fontWeight: 700, color: "#10b981" }}>✓ What's Included</div>
                      <ul className={styles.incList}>
                        {detail.inclusions.map((inc, i) => (
                          <li key={i}>{typeof inc === "string" ? inc : inc.title || inc.name}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {detail.exclusions && detail.exclusions.length > 0 && (
                    <div className={styles.excBox}>
                      <div style={{ fontWeight: 700, color: "#ef4444" }}>✕ Exclusions</div>
                      <ul className={styles.excList}>
                        {detail.exclusions.map((exc, i) => (
                          <li key={i}>{typeof exc === "string" ? exc : exc.title || exc.name}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3. STICKY BOOKING ACTIONS FOOTER */}
            <div className={styles.footerActions}>
              <button type="button" className={styles.btnClose} onClick={onClose}>
                {t?.modals?.close || "Close"}
              </button>

              {onEnquire && (
                <button
                  type="button"
                  className={styles.btnEnquire}
                  onClick={() => onEnquire(detail)}
                >
                  <span aria-hidden="true">✉️</span>
                  <span>{t?.card?.enquire || "Enquire"}</span>
                </button>
              )}

              {isSoldOut || isSalesClosed ? (
                <button
                  type="button"
                  className={styles.btnWaitlistCta}
                  onClick={() => {
                    onClose?.();
                    if (onWaitlist) onWaitlist(detail);
                  }}
                >
                  {t?.card?.joinWaitlist || "Join Waitlist"}
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.btnPrimaryCta}
                  onClick={() => {
                    onClose?.();
                    if (onReserve) onReserve(detail);
                  }}
                >
                  {t?.card?.reserveSeat || "Reserve Seat"} • {formatINR(detail.price_from)}
                </button>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
