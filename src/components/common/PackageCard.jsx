import { useState } from "react";
import { Link } from "react-router-dom";
import { formatINR } from "../../utils/formatter";
import { PACKAGE_FALLBACK_IMAGE, resolveImageUrl } from "../../utils/helper";
import { useWishlistStore } from "../../store/wishlistStore";
import styles from "./PackageCard.module.css";

export default function PackageCard({ pkg, reasons, mismatchNotes }) {
  const slug = pkg.slug;
  const wished = useWishlistStore((s) => s.slugs.includes(slug));
  const toggle = useWishlistStore((s) => s.toggle);
  const title = pkg.title;
  const days = pkg.duration_days ?? pkg.days ?? 0;
  const nights = pkg.duration_nights;
  const durationText = `${days} Days${nights ? ` / ${nights} Nights` : ""}`;
  const [imgError, setImgError] = useState(false);
  const price = pkg.base_price ?? pkg.price_from;
  const resolvedCover = resolveImageUrl(pkg.cover_image);
  const imageUrl = resolvedCover || PACKAGE_FALLBACK_IMAGE;

  // Destination name & Tour type badge
  const destinationName =
    pkg.destination?.name ||
    pkg.destination_name ||
    (pkg.region?.name ? `${pkg.region.name}` : "");

  const tourType =
    pkg.package_category?.name ||
    (pkg.category
      ? pkg.category.charAt(0).toUpperCase() + pkg.category.slice(1)
      : "");

  // Description / summary
  const summary =
    pkg.summary ||
    (pkg.description
      ? pkg.description.length > 95
        ? `${pkg.description.slice(0, 95)}...`
        : pkg.description
      : "");

  // Next departure badge text (Phase GT5 requirement)
  const nextDep = pkg.next_departure;
  const nextDepDate = nextDep && nextDep.date
    ? new Date(nextDep.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : null;
  const seatsLeft = nextDep?.seats_left;
  const rating = pkg.rating && Number(pkg.rating) > 0 ? Number(pkg.rating).toFixed(1) : null;
  const isTrending = pkg.is_trending || pkg.is_viral;

  return (
    <div className={styles.cardWrapper}>
      {/* ── Image & Badges ───────────────────────────────────────── */}
      <div className={styles.imageContainer}>
        {!imgError ? (
          <img
            src={imageUrl}
            alt={title}
            className={styles.image}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div
            className={styles.image}
            role="img"
            aria-label={`${title} image unavailable`}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(135deg, #0f2942 0%, #163b5c 100%)",
              color: "#cbd5e1",
              fontSize: "0.85rem",
              fontWeight: 600,
            }}
          >
            Image unavailable
          </div>
        )}
        <div className={styles.imageGradient} aria-hidden="true" />

        {/* Badges in Top Left */}
        <div className={styles.badgesWrap}>
          {tourType && (
            <span className={styles.categoryBadge}>
              {tourType}
            </span>
          )}
          {isTrending && (
            <span className={styles.trendingBadge}>
              🔥 Trending
            </span>
          )}
        </div>

        {/* Wishlist Heart Toggle */}
        <button
          type="button"
          className={`${styles.wishlistBtn} ${wished ? styles.wishlistBtnActive : ""}`}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
          title={wished ? "Remove from wishlist" : "Save to wishlist"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggle(slug);
          }}
        >
          <span aria-hidden="true">{wished ? "♥" : "♡"}</span>
        </button>
      </div>

      {/* ── Card Content ─────────────────────────────────────────── */}
      <div className={styles.cardBody}>
        {/* Destination & Duration Row */}
        <div className={styles.metaRow}>
          {destinationName ? (
            <span className={styles.destName}>
              <span aria-hidden="true">📍</span>
              <span>{destinationName}</span>
            </span>
          ) : <span />}
          <div className={styles.metaRight}>
            {rating && (
              <span className={styles.ratingBadge}>
                <span aria-hidden="true">⭐</span>
                <span>{rating}</span>
              </span>
            )}
            <span className={styles.duration}>
              <span aria-hidden="true">⏱️</span>
              <span>{durationText}</span>
            </span>
          </div>
        </div>

        {/* Next Departure & Available Seats Badge */}
        {nextDepDate && (
          <div className={styles.depBadge}>
            <span>🗓️ Next: {nextDepDate}</span>
            {seatsLeft !== undefined && seatsLeft !== null && (
              <span className={styles.depSeats}>
                💺 {seatsLeft} seat{seatsLeft === 1 ? "" : "s"} left
              </span>
            )}
          </div>
        )}

        {/* Package Title */}
        <h3 className={styles.cardTitle} title={title}>
          {title}
        </h3>

        {/* Summary Description */}
        {summary && (
          <p className={styles.cardSummary}>
            {summary}
          </p>
        )}

        {/* Match & Relaxed Criteria Chips */}
        {(reasons?.length > 0 || mismatchNotes?.length > 0) && (
          <div className={styles.matchChipsWrap} aria-label="Match details">
            {reasons?.map((r) => (
              <span key={`match-${r}`} className={styles.matchChipGreen}>
                <span aria-hidden="true">✓</span>
                <span>{r}</span>
              </span>
            ))}
            {mismatchNotes?.map((note) => (
              <span key={`note-${note}`} className={styles.matchChipWarn}>
                <span aria-hidden="true">⚠</span>
                <span>{note}</span>
              </span>
            ))}
          </div>
        )}

        {/* Price Row (only when price is configured) */}
        {price != null && Number(price) > 0 && (
          <div className={styles.priceSection}>
            <div>
              <span className={styles.priceLabel}>Starting From</span>
              <div className={styles.priceAmount}>
                {formatINR(price)}
                <span className={styles.priceUnit}>/ person</span>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons: View Details & Book Now */}
        <div className={styles.actionRow}>
          <Link
            className={styles.btnDetails}
            to={`/packages/${slug}`}
          >
            <span>View Details</span>
          </Link>
          <Link
            className={styles.btnBook}
            to={`/packages/${slug}/book`}
          >
            <span>Book Now</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
