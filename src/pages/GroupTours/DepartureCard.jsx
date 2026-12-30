import { formatINR, formatDate } from "../../utils/formatter";
import { resolveImageUrl, PACKAGE_FALLBACK_IMAGE } from "../../utils/helper";
import { useWishlistStore } from "../../store/wishlistStore";
import styles from "./DepartureCard.module.css";

export default function DepartureCard({
  departure,
  t,
  config,
  onViewDetails,
  onReserve,
  onWaitlist,
  onEnquire,
}) {
  const pkg = departure.package || {};
  const slug = pkg.slug || `dep-${departure.id}`;
  const wished = useWishlistStore((s) => s.slugs.includes(slug));
  const toggleWishlist = useWishlistStore((s) => s.toggle);

  const days = pkg.days || 1;
  const nights = pkg.nights ?? (days > 1 ? days - 1 : 0);
  const seatsLeft = departure.seats_left ?? 0;
  const capacity = departure.capacity || 30;
  const isSoldOut = departure.status === "SOLD_OUT" || seatsLeft === 0;

  // Real thresholds from admin display_settings
  const fewSeatsThreshold = config?.display_settings?.few_seats_threshold ?? 5;
  const amberPercent = config?.display_settings?.seats_bar_amber_percent ?? 40;
  const redPercent = config?.display_settings?.seats_bar_red_percent ?? 20;

  const isFewSeats = !isSoldOut && seatsLeft <= fewSeatsThreshold;
  const showEarlyBird = config?.display_settings?.show_early_bird_price !== false;
  const showTourLeader = config?.display_settings?.show_tour_leader !== false;
  const showSeatsBar = config?.display_settings?.show_seats_bar !== false;
  const hasEarlyBird = showEarlyBird && Boolean(departure.original_price && departure.price_from < departure.original_price);

  // Seats bar percentage & dynamic colors from settings
  const seatsPct = Math.min(100, Math.max(0, Math.round((seatsLeft / capacity) * 100)));
  let barColor = "#10b981"; // green default
  if (isSoldOut) {
    barColor = "#64748b";
  } else if (seatsPct <= redPercent) {
    barColor = "#ef4444"; // red below redPercent
  } else if (seatsPct <= amberPercent) {
    barColor = "#f59e0b"; // amber between red and amber
  } else {
    barColor = "#10b981"; // green above amberPercent
  }

  // Dynamic Badges from departure.badges (built by backend with admin labels and colours)
  const badgesList = departure.badges || [];
  const imageUrl = resolveImageUrl(pkg.cover_image) || PACKAGE_FALLBACK_IMAGE;

  const CATEGORY_LABELS = {
    spiritual: "Spiritual",
    domestic: "Domestic Adventure",
    friends: "Friends Holiday",
    couple: "Couple & Honeymoon",
    family: "Family Holiday",
    international: "International",
    "luxury-wellness": "Luxury Wellness & Spa",
  };
  const rawCat = pkg.package_category?.name || pkg.category || "";
  const categoryName = CATEGORY_LABELS[rawCat.toLowerCase()] || rawCat;

  return (
    <div className={styles.departureCard}>
      {/* ── CARD IMAGE & OVERLAYS ──────────────────────────────── */}
      <div className={styles.cardImageWrap}>
        <img
          src={imageUrl}
          alt={pkg.title}
          loading="lazy"
          className={styles.cardImage}
          onError={(e) => {
            if (e.target.src !== PACKAGE_FALLBACK_IMAGE) {
              e.target.src = PACKAGE_FALLBACK_IMAGE;
            }
          }}
        />
        <div className={styles.cardImageGradient} aria-hidden="true" />

        {/* Wishlist Heart Button in Corner */}
        <button
          type="button"
          className={styles.cardWishlistBtn}
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(slug);
          }}
          aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          title={wished ? "Remove from wishlist" : "Add to wishlist"}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill={wished ? "#ef4444" : "none"}
            stroke={wished ? "#ef4444" : "#475569"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>

        {/* Badges in Top Left */}
        <div className={styles.badgesWrap}>
          {categoryName && (
            <span
              className={styles.badge}
              style={{ background: "rgba(11, 48, 73, 0.88)", color: "#ffffff", borderColor: "rgba(217, 181, 109, 0.4)" }}
            >
              {categoryName}
            </span>
          )}

          {badgesList.length > 0 ? (
            badgesList.map((b, idx) => (
              <span
                key={b.key || idx}
                className={styles.badge}
                style={{ backgroundColor: b.colour || "#4f46e5", color: "#fff" }}
              >
                {b.label}
              </span>
            ))
          ) : (
            <>
              {isSoldOut && <span className={`${styles.badge} ${styles.badgeSoldOut}`}>{t?.badges?.soldOut || "Sold out"}</span>}
              {!isSoldOut && isFewSeats && <span className={`${styles.badge} ${styles.badgeFewSeats}`}>{t?.badges?.fewSeats || "Few seats left"}</span>}
              {hasEarlyBird && <span className={`${styles.badge} ${styles.badgeEarlyBird}`}>{t?.badges?.earlyBird || "Early bird"}</span>}
            </>
          )}
        </div>
      </div>

      {/* ── CARD BODY ─────────────────────────────────────────── */}
      <div className={styles.cardBody}>
        {/* Destination & Duration Row */}
        <div className={styles.cardTopRow}>
          <span className={styles.destinationChip}>
            <span aria-hidden="true">📍</span>
            <span>{pkg.destination || "Destination"}</span>
          </span>
          <span className={styles.durationText}>
            <span aria-hidden="true">⏱️</span>
            <span>
              {t?.card?.daysNights
                ? t.card.daysNights.replace("{days}", days).replace("{nights}", nights)
                : `${days} Days / ${nights} Nights`}
            </span>
          </span>
        </div>

        {/* Tour Title */}
        <h3 className={styles.cardTitle} title={pkg.title}>
          {pkg.title}
        </h3>

        {/* Meta: Departure Dates & City */}
        <div className={styles.cardMetaRow}>
          <div className={styles.metaItem}>
            <svg className={styles.metaIcon} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>
              🗓️ <strong>{formatDate(departure.start_date)}</strong>
              {departure.end_date && <span> &rarr; {formatDate(departure.end_date)}</span>}
            </span>
          </div>

          <div className={styles.metaItem}>
            <svg className={styles.metaIcon} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>Departs from <strong className={styles.metaHighlight}>{departure.departure_city}</strong></span>
          </div>
        </div>

        {/* Seats Progress Bar */}
        {showSeatsBar && (
          <div className={styles.seatsSection}>
            <div className={styles.seatsHeader}>
              <span>
                💺 {seatsLeft} of {capacity} seats available
              </span>
              <span
                className={styles.seatsBadge}
                style={{
                  background: isSoldOut ? "rgba(100, 116, 139, 0.15)" : `${barColor}22`,
                  color: isSoldOut ? "#64748b" : barColor,
                }}
              >
                {isSoldOut ? "Full" : isFewSeats ? "Fast Filling" : "Available"}
              </span>
            </div>
            <div className={styles.progressBarBg}>
              <div
                className={styles.progressBarFill}
                style={{
                  width: `${seatsPct}%`,
                  backgroundColor: barColor,
                }}
              />
            </div>
          </div>
        )}

        {/* Tour Leader & Pricing Row */}
        <div className={styles.leaderAndPriceRow}>
          {showTourLeader && departure.tour_leader && departure.tour_leader.name ? (
            <div className={styles.leaderInfo}>
              {departure.tour_leader.photo ? (
                <img
                  src={departure.tour_leader.photo}
                  alt={departure.tour_leader.name}
                  className={styles.leaderAvatar}
                />
              ) : (
                <div
                  className={styles.leaderAvatar}
                  style={{
                    background: "var(--teal, #0e9ead)",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                  }}
                >
                  {departure.tour_leader.name?.[0] || "T"}
                </div>
              )}
              <div className={styles.leaderText}>
                <span className={styles.leaderLabel}>{t?.card?.tourLeader || "Tour Leader"}</span>
                <span className={styles.leaderName}>{departure.tour_leader.name}</span>
              </div>
            </div>
          ) : (
            <div />
          )}

          <div className={styles.priceBlock}>
            <div className={styles.priceLabel}>{t?.card?.fromPrice || "Starting from"}</div>
            <div>
              {hasEarlyBird && (
                <span className={styles.originalPrice}>
                  {formatINR(departure.original_price)}
                </span>
              )}
              <span className={styles.priceAmount}>
                {formatINR(departure.price_from)}
              </span>
            </div>
            <div className={styles.perPerson}>{t?.card?.perPerson || "per person"}</div>
          </div>
        </div>

        {/* Card Actions Bottom */}
        <div className={styles.cardActions}>
          <button
            type="button"
            className={styles.btnOutline}
            onClick={() => onViewDetails(departure)}
          >
            {t?.card?.viewDetails || "View Details"}
          </button>

          {isSoldOut ? (
            <button
              type="button"
              className={styles.btnWaitlist}
              onClick={() => onWaitlist(departure)}
            >
              {t?.card?.joinWaitlist || "Join Waitlist"}
            </button>
          ) : (
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={() => onReserve(departure)}
            >
              {t?.card?.reserveSeat || "Book Now"}
            </button>
          )}

          <button
            type="button"
            className={`${styles.btnOutline} ${styles.btnIconOnly}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onEnquire?.(departure);
            }}
            title="Request another date"
            aria-label="Request another date"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <line x1="19" y1="16" x2="19" y2="22" />
              <line x1="16" y1="19" x2="22" y2="19" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
