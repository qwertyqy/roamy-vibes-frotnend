import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import AnimatedSection from "../../../components/landing/AnimatedSection";
import DestinationCoverflow3D from "../../../components/landing/DestinationCoverflow3D";
import TiltCard3D from "../../../components/landing/TiltCard3D";
import useAuth from "../../../hooks/useAuth";
import { useReducedMotion } from "../../../utils/animation";
import { DESTINATION_FALLBACK_IMAGE, resolveImageUrl } from "../../../utils/helper";
import { saveReturnScrollForLogin } from "../../../utils/scrollRestore";
import styles from "../LandingPageFoundation.module.css";

const REGION_TABS = [
  { key: "all", label: "All Destinations" },
  { key: "domestic", label: "India" },
  { key: "international", label: "International" },
];

export default function DestinationsSection({
  loading,
  loadError,
  regionFilter,
  onRegionChange,
  searchTerm,
  onSearchChange,
  destinations,
  carouselIdx,
  onCarouselChange,
  selectedDest,
  onSelectDest,
}) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const reducedMotion = useReducedMotion();
  const revealRef = useRef(null);

  // Cinematic reveal choreography + fog veil parting whenever selectedDest changes
  useEffect(() => {
    if (reducedMotion || !selectedDest || !revealRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".rv-reveal-fog-left",
        { xPercent: 0, opacity: 0.9 },
        { xPercent: -105, opacity: 0, duration: 1.05, ease: "power3.out" }
      );
      gsap.fromTo(
        ".rv-reveal-fog-right",
        { xPercent: 0, opacity: 0.9 },
        { xPercent: 105, opacity: 0, duration: 1.05, ease: "power3.out" }
      );
      gsap.fromTo(
        ".rv-reveal-photo",
        { scale: 1.12 },
        { scale: 1, duration: 1.25, ease: "power2.out" }
      );
      gsap.fromTo(
        ".rv-reveal-photo",
        { yPercent: -5 },
        {
          yPercent: 5,
          ease: "none",
          scrollTrigger: {
            trigger: revealRef.current,
            start: "top 90%",
            end: "bottom 10%",
            scrub: 0.7,
          },
        }
      );
      gsap.from(".rv-reveal-text", {
        y: 16,
        opacity: 0,
        duration: 0.52,
        stagger: 0.08,
        ease: "power2.out",
      });
    }, revealRef);
    return () => ctx.revert();
  }, [selectedDest?.slug, reducedMotion]);

  const handleProtectedAction = (targetPath) => {
    if (isAuthenticated) {
      navigate(targetPath);
    } else {
      saveReturnScrollForLogin();
      navigate("/login", { state: { from: targetPath } });
    }
  };

  return (
    <AnimatedSection
      id="destinations"
      variant="light"
      animation="up"
      eyebrow="Interactive Discovery"
      title="Explore Published Destinations"
      subtitle="Scroll through our cinematic story above or browse the coverflow carousel. Select any destination for a curated preview, or sign in to unlock itineraries and booking."
    >
      <div className={styles.discoveryBar}>
        <div className={styles.filterGroup} role="group" aria-label="Filter destinations by region">
          {REGION_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onRegionChange(tab.key)}
              className={`${styles.filterPill} ${regionFilter === tab.key ? styles.filterPillActive : ""}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          className={styles.searchInput}
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search Varanasi, Maldives, Goa..."
          aria-label="Search published destinations"
        />
      </div>

      {/* Live Quick-Select Destination Chips from MySQL */}
      {!loading && destinations.length > 0 && (
        <div className={styles.quickDestRow} aria-label="Quick focus destinations">
          {destinations.slice(0, 8).map((dest, idx) => {
            const isSelected = selectedDest?.slug === dest.slug;
            return (
              <button
                key={dest.id || dest.slug}
                type="button"
                onClick={() => {
                  onSelectDest(dest);
                  onCarouselChange(idx);
                }}
                className={`${styles.quickDestChip} ${isSelected ? styles.quickDestChipActive : ""}`}
              >
                {dest.name}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className={styles.emptyNotice}>Loading live destination catalog...</div>
      ) : loadError ? (
        <div className={styles.emptyNotice}>{loadError}</div>
      ) : destinations.length === 0 ? (
        <div className={styles.emptyNotice}>No published destinations matched your filter.</div>
      ) : (
        <>
          <DestinationCoverflow3D
            destinations={destinations}
            activeIndex={carouselIdx}
            onChangeIndex={(idx) => {
              onCarouselChange(idx);
              const d = destinations[idx];
              if (d) onSelectDest(d);
            }}
            onSelectDestination={(dest) => {
              onSelectDest(dest);
              revealRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
            }}
          />

          {/* CINEMATIC DESTINATION REVEAL STAGE */}
          {selectedDest && (
            <div ref={revealRef} className={styles.revealStage} aria-live="polite">
              <div className={styles.revealMediaFrame}>
                <TiltCard3D maxTilt={4} className={styles.revealTiltBox}>
                  <div className={styles.revealImgWrap}>
                    <img
                      key={selectedDest.slug}
                      src={resolveImageUrl(selectedDest.image_url) || DESTINATION_FALLBACK_IMAGE}
                      alt={selectedDest.name}
                      className={`${styles.revealHeroImg} rv-reveal-photo`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DESTINATION_FALLBACK_IMAGE;
                      }}
                    />
                    <div className={styles.revealMediaVignette} aria-hidden="true" />
                    <div className={`${styles.revealFogLeft} rv-reveal-fog-left`} aria-hidden="true" />
                    <div className={`${styles.revealFogRight} rv-reveal-fog-right`} aria-hidden="true" />
                  </div>
                </TiltCard3D>
              </div>

              <div key={selectedDest.slug} className={`${styles.revealContent} ${styles.revealContentAnimate}`}>
                <div className="rv-reveal-text" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                  <span className={styles.accentBadgeTeal} style={{ marginBottom: 0 }}>
                    {selectedDest.country_or_state || (selectedDest.kind === "domestic" ? "India" : "International")}
                  </span>
                  {selectedDest.package_count > 0 && (
                    <span className={styles.accentBadgeGold} style={{ marginBottom: 0 }}>
                      {selectedDest.package_count} Curated Package{selectedDest.package_count > 1 ? "s" : ""}
                    </span>
                  )}
                </div>

                <h3 className={`${styles.revealTitle} rv-reveal-text`}>{selectedDest.name}</h3>
                <p className={`${styles.cardText} rv-reveal-text`}>
                  {selectedDest.description ||
                    "Curated experiences featuring handpicked stays, cultural highlights, and specialist travel support."}
                </p>

                {selectedDest.highlights?.length > 0 && (
                  <div className="rv-reveal-text" style={{ marginBottom: 20 }}>
                    <div className={styles.highlightsLabel}>Signature Experiences</div>
                    <ul className={styles.revealHighlightList}>
                      {selectedDest.highlights.map((hl, i) => (
                        <li key={i} className={styles.revealHighlightItem}>
                          <span className={styles.revealHighlightCheck} aria-hidden="true">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                          </span>
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className={`${styles.revealActions} rv-reveal-text`}>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={() => handleProtectedAction(`/destinations/${selectedDest.slug}`)}
                  >
                    Explore Destination
                  </button>
                  <button
                    type="button"
                    className={styles.btnOutlineDark}
                    onClick={() => handleProtectedAction(`/packages?destination=${selectedDest.slug}`)}
                  >
                    View Packages
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </AnimatedSection>
  );
}
