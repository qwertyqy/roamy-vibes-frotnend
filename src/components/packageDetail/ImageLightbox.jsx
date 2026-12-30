import { useEffect, useState } from "react";
import { PACKAGE_FALLBACK_IMAGE } from "../../utils/helper";
import styles from "../../pages/Packages/PackageDetail.module.css";

export default function ImageLightbox({
  open,
  images = [],
  initialIndex = 0,
  title = "",
  onClose,
}) {
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => {
    if (open) {
      setIndex(Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1)));
    }
  }, [open, initialIndex, images.length]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      } else if (e.key === "ArrowLeft" && images.length > 1) {
        setIndex((prev) => (prev - 1 + images.length) % images.length);
      } else if (e.key === "ArrowRight" && images.length > 1) {
        setIndex((prev) => (prev + 1) % images.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, images.length, onClose]);

  if (!open || images.length === 0) return null;

  const current = images[index] || images[0];
  const currentUrl = typeof current === "string" ? current : current.url;
  const currentCaption = typeof current === "string" ? title : current.caption || title;

  const handlePrev = (e) => {
    e.stopPropagation();
    setIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    setIndex((prev) => (prev + 1) % images.length);
  };

  return (
    <div
      className={styles.lightboxBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label={`${title || "Image"} fullscreen gallery`}
      onClick={onClose}
    >
      <div className={styles.lightboxHeader} onClick={(e) => e.stopPropagation()}>
        <div className={styles.lightboxTitleWrap}>
          {title && <span className={styles.lightboxTitle}>{title}</span>}
          <span className={styles.lightboxCounter}>
            {index + 1} / {images.length}
          </span>
        </div>
        <button
          type="button"
          className={styles.lightboxCloseBtn}
          onClick={onClose}
          aria-label="Close fullscreen gallery"
        >
          ✕
        </button>
      </div>

      <div className={styles.lightboxStage} onClick={(e) => e.stopPropagation()}>
        {images.length > 1 && (
          <button
            type="button"
            className={`${styles.lightboxNavBtn} ${styles.lightboxPrevBtn}`}
            onClick={handlePrev}
            aria-label="Previous image"
          >
            ‹
          </button>
        )}

        <img
          src={currentUrl}
          alt={currentCaption || `${title} photo ${index + 1}`}
          className={styles.lightboxMainImg}
          onError={(e) => {
            if (e.currentTarget.src !== PACKAGE_FALLBACK_IMAGE) {
              e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
            }
          }}
        />

        {images.length > 1 && (
          <button
            type="button"
            className={`${styles.lightboxNavBtn} ${styles.lightboxNextBtn}`}
            onClick={handleNext}
            aria-label="Next image"
          >
            ›
          </button>
        )}
      </div>

      <div className={styles.lightboxFooter} onClick={(e) => e.stopPropagation()}>
        {currentCaption && <p className={styles.lightboxCaption}>{currentCaption}</p>}
        {images.length > 1 && (
          <div className={styles.lightboxThumbsRow}>
            {images.map((img, i) => {
              const url = typeof img === "string" ? img : img.url;
              return (
                <button
                  key={`${url}-${i}`}
                  type="button"
                  className={`${styles.lightboxThumbBtn} ${i === index ? styles.lightboxThumbActive : ""}`}
                  onClick={() => setIndex(i)}
                  aria-label={`Select image ${i + 1}`}
                  aria-pressed={i === index}
                >
                  <img
                    src={url}
                    alt={`${title} thumbnail ${i + 1}`}
                    className={styles.lightboxThumbImg}
                    onError={(e) => {
                      e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                    }}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
