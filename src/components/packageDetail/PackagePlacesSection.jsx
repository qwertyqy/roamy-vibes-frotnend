import { useState } from "react";
import { PACKAGE_FALLBACK_IMAGE } from "../../utils/helper";
import PlaceDetailModal from "./PlaceDetailModal";
import styles from "../../pages/Packages/PackageDetail.module.css";

export default function PackagePlacesSection({ places = [], sectionIcon = "🧭" }) {
  const [activePlace, setActivePlace] = useState(null);

  if (!Array.isArray(places) || places.length === 0) return null;

  return (
    <>
      <section className={styles.sectionCard} data-reveal aria-labelledby="places-explore-heading">
        <div className={styles.sectionHeader}>
          <div>
            <h2 id="places-explore-heading" className={styles.sectionTitle}>
              <span className={styles.sectionTitleIcon} aria-hidden="true">{sectionIcon}</span>
              <span>Places You&apos;ll Explore</span>
            </h2>
            <p className={styles.sectionSubtitle}>
              Click any destination or sacred landmark to view its story and dedicated photo gallery.
            </p>
          </div>
          <span className={styles.galleryCountBadge}>
            {places.length} {places.length === 1 ? "Place" : "Places"}
          </span>
        </div>

        <div className={styles.explorePlacesGrid}>
          {places.map((place) => {
            const images = Array.isArray(place.images) ? place.images : [];
            const mainImg = images[0]?.url || PACKAGE_FALLBACK_IMAGE;

            return (
              <article
                key={place.id}
                className={styles.explorePlaceCard}
                role="button"
                tabIndex={0}
                onClick={() => setActivePlace(place)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActivePlace(place);
                  }
                }}
                aria-label={`Explore ${place.name} details and gallery`}
              >
                <div className={styles.explorePlaceMedia}>
                  <img
                    src={mainImg}
                    alt={place.name}
                    className={styles.explorePlaceImg}
                    loading="lazy"
                    onError={(e) => {
                      if (e.currentTarget.src !== PACKAGE_FALLBACK_IMAGE) {
                        e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                      }
                    }}
                  />
                  <div className={styles.explorePlaceOverlay} aria-hidden="true" />
                  <span className={styles.explorePhotoCountPill}>
                    📷 {images.length} {images.length === 1 ? "Photo" : "Photos"}
                  </span>
                </div>

                <div className={styles.explorePlaceBody}>
                  {place.location && (
                    <div className={styles.explorePlaceLocation}>
                      <span aria-hidden="true">📍</span>
                      <span>{place.location}</span>
                    </div>
                  )}

                  <h3 className={styles.explorePlaceName}>{place.name}</h3>

                  {place.short_description && (
                    <p className={styles.explorePlaceDesc}>{place.short_description}</p>
                  )}

                  {place.significance && (
                    <div className={styles.explorePlaceSignificance}>
                      <span className={styles.significanceDot} aria-hidden="true">✦</span>
                      <span>{place.significance}</span>
                    </div>
                  )}

                  <div className={styles.explorePlaceFooter}>
                    <span className={styles.explorePlaceCta}>
                      Explore Place &amp; Gallery →
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <PlaceDetailModal
        place={activePlace}
        onClose={() => setActivePlace(null)}
      />
    </>
  );
}
