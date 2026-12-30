import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import AnimatedSection from "../../../components/landing/AnimatedSection";
import TiltCard3D from "../../../components/landing/TiltCard3D";
import useAuth from "../../../hooks/useAuth";
import { askPublicAiGuide } from "../../../services/landing.service";
import { scrollToSection, useReducedMotion } from "../../../utils/animation";
import { PACKAGE_FALLBACK_IMAGE, resolveImageUrl } from "../../../utils/helper";
import { saveReturnScrollForLogin } from "../../../utils/scrollRestore";
import styles from "../LandingPageFoundation.module.css";

const AI_STARTER_PROMPTS = [
  "7 days honeymoon getaway",
  "International family holiday",
  "Beach adventure vacation",
];

export default function PackagesAndAiSection({
  loading,
  categories = [],
  featuredPackages = [],
  onSelectDestinationName,
}) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const reducedMotion = useReducedMotion();
  const gridRef = useRef(null);

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [aiQuery, setAiQuery] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiReply, setAiReply] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [showVoiceLoginModal, setShowVoiceLoginModal] = useState(false);
  const loginModalPrimaryRef = useRef(null);
  const micBtnRef = useRef(null);

  useEffect(() => {
    if (!showVoiceLoginModal) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setShowVoiceLoginModal(false);
        micBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => loginModalPrimaryRef.current?.focus(), 40);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [showVoiceLoginModal]);

  const handleVoiceMicClick = () => {
    if (!isAuthenticated) {
      setShowVoiceLoginModal(true);
      return;
    }
    setIsListening((prev) => !prev);
  };

  const filteredPackages = useMemo(() => {
    if (selectedCategory === "all") return featuredPackages;
    return featuredPackages.filter(
      (p) => (p.category || "").toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [featuredPackages, selectedCategory]);

  // Smooth category transition entrance
  useEffect(() => {
    if (reducedMotion || !gridRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".rv-pkg-item",
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: "power2.out" }
      );
    }, gridRef);
    return () => ctx.revert();
  }, [selectedCategory, reducedMotion]);

  const goProtected = (path) => {
    if (isAuthenticated) navigate(path);
    else {
      saveReturnScrollForLogin();
      navigate("/login", { state: { from: path } });
    }
  };

  const runAiChat = async (rawQuestion) => {
    const q = (rawQuestion || "").trim();
    if (!q || aiBusy) return;
    setAiBusy(true);
    try {
      const res = await askPublicAiGuide(q);
      setAiReply({
        reply: res.reply,
        packages: (res.packages || []).map((p) => ({ id: p.id, title: p.title, slug: p.slug })),
        handoff: Boolean(res.handoff),
      });
    } catch {
      setAiReply({
        reply: "Our AI Travel Guide is temporarily unavailable. Use the enquiry form below to reach a specialist.",
        packages: [],
        handoff: true,
      });
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <AnimatedSection
      id="packages"
      variant="sand"
      animation="scale"
      eyebrow="Public Package Previews & AI"
      title="Featured Holiday Previews & AI Concierge"
      subtitle="Browse published trip summaries and highlights. Sign in anytime for detailed day-by-day itineraries and private pricing."
    >
      {categories.length > 0 && (
        <div
          className={styles.filterGroup}
          style={{ marginBottom: 24 }}
          role="group"
          aria-label="Filter featured packages by category"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`${styles.filterPill} ${selectedCategory === "all" ? styles.filterPillActive : ""}`}
          >
            All Categories
          </button>
          {categories.slice(0, 6).map((cat) => (
            <button
              key={cat.id || cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`${styles.filterPill} ${selectedCategory === cat.slug ? styles.filterPillActive : ""}`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {filteredPackages.length > 0 ? (
        <div ref={gridRef} className={styles.tripleGrid}>
          {filteredPackages.slice(0, 6).map((pkg) => (
            <TiltCard3D key={pkg.id} className="rv-pkg-stagger rv-pkg-item">
              <article className={styles.pkgCard} style={{ height: "100%" }}>
                <div className={styles.pkgThumbWrap}>
                  <img
                    src={resolveImageUrl(pkg.cover_image) || PACKAGE_FALLBACK_IMAGE}
                    alt={pkg.title}
                    className={styles.pkgThumb}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                    }}
                  />
                  <div className={styles.pkgThumbOverlay} />
                  <span className={styles.pkgDuration}>
                    {pkg.duration_days}D / {pkg.duration_nights}N
                  </span>
                </div>

                <div className={styles.pkgBody}>
                  <span className={pkg.is_trending ? styles.accentBadgeCoral : styles.accentBadgeTeal}>
                    {pkg.destination_name || (pkg.is_trending ? "Trending Escape" : "Featured Preview")}
                  </span>
                  <h3 className={styles.cardTitle}>{pkg.title}</h3>
                  {pkg.summary && <p className={styles.cardText}>{pkg.summary}</p>}
                  {pkg.highlights?.length > 0 && (
                    <ul className={styles.pkgHighlights}>
                      {pkg.highlights.slice(0, 3).map((hl, idx) => (
                        <li key={idx}>{hl}</li>
                      ))}
                    </ul>
                  )}

                  <div className={styles.pkgActionsRow}>
                    <button
                      type="button"
                      className={styles.routeLink}
                      style={{ marginTop: 0 }}
                      onClick={() => goProtected(`/packages/${pkg.slug}`)}
                    >
                      View Details &rarr;
                    </button>
                    <button
                      type="button"
                      className={styles.pkgActionBtn}
                      onClick={() => goProtected(`/packages/${pkg.slug}?book=true`)}
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </article>
            </TiltCard3D>
          ))}
        </div>
      ) : (
        <div className={styles.emptyNotice}>
          {loading
            ? "Loading published package previews..."
            : "No published packages matched this category yet. View all categories above."}
        </div>
      )}

      {/* Glowing AI Concierge Pavilion with Live AI Text Guide + Web Speech Voice Agent */}
      <div id="ai-travel-guide" className={styles.aiPavilion} style={{ scrollMarginTop: "88px" }}>
        <div className={styles.aiOrbitRing1} aria-hidden="true" />
        <div className={styles.aiOrbitRing2} aria-hidden="true" />
        <span className={styles.aiParticle} style={{ top: "18%", left: "10%" }} aria-hidden="true" />
        <span className={styles.aiParticle} style={{ bottom: "20%", left: "44%", animationDelay: "1.2s" }} aria-hidden="true" />
        <span className={styles.aiParticle} style={{ top: "30%", right: "18%", animationDelay: "2.1s" }} aria-hidden="true" />

        <div className={styles.aiGrid}>
          {/* Existing AI Travel Guide Text Chat */}
          <div className={styles.aiBox}>
            <div className={styles.aiBoxBody}>
              <span className={styles.accentBadgeTeal}>
                AI Travel Guide
              </span>
              <h3 className={styles.cardTitle}>
                Instant AI Trip Recommendations
              </h3>
              <p className={styles.cardText}>
                Ask about destinations, trip lengths, or holiday styles to preview curated Roamy Vibes matches powered by our AI backend.
              </p>

              <div className={styles.filterGroup} style={{ marginBottom: 14 }}>
                {AI_STARTER_PROMPTS.map((chip) => {
                  const isActiveChip = aiQuery.trim().toLowerCase() === chip.toLowerCase();
                  return (
                    <button
                      key={chip}
                      type="button"
                      className={`${styles.filterPill} ${styles.aiPromptChip} ${isActiveChip ? styles.aiPromptChipActive : ""}`}
                      onClick={() => {
                        setAiQuery(chip);
                        runAiChat(chip);
                      }}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.aiBoxFooter}>
              <form
                className={styles.aiPromptRow}
                onSubmit={(e) => {
                  e.preventDefault();
                  runAiChat(aiQuery);
                }}
              >
                <input
                  type="text"
                  className={styles.aiInput}
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="e.g., 7 days honeymoon or Kerala holiday"
                  aria-label="Ask AI Travel Guide"
                />
                <button type="submit" className={styles.btnPrimary} disabled={aiBusy}>
                  {aiBusy ? "..." : "Ask AI"}
                </button>
              </form>

              {aiReply && (
                <div className={styles.aiReplyBox}>
                  <p style={{ margin: "0 0 8px" }}>{aiReply.reply}</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {aiReply.packages?.slice(0, 3).map((pkg) => (
                      <button
                        key={pkg.id}
                        type="button"
                        className={styles.filterPill}
                        style={{ color: "var(--rv-text-primary)", borderColor: "var(--rv-border-strong)" }}
                        onClick={() => goProtected(`/packages/${pkg.slug}`)}
                      >
                        {pkg.title} (Login for Itinerary)
                      </button>
                    ))}
                    {aiReply.handoff && (
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        style={{ padding: "7px 14px", fontSize: "0.82rem" }}
                        onClick={() => {
                          if (aiQuery) onSelectDestinationName?.(aiQuery);
                          scrollToSection("contact", 78);
                        }}
                      >
                        Connect With Human Specialist &darr;
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Aminoid Voice Concierge */}
          <div className={styles.aiBox}>
            <div className={styles.aiBoxBody}>
              <div className={styles.voiceTopRow}>
                <span className={styles.voiceChampagneBadge}>
                  AI Voice Concierge
                </span>
                <span className={styles.voiceLivePill} aria-live="polite">
                  <span className={styles.voiceLiveDot} aria-hidden="true" />
                  <span>Live 24/7</span>
                </span>
              </div>

              <h3 className={styles.cardTitle}>
                Aminoid Voice Concierge
              </h3>
              <p className={styles.cardText} style={{ lineHeight: 1.55, marginBottom: 18 }}>
                Talk naturally to plan your dream trip. Get instant destination ideas, custom itineraries, and best package matches in seconds.
              </p>

              <div className={styles.voiceStageBox}>
                <div className={styles.voiceMicWrap}>
                  <span className={styles.voiceRippleRing} aria-hidden="true" />
                  <span className={`${styles.voiceRippleRing} ${styles.voiceRippleRingDelay}`} aria-hidden="true" />
                  <button
                    ref={micBtnRef}
                    type="button"
                    className={`${styles.voiceStageMicBtn} ${isListening ? styles.voiceStageMicBtnListening : ""}`}
                    onClick={handleVoiceMicClick}
                    aria-pressed={isAuthenticated ? isListening : undefined}
                    aria-label={isListening ? "Listening, tap to end voice session" : "Tap to Start Talking with Aminoid Voice Concierge"}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" />
                    </svg>
                  </button>
                </div>

                <div className={styles.voiceStageText}>
                  <strong className={styles.voiceStageLabel}>
                    {isListening ? "Listening… Tap to end" : "Tap to Start Talking"}
                  </strong>
                  <span className={styles.voiceStageHelper}>
                    Speak naturally with Aminoid AI
                  </span>
                </div>

                <div
                  className={`${styles.voiceEqBars} ${isListening ? styles.voiceEqBarsActive : ""}`}
                  aria-hidden="true"
                >
                  <span className={styles.voiceEqBar} />
                  <span className={styles.voiceEqBar} />
                  <span className={styles.voiceEqBar} />
                  <span className={styles.voiceEqBar} />
                  <span className={styles.voiceEqBar} />
                </div>
              </div>
            </div>

            <div className={styles.voiceFooterRow}>
              <span className={styles.voiceTrustMeta}>
                24/7 Available · Instant Replies · Zero Wait Time
              </span>
              <button
                type="button"
                className={styles.voiceCallbackLink}
                onClick={() => scrollToSection("contact", 78)}
              >
                <span>Request Callback</span>
                <span className={styles.voiceCallbackArrow} aria-hidden="true">&darr;</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {showVoiceLoginModal && (
        <div
          className={styles.voiceLoginOverlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="aminoid-login-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowVoiceLoginModal(false);
              micBtnRef.current?.focus();
            }
          }}
        >
          <div className={styles.voiceLoginModal}>
            <div className={styles.voiceLoginBadge} aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" />
              </svg>
            </div>
            <h4 id="aminoid-login-title" className={styles.voiceLoginTitle}>
              Sign in to Talk with Aminoid
            </h4>
            <p className={styles.voiceLoginText}>
              Log in to start a personalized voice trip planning session and save your itinerary ideas.
            </p>
            <div className={styles.voiceLoginActions}>
              <button
                ref={loginModalPrimaryRef}
                type="button"
                className={styles.voiceLoginPrimary}
                onClick={() => {
                  setShowVoiceLoginModal(false);
                  saveReturnScrollForLogin();
                  navigate("/login", { state: { from: "/#ai-travel-guide" } });
                }}
              >
                Continue to Login
              </button>
              <button
                type="button"
                className={styles.voiceLoginSecondary}
                onClick={() => {
                  setShowVoiceLoginModal(false);
                  micBtnRef.current?.focus();
                }}
              >
                Maybe later
              </button>
            </div>
          </div>
        </div>
      )}
    </AnimatedSection>
  );
}
