import { useEffect, useState } from "react";
import { PACKAGE_FALLBACK_IMAGE } from "../../utils/helper";
import ImageLightbox from "./ImageLightbox";
import styles from "../../pages/Packages/PackageDetail.module.css";

export default function PlaceDetailModal({ place, onClose }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setSelectedIdx(0);
    setLightboxOpen(false);
  }, [place?.id]);

  useEffect(() => {
    if (!place || lightboxOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [place, lightboxOpen, onClose]);

  if (!place) return null;

  const images = Array.isArray(place.images) ? place.images : [];
  const activeImg = images[selectedIdx] || images[0];
  const infoEntries =
    place.additional_info && typeof place.additional_info === "object"
      ? Object.entries(place.additional_info).filter(([, val]) => Boolean(val))
      : [];

  return (
    <>
      <div
        className={styles.placeModalBackdrop}
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-modal-title"
        onClick={onClose}
      >
        <div className={styles.placeModalCard} onClick={(e) => e.stopPropagation()}>
          <div className={styles.placeModalHeader}>
            <div>
              {place.location && (
                <div className={styles.placeModalLocation}>
                  <span aria-hidden="true">📍</span>
                  <span>{place.location}</span>
                </div>
              )}
              <h3 id="place-modal-title" className={styles.placeModalTitle}>
                {place.name}
              </h3>
            </div>
            <button
              type="button"
              className={styles.placeModalCloseBtn}
              onClick={onClose}
              aria-label="Close place details"
            >
              ✕
            </button>
          </div>

          <div className={styles.placeModalBody}>
            {/* Individual Place Image Gallery */}
            {images.length > 0 && (
              <div className={styles.placeGalleryWrap}>
                <div className={styles.placeFeaturedFrame}>
                  <img
                    src={activeImg?.url || PACKAGE_FALLBACK_IMAGE}
                    alt={activeImg?.caption || place.name}
                    className={styles.placeFeaturedImg}
                    onClick={() => setLightboxOpen(true)}
                    onError={(e) => {
                      if (e.currentTarget.src !== PACKAGE_FALLBACK_IMAGE) {
                        e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                      }
                    }}
                  />
                  <div className={styles.placeFeaturedControls}>
                    <span className={styles.placePhotoCounter}>
                      {selectedIdx + 1} / {images.length} Photos
                    </span>
                    <button
                      type="button"
                      className={styles.fullscreenBtn}
                      onClick={() => setLightboxOpen(true)}
                    >
                      ⤢ View Fullscreen
                    </button>
                  </div>
                </div>

                {activeImg?.caption && (
                  <p className={styles.placeFeaturedCaption}>{activeImg.caption}</p>
                )}

                {images.length > 1 && (
                  <div className={styles.placeThumbGrid} role="list" aria-label={`${place.name} gallery thumbnails`}>
                    {images.map((img, idx) => (
                      <button
                        key={`${img.url}-${idx}`}
                        type="button"
                        role="listitem"
                        aria-label={`Preview ${place.name} photo ${idx + 1}`}
                        aria-pressed={idx === selectedIdx}
                        className={`${styles.placeThumbBtn} ${idx === selectedIdx ? styles.placeThumbBtnActive : ""}`}
                        onClick={() => setSelectedIdx(idx)}
                      >
                        <img
                          src={img.url}
                          alt={img.caption || `${place.name} ${idx + 1}`}
                          className={styles.galleryThumbImg}
                          onError={(e) => {
                            e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                          }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Significance Callout */}
            {place.significance && (
              <div className={styles.placeSignificanceBox}>
                <div className={styles.placeSignificanceLabel}>
                  ✦ Historical & Spiritual Significance
                </div>
                <p className={styles.placeSignificanceText}>{place.significance}</p>
              </div>
            )}

            {/* Detailed Description */}
            {place.description && (
              <div className={styles.placeDetailSection}>
                <h4 className={styles.placeDetailHeading}>About This Place</h4>
                <p className={styles.placeDetailText}>{place.description}</p>
              </div>
            )}

            {/* Additional Info */}
            {infoEntries.length > 0 && (
              <div className={styles.placeInfoGrid}>
                {infoEntries.map(([key, val]) => (
                  <div key={key} className={styles.placeInfoItem}>
                    <span className={styles.placeInfoKey}>
                      {key.replace(/_/g, " ")}
                    </span>
                    <span className={styles.placeInfoVal}>{String(val)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ImageLightbox
        open={lightboxOpen}
        images={images}
        initialIndex={selectedIdx}
        title={place.name}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}
