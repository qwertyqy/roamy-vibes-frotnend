import { useEffect, useRef, useState } from "react";
import TiltCard3D from "./TiltCard3D";
import { resolveImageUrl } from "../../utils/helper";
import { useReducedMotion } from "../../utils/animation";
import styles from "./DestinationCoverflow3D.module.css";

/**
 * Reference Style A: 5-Card Luxury Editorial 3D Destination Coverflow Carousel.
 * Supports pointer drag/swipe, keyboard arrows, dot pagination,
 * center spotlight TiltCard3D polish, slow auto-play, and mobile scroll-snap fallback.
 */
export default function DestinationCoverflow3D({
  destinations = [],
  activeIndex = 0,
  onChangeIndex,
  onSelectDestination,
}) {
  const dragStartX = useRef(null);
  const didDrag = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  const [brokenImages, setBrokenImages] = useState({});
  const reducedMotion = useReducedMotion();

  const count = destinations.length;
  const safeIndex = count ? ((activeIndex % count) + count) % count : 0;

  useEffect(() => {
    if (reducedMotion || isPaused || count <= 1) return undefined;
    const timer = setInterval(() => {
      onChangeIndex?.((safeIndex + 1) % count);
    }, 4500);
    return () => clearInterval(timer);
  }, [reducedMotion, isPaused, count, safeIndex, onChangeIndex]);

  if (!count) {
    return null;
  }

  const stepPrev = () => onChangeIndex?.((safeIndex - 1 + count) % count);
  const stepNext = () => onChangeIndex?.((safeIndex + 1) % count);

  const onPointerDown = (e) => {
    setIsPaused(true);
    dragStartX.current = e.clientX;
    didDrag.current = false;
  };

  const onPointerMove = (e) => {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    if (Math.abs(dx) > 36) {
      didDrag.current = true;
      dragStartX.current = e.clientX;
      if (dx > 0) stepPrev();
      else stepNext();
    }
  };

  const onPointerUp = () => {
    dragStartX.current = null;
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepNext();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const activeDest = destinations[safeIndex];
      if (activeDest) onSelectDestination?.(activeDest);
    }
  };

  const markBroken = (key) => {
    setBrokenImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const renderFallback = (destName) => (
    <div className={styles.cardFallback} role="img" aria-label={destName}>
      <svg
        className={styles.fallbackCompass}
        width="34"
        height="34"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
      </svg>
      <span className={styles.fallbackName}>{destName}</span>
    </div>
  );

  return (
    <div
      className={styles.coverflowWrap}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div
        className={styles.stage}
        role="region"
        tabIndex={0}
        aria-label="Featured destinations 3D coverflow carousel (use arrow keys or drag to browse)"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {destinations.map((dest, idx) => {
          let offset = idx - safeIndex;
          if (offset > count / 2) offset -= count;
          if (offset < -count / 2) offset += count;

          const absOffset = Math.abs(offset);
          if (absOffset > 3) return null;

          const isCenter = offset === 0;
          const isAdjacent = absOffset === 1;
          const isHiddenOuter = absOffset > 2;

          const translateX = isCenter
            ? 0
            : isAdjacent
              ? offset * 255
              : offset * 235;
          const translateY = isCenter ? -4 : 0;
          const translateZ = isCenter ? 60 : isAdjacent ? -60 : -140;
          const rotateY = isCenter ? 0 : isAdjacent ? (offset < 0 ? 16 : -16) : (offset < 0 ? 24 : -24);
          const scale = isCenter ? 1 : isAdjacent ? 0.86 : isHiddenOuter ? 0.65 : 0.73;
          const opacity = isCenter ? 1 : isAdjacent ? 0.9 : isHiddenOuter ? 0 : 0.58;
          const zIndex = isCenter ? 30 : isAdjacent ? 20 : isHiddenOuter ? 0 : 10;
          const sideFilter = isCenter
            ? "none"
            : isAdjacent
              ? "brightness(0.84)"
              : "brightness(0.72) saturate(0.85)";

          const key = dest.id || dest.slug || idx;
          const imgUrl = resolveImageUrl(dest.image_url);
          const showFallback = !imgUrl || brokenImages[key];
          const locLabel = dest.country_or_state || (dest.kind === "domestic" ? "India" : "International");

          const cardMarkup = (
            <>
              {showFallback ? (
                renderFallback(dest.name)
              ) : (
                <img
                  src={imgUrl}
                  alt={dest.name}
                  className={styles.cardMedia}
                  loading={absOffset <= 1 ? "eager" : "lazy"}
                  draggable={false}
                  onError={() => markBroken(key)}
                />
              )}

              {isCenter && (
                <div className={styles.cardOverlay}>
                  <span className={styles.regionPill}>{locLabel}</span>
                  <h3 className={styles.cardTitle}>{dest.name}</h3>
                  {dest.description && <p className={styles.cardDesc}>{dest.description}</p>}
                  <div className={styles.cardMeta}>
                    <span>
                      {dest.package_count > 0
                        ? `${dest.package_count} Package${dest.package_count > 1 ? "s" : ""}`
                        : dest.is_coming_soon
                          ? "Launching Soon"
                          : "Public Preview"}
                    </span>
                    <span className={styles.exploreLink}>
                      <span>Explore Destination</span>
                      <span className={styles.exploreArrow} aria-hidden="true">&rarr;</span>
                    </span>
                  </div>
                </div>
              )}

              {isAdjacent && (
                <div className={styles.cardOverlayMinimal}>
                  <h3 className={styles.cardTitleSide}>{dest.name}</h3>
                </div>
              )}
            </>
          );

          return (
            <article
              key={key}
              onClick={() => {
                if (didDrag.current || isHiddenOuter) return;
                if (isCenter) {
                  onSelectDestination?.(dest);
                } else {
                  onChangeIndex?.(idx);
                }
              }}
              className={`${styles.cardSlot} ${isCenter ? styles.cardActive : styles.cardSide}`}
              style={{
                zIndex,
                opacity,
                pointerEvents: isHiddenOuter ? "none" : "auto",
                transform: `translate3d(${translateX}px, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                filter: sideFilter,
              }}
              aria-hidden={isHiddenOuter ? "true" : undefined}
              aria-current={isCenter ? "true" : undefined}
              aria-label={isCenter ? `${dest.name} — Explore Destination` : `Focus ${dest.name}`}
            >
              {isCenter ? (
                <TiltCard3D maxTilt={3.2} className={styles.tiltInner}>
                  {cardMarkup}
                </TiltCard3D>
              ) : (
                <div className={styles.tiltInner}>{cardMarkup}</div>
              )}
            </article>
          );
        })}
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.navArrow}
          onClick={stepPrev}
          aria-label="Previous destination"
        >
          &larr;
        </button>
        <div className={styles.dots} role="tablist" aria-label="Destination slides">
          {destinations.slice(0, 10).map((dest, idx) => (
            <button
              key={dest.id || dest.slug}
              type="button"
              role="tab"
              aria-selected={idx === safeIndex}
              aria-label={`View ${dest.name}`}
              className={`${styles.dot} ${idx === safeIndex ? styles.dotActive : ""}`}
              onClick={() => onChangeIndex?.(idx)}
            />
          ))}
        </div>
        <button
          type="button"
          className={styles.navArrow}
          onClick={stepNext}
          aria-label="Next destination"
        >
          &rarr;
        </button>
      </div>

      <div className={styles.mobileTrack} aria-label="Destinations swipe list">
        {destinations.map((dest, idx) => {
          const mKey = `mob-${dest.id || dest.slug || idx}`;
          const imgUrl = resolveImageUrl(dest.image_url);
          const showFallback = !imgUrl || brokenImages[mKey];
          const locLabel = dest.country_or_state || (dest.kind === "domestic" ? "India" : "International");
          return (
            <article
              key={mKey}
              className={styles.mobileCard}
              onClick={() => onSelectDestination?.(dest)}
            >
              {showFallback ? (
                renderFallback(dest.name)
              ) : (
                <img
                  src={imgUrl}
                  alt={dest.name}
                  className={styles.cardMedia}
                  loading="lazy"
                  onError={() => markBroken(mKey)}
                />
              )}
              <div className={styles.cardOverlay}>
                <span className={styles.regionPill}>{locLabel}</span>
                <h3 className={styles.cardTitle}>{dest.name}</h3>
                <div className={styles.cardMeta}>
                  <span>
                    {dest.package_count > 0
                      ? `${dest.package_count} Package${dest.package_count > 1 ? "s" : ""}`
                      : "Public Preview"}
                  </span>
                  <span className={styles.exploreLink}>
                    <span>Explore</span>
                    <span aria-hidden="true">&rarr;</span>
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
