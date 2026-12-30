import { Link } from "react-router-dom";
import { PACKAGE_FALLBACK_IMAGE } from "../../utils/helper";
import styles from "../../pages/Packages/PackageDetail.module.css";

export default function PackageHero({
  pkg,
  displayImage,
  categoryTitle,
  wished,
  onToggleWishlist,
  onBookClick,
  onEnquireClick,
}) {
  const nights = pkg.duration_nights || Math.max(1, (pkg.duration_days || 1) - 1);
  const destinationName = pkg.destination?.name || null;

  return (
    <>
      {/* Section A – Breadcrumb */}
      <nav className={styles.breadcrumbNav} aria-label="Breadcrumb">
        <Link to="/home" className={styles.breadcrumbLink}>Home</Link>
        <span className={styles.breadcrumbSeparator} aria-hidden="true">/</span>
        <Link to="/packages" className={styles.breadcrumbLink}>Packages</Link>
        {destinationName && (
          <>
            <span className={styles.breadcrumbSeparator} aria-hidden="true">/</span>
            <Link
              to={`/destinations/${pkg.destination.slug || ""}`}
              className={styles.breadcrumbLink}
            >
              {destinationName}
            </Link>
          </>
        )}
        <span className={styles.breadcrumbSeparator} aria-hidden="true">/</span>
        <span className={styles.breadcrumbCurrent}>{pkg.title}</span>
      </nav>

      {/* Section B – Premium Hero */}
      <header className={styles.heroSection}>
        <img
          src={displayImage}
          alt={pkg.title}
          className={styles.heroImageBg}
          decoding="async"
          fetchpriority="high"
          onError={(e) => {
            if (e.currentTarget.src !== PACKAGE_FALLBACK_IMAGE) {
              e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
            }
          }}
        />
        <div className={styles.heroOverlay} aria-hidden="true" />
        <div className={styles.heroAccentLine} aria-hidden="true" />

        <div className={styles.heroTopActions}>
          <button
            type="button"
            className={`${styles.wishlistBtn} ${wished ? styles.wishlistBtnActive : ""}`}
            onClick={(e) => {
              e.preventDefault();
              onToggleWishlist();
            }}
            title={wished ? "Remove from wishlist" : "Save to wishlist"}
            aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
          >
            <span aria-hidden="true">{wished ? "♥" : "♡"}</span>
          </button>
        </div>

        <div className={styles.heroContent}>
          <div className={styles.heroBadgesRow} data-hero-animate>
            <span className={styles.categoryBadge}>{categoryTitle}</span>
            {pkg.is_premium_group && (
              <span className={styles.premiumBadge}>👑 Premium Group Tour</span>
            )}
            {(pkg.is_trending || pkg.is_viral) && (
              <span className={styles.trendingBadge}>🔥 Trending Journey</span>
            )}
          </div>

          <h1 className={styles.heroTitle} data-hero-animate>{pkg.title}</h1>

          {pkg.summary && (
            <p className={styles.heroSummary} data-hero-animate>{pkg.summary}</p>
          )}

          <div className={styles.heroMetaRow} data-hero-animate>
            <div className={styles.heroMetaItem}>
              <span aria-hidden="true">⏱️</span>
              <span>
                {pkg.duration_days} Days / {nights} Nights
              </span>
            </div>
            {destinationName && (
              <>
                <span className={styles.heroMetaDot} aria-hidden="true">•</span>
                <div className={styles.heroMetaItem}>
                  <span aria-hidden="true">📍</span>
                  <span>{destinationName}</span>
                </div>
              </>
            )}
            {pkg.region?.name && pkg.region.name !== destinationName && (
              <>
                <span className={styles.heroMetaDot} aria-hidden="true">•</span>
                <div className={styles.heroMetaItem}>
                  <span aria-hidden="true">🗺️</span>
                  <span>{pkg.region.name}</span>
                </div>
              </>
            )}
            {Number(pkg.rating) > 0 && (
              <>
                <span className={styles.heroMetaDot} aria-hidden="true">•</span>
                <div className={styles.heroMetaItem}>
                  <span aria-hidden="true">⭐</span>
                  <span>{Number(pkg.rating).toFixed(1)} / 5</span>
                </div>
              </>
            )}
          </div>

          {(onBookClick || onEnquireClick) && (
            <div className={styles.heroCtaRow} data-hero-animate>
              {onBookClick && (
                <button
                  type="button"
                  className={styles.heroPrimaryCta}
                  onClick={onBookClick}
                >
                  Book Now
                </button>
              )}
              {onEnquireClick && (
                <button
                  type="button"
                  className={styles.heroSecondaryCta}
                  onClick={onEnquireClick}
                >
                  Enquire Now
                </button>
              )}
            </div>
          )}
        </div>
      </header>
    </>
  );
}
