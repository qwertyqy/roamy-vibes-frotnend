import { useState } from "react";
import { PACKAGE_FALLBACK_IMAGE } from "../../utils/helper";
import ImageLightbox from "./ImageLightbox";
import styles from "../../pages/Packages/PackageDetail.module.css";

export default function PackageGalleryPreview({
  title,
  images = [],
  selectedIndex = 0,
  onSelect,
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (!Array.isArray(images) || images.length < 2) return null;

  const current = images[selectedIndex] || images[0];
  const activeUrl = typeof current === "string" ? current : current.url;
  const activeCaption = typeof current === "string" ? `${title} view ${selectedIndex + 1}` : current.caption || title;

  return (
    <>
      <section className={styles.sectionCard} data-reveal aria-labelledby="gallery-heading">
        <div className={styles.sectionHeader}>
          <div>
            <h2 id="gallery-heading" className={styles.sectionTitle}>
              <span className={styles.sectionTitleIcon} aria-hidden="true">🖼️</span>
              <span>Package Gallery</span>
            </h2>
            <p className={styles.sectionSubtitle}>
              Overall destination &amp; travel photography for {title}.
            </p>
          </div>
          <span className={styles.galleryCountBadge}>
            {selectedIndex + 1} / {images.length} Photos
          </span>
        </div>

        <div className={styles.galleryFeaturedWrap}>
          <img
            key={activeUrl}
            src={activeUrl}
            alt={activeCaption}
            className={`${styles.galleryFeaturedImg} ${styles.galleryFadeImg}`}
            decoding="async"
            style={{ cursor: "zoom-in" }}
            onClick={() => setLightboxOpen(true)}
            onError={(e) => {
              if (e.currentTarget.src !== PACKAGE_FALLBACK_IMAGE) {
                e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
              }
            }}
          />
          <button
            type="button"
            className={styles.galleryFullscreenPill}
            onClick={() => setLightboxOpen(true)}
            aria-label="Open package gallery in fullscreen"
          >
            ⤢ Fullscreen
          </button>
        </div>

        <div className={styles.galleryGrid} role="list" aria-label="Package photo thumbnails">
          {images.map((img, idx) => {
            const url = typeof img === "string" ? img : img.url;
            const caption = typeof img === "string" ? `${title} preview ${idx + 1}` : img.caption || title;
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                role="listitem"
                aria-label={`View photo ${idx + 1} of ${images.length}`}
                aria-pressed={isSelected}
                className={`${styles.galleryThumbBtn} ${isSelected ? styles.galleryThumbActive : ""}`}
                onClick={() => onSelect(idx)}
              >
                <img
                  src={url}
                  alt={caption}
                  className={styles.galleryThumbImg}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                  }}
                />
              </button>
            );
          })}
        </div>
      </section>

      <ImageLightbox
        open={lightboxOpen}
        images={images}
        initialIndex={selectedIndex}
        title={`${title} — Package Gallery`}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}
