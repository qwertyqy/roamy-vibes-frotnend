import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PerfectHolidayWizard from "../../components/forms/PerfectHolidayWizard";
import EnquiryForm from "../../components/forms/EnquiryForm";
import PackageCard from "../../components/common/PackageCard";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import useApi from "../../hooks/useApi";
import { packageCounts, searchPackages } from "../../services/package.service";
import { getPublicDepartures } from "../../services/departure.service";
import PopularPackages from "../../components/popular/PopularPackages";
import DepartureCard from "../GroupTours/DepartureCard";
import RequestAnotherDateModal from "../GroupTours/RequestAnotherDateModal";
import { groupToursTranslations } from "../../locales/groupTours";
import { useNavigate } from "react-router-dom";
import heroStyles from "./HomeHero.module.css";
import gtStyles from "./HomeGroupTours.module.css";
import trendStyles from "./HomeTrendingTours.module.css";
import enquiryStyles from "./HomeEnquirySection.module.css";
import homeStyles from "./HomePolish.module.css";
import {
  HeroTravelBackdrop,
  RouteTransitionTrack,
  WizardRouteRibbon,
} from "./HomeTravelMotion";

const AUDIENCES = [
  { label: "Family", value: "family", icon: "👨‍👩‍👧‍👦", subtitle: "Comfort & All-Inclusive Resorts", badge: "Popular" },
  { label: "Friends", value: "friends", icon: "👥", subtitle: "Shared Villas & Group Thrills", badge: "Trending" },
  { label: "Couples", value: "couple", icon: "💑", subtitle: "Romantic Escapes & Privacy", badge: "Romantic" },
  { label: "Adventure", value: "friends", icon: "🧗", subtitle: "Treks, Safaris & Expeditions", badge: "Expeditions" },
];
const LABELS = { domestic: "India Tour Packages", international: "International Tour Packages", honeymoon: "Honeymoon Packages", group: "Group Tours", educational: "Educational Tours", wedding: "Wedding Packages" };

export default function Home() {
  const nav = useNavigate();
  const [traveller, setTraveller] = useState("");
  const [requestDateDep, setRequestDateDep] = useState(null);
  const counts = useApi(() => packageCounts(), []);
  const trending = useApi(() => searchPackages({ trending: true, page_size: 6 }), []);
  const departures = useApi(() => getPublicDepartures({ page_size: 6, sort: "date" }), []);

  const [revealed, setRevealed] = useState(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const initial = Boolean(reduced || typeof IntersectionObserver === "undefined");
    return {
      wizard: initial,
      packages: initial,
      groupTours: initial,
      trending: initial,
      enquiry: initial,
    };
  });

  const sectionRefs = useRef({});
  const setSectionRef = (key) => (el) => {
    if (el) sectionRefs.current[key] = el;
  };

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const key = entry.target.getAttribute("data-section-key");
          if (key) {
            setRevealed((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "80px 0px 80px 0px" }
    );

    Object.entries(sectionRefs.current).forEach(([key, el]) => {
      if (el) {
        el.setAttribute("data-section-key", key);
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, []);

  const revealClass = (key) =>
    `${homeStyles.revealBlock} ${revealed[key] ? homeStyles.revealVisible : ""}`;

  return (
    <>
      {/* ── PHASE 4A + 4H: ROAMY VIBES LUXURY HERO SECTION ── */}
      <section className={heroStyles.heroSection}>
        <HeroTravelBackdrop />
        {/* Ambient atmospheric backdrop elements */}
        <div className={heroStyles.ambientGlowTop} aria-hidden="true" />
        <div className={heroStyles.ambientGlowBottom} aria-hidden="true" />
        <div className={heroStyles.compassBgRing} aria-hidden="true">
          <div className={heroStyles.compassBgInner} />
          <div className={heroStyles.compassBgAxis} />
        </div>

        <div className={heroStyles.heroContainer}>
          {/* Brand & Experience Pill Badge */}
          <div className={heroStyles.brandBadge}>
            <span className={heroStyles.badgeStar}>✦</span>
            <span>Roamy Vibes • Bespoke Travel Experiences</span>
          </div>

          {/* Luxury Main Heading */}
          <h1 className={heroStyles.heroTitle}>
            Your Perfect Holiday, <span className={heroStyles.titleAccent}>Planned in Minutes.</span>
          </h1>

          {/* Subtitle */}
          <p className={heroStyles.heroSubtitle}>
            Answer six simple questions and unlock handpicked packages with 100% transparent pricing, guaranteed departures, and tailor-made itineraries.
          </p>

          {/* Primary & Secondary Call to Actions */}
          <div className={heroStyles.heroCtaGroup}>
            <button
              type="button"
              className={heroStyles.ctaPrimary}
              onClick={() => document.getElementById("wizard")?.scrollIntoView({ behavior: "smooth" })}
              aria-label="Start Holiday Planner"
            >
              <span>Start Holiday Planner</span>
              <span className={heroStyles.ctaArrow}>&rarr;</span>
            </button>
            <button
              type="button"
              className={heroStyles.ctaSecondary}
              onClick={() => nav("/packages")}
              aria-label="Explore All Packages"
            >
              <span>Explore Packages</span>
              <span>✨</span>
            </button>
          </div>

          {/* Audience Quick-Start Cards */}
          <div className={heroStyles.audienceSection}>
            <div className={heroStyles.audienceHeader}>
              <div className={heroStyles.audienceLine} aria-hidden="true" />
              <span className={heroStyles.audiencePrompt}>Who is travelling with you?</span>
              <div className={heroStyles.audienceLine} aria-hidden="true" />
            </div>

            <div className={heroStyles.audienceGrid} role="group" aria-label="Audience Quick Select">
              {AUDIENCES.map((a) => {
                const isSelected = traveller === a.value;
                return (
                  <button
                    key={a.label}
                    type="button"
                    className={`${heroStyles.audienceCard} ${isSelected ? heroStyles.audienceCardActive : ""}`}
                    onClick={() => {
                      setTraveller(a.value);
                      document.getElementById("wizard")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    aria-label={`Select ${a.label} trip - ${a.subtitle}`}
                  >
                    <div className={heroStyles.cardTopRow}>
                      <div className={heroStyles.cardIconBox} aria-hidden="true">
                        {a.icon}
                      </div>
                      <span className={heroStyles.cardBadge}>{a.badge}</span>
                    </div>
                    <h3 className={heroStyles.cardTitle}>{a.label}</h3>
                    <p className={heroStyles.cardSubtitle}>{a.subtitle}</p>
                    <div className={heroStyles.cardFooter}>
                      <span>{isSelected ? "Selected ✓" : "Plan Trip"}</span>
                      <span className={heroStyles.cardAction} aria-hidden="true">&rarr;</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Trust Authority Metrics Bar */}
          <div className={heroStyles.trustBar} aria-label="Key Travel Guarantee Metrics">
            <div className={heroStyles.trustItem}>
              <div className={heroStyles.trustIcon} aria-hidden="true">🗺️</div>
              <div className={heroStyles.trustTextGroup}>
                <span className={heroStyles.trustValue}>500+</span>
                <span className={heroStyles.trustLabel}>Handpicked Packages</span>
              </div>
            </div>
            <div className={heroStyles.trustDivider} aria-hidden="true" />
            <div className={heroStyles.trustItem}>
              <div className={heroStyles.trustIcon} aria-hidden="true">💎</div>
              <div className={heroStyles.trustTextGroup}>
                <span className={heroStyles.trustValue}>100%</span>
                <span className={heroStyles.trustLabel}>Transparent Pricing</span>
              </div>
            </div>
            <div className={heroStyles.trustDivider} aria-hidden="true" />
            <div className={heroStyles.trustItem}>
              <div className={heroStyles.trustIcon} aria-hidden="true">⭐</div>
              <div className={heroStyles.trustTextGroup}>
                <span className={heroStyles.trustValue}>4.9 / 5.0</span>
                <span className={heroStyles.trustLabel}>Guest Satisfaction</span>
              </div>
            </div>
            <div className={heroStyles.trustDivider} aria-hidden="true" />
            <div className={heroStyles.trustItem}>
              <div className={heroStyles.trustIcon} aria-hidden="true">🛡️</div>
              <div className={heroStyles.trustTextGroup}>
                <span className={heroStyles.trustValue}>24/7</span>
                <span className={heroStyles.trustLabel}>On-Tour Concierge</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PREMIUM HOLIDAY PLANNER WIZARD (Phase 4B + 4H Requirement) */}
      <section className={homeStyles.wizardSection} id="wizard" ref={setSectionRef("wizard")}>
        <div className={`container ${revealClass("wizard")}`}>
          <WizardRouteRibbon visible={revealed.wizard} />
          <PerfectHolidayWizard key={traveller} initialTraveller={traveller} />
        </div>
      </section>

      {/* 3. PREMIUM POPULAR PACKAGES (Phase 4C + 4H Requirement) */}
      <section
        className={homeStyles.packagesSection}
        id="popular-packages"
        ref={setSectionRef("packages")}
      >
        <div className={`container ${revealClass("packages")}`}>
          <PopularPackages />
        </div>
      </section>

      {/* A. Phase 4I Scenic Car Transition After Popular Packages */}
      <RouteTransitionTrack variant="car" />

      {/* 4. PREMIUM GROUP TOURS SECTION (Phase GT5, 4D & 4H Requirement) */}
      <section className={gtStyles.sectionWrapper} ref={setSectionRef("groupTours")}>
        <div className={`container ${revealClass("groupTours")}`}>
          <div className={gtStyles.sectionHeader}>
            <div className={gtStyles.headerTextGroup}>
              <div className={gtStyles.sectionBadge}>
                <span>✦</span>
                <span>Group Travel Experiences</span>
              </div>
              <h2 className={gtStyles.sectionTitle}>
                Explore Our <span className={gtStyles.titleAccent}>Exclusive Group Tours</span>
              </h2>
              <p className={gtStyles.sectionSubtitle}>
                Handcrafted fixed departures with guaranteed dates, certified local tour leaders, transparent seat availability, and VIP group inclusions.
              </p>
            </div>
            <div className={gtStyles.headerAction}>
              <Link to="/group-tours" className={gtStyles.exploreAllBtn}>
                <span>Explore All Group Tours</span>
                <span className={gtStyles.arrowIcon}>&rarr;</span>
              </Link>
            </div>
          </div>

          {departures.loading ? (
            <Loader />
          ) : departures.data?.items?.length > 0 ? (
            <div className={gtStyles.grid}>
              {departures.data.items.slice(0, 6).map((dep) => (
                <DepartureCard
                  key={dep.id}
                  departure={dep}
                  t={groupToursTranslations.en}
                  onViewDetails={() => nav(`/packages/${dep.package?.slug}?departure=${dep.id}`)}
                  onReserve={() => nav(`/packages/${dep.package?.slug}?departure=${dep.id}&book=true`)}
                  onWaitlist={() => nav("/group-tours")}
                  onEnquire={(d) => setRequestDateDep(d || dep)}
                />
              ))}
            </div>
          ) : (
            <p className="muted" style={{ textAlign: "center", padding: "32px 0" }}>Upcoming group tours will be announced soon.</p>
          )}
        </div>
      </section>

      {/* B. Phase 4I Scenic Tourist Bus Transition After Group Tours */}
      <RouteTransitionTrack variant="bus" />

      {/* 5. PREMIUM TRENDING TOURS SECTION (Phase 4E + 4H Requirement) */}
      <section className={trendStyles.sectionWrapper} ref={setSectionRef("trending")}>
        <div className={`container ${revealClass("trending")}`}>
          <div className={trendStyles.sectionHeader}>
            <div className={trendStyles.headerTextGroup}>
              <div className={trendStyles.sectionBadge}>
                <span>✦</span>
                <span>Trending Destinations</span>
              </div>
              <h2 className={trendStyles.sectionTitle}>
                Discover Journeys <span className={trendStyles.titleAccent}>Worth Experiencing</span>
              </h2>
              <p className={trendStyles.sectionSubtitle}>
                Bespoke itineraries, viral travel getaways, and top-rated escapes curated by our travel concierges.
              </p>
            </div>
            <div className={trendStyles.headerAction}>
              <Link to="/packages" className={trendStyles.exploreAllBtn}>
                <span>Explore All Packages</span>
                <span className={trendStyles.arrowIcon}>&rarr;</span>
              </Link>
            </div>
          </div>

          {trending.loading ? (
            <Loader />
          ) : trending.data?.items?.length > 0 ? (
            <div className={trendStyles.grid}>
              {trending.data.items.map((p) => (
                <PackageCard key={p.id} pkg={p} />
              ))}
            </div>
          ) : (
            <p className="muted" style={{ textAlign: "center", padding: "32px 0" }}>
              Explore our diverse collections in the packages directory.
            </p>
          )}
        </div>
      </section>

      {/* C. Phase 4I Scenic Motorcycle Transition After Trending Tours */}
      <RouteTransitionTrack variant="motorcycle" />

      {/* ── PHASE 4F: ROAMY VIBES LUXURY CONSULTATION & ENQUIRY SECTION ── */}
      <section
        className={enquiryStyles.sectionWrapper}
        id="enquiry-section"
        ref={setSectionRef("enquiry")}
      >
        <div className={enquiryStyles.bgGlowLeft} aria-hidden="true" />
        <div className={enquiryStyles.bgGlowRight} aria-hidden="true" />

        <div className={`container ${revealClass("enquiry")}`}>
          <div className={enquiryStyles.consultationGrid}>
            {/* Left Column: Editorial, Badge, Heading, Highlights & Direct Help */}
            <div className={enquiryStyles.leftCol}>
              <div className={enquiryStyles.badge}>
                <span className={enquiryStyles.badgeIcon}>✦</span>
                <span>Personalized Travel Consultation</span>
              </div>

              <h2 className={enquiryStyles.mainHeading}>
                Let's Design Your Next <span className={enquiryStyles.headingAccent}>Extraordinary Journey</span>
              </h2>

              <p className={enquiryStyles.subtitle}>
                Share your travel dreams with us. Our luxury travel consultants will curate a bespoke, end-to-end itinerary tailored to your preferred style, pace, and aspirations.
              </p>

              {/* 4 Travel Consultation Highlights */}
              <div className={enquiryStyles.highlightsGrid}>
                <div className={enquiryStyles.highlightCard}>
                  <div className={enquiryStyles.highlightHeader}>
                    <div className={enquiryStyles.highlightIconBox}>🗺️</div>
                    <h3 className={enquiryStyles.highlightTitle}>Tailored Itineraries</h3>
                  </div>
                  <p className={enquiryStyles.highlightDesc}>
                    Custom-crafted routes designed exclusively around your rhythm, interests, and preferences.
                  </p>
                </div>

                <div className={enquiryStyles.highlightCard}>
                  <div className={enquiryStyles.highlightHeader}>
                    <div className={enquiryStyles.highlightIconBox}>💎</div>
                    <h3 className={enquiryStyles.highlightTitle}>Transparent Pricing</h3>
                  </div>
                  <p className={enquiryStyles.highlightDesc}>
                    Best rates guaranteed, verified handpicked stays, and complete clarity with zero hidden charges.
                  </p>
                </div>

                <div className={enquiryStyles.highlightCard}>
                  <div className={enquiryStyles.highlightHeader}>
                    <div className={enquiryStyles.highlightIconBox}>🧭</div>
                    <h3 className={enquiryStyles.highlightTitle}>Expert Travel Concierge</h3>
                  </div>
                  <p className={enquiryStyles.highlightDesc}>
                    Dedicated holiday advisors with deep regional destination knowledge at your service.
                  </p>
                </div>

                <div className={enquiryStyles.highlightCard}>
                  <div className={enquiryStyles.highlightHeader}>
                    <div className={enquiryStyles.highlightIconBox}>🛡️</div>
                    <h3 className={enquiryStyles.highlightTitle}>24/7 Journey Support</h3>
                  </div>
                  <p className={enquiryStyles.highlightDesc}>
                    Continuous on-tour assistance ensuring your holiday is effortless, relaxing, and memorable.
                  </p>
                </div>
              </div>

              {/* Direct Travel Desk Assistance */}
              <div className={enquiryStyles.contactSupportCard}>
                <div className={enquiryStyles.supportInfo}>
                  <h4 className={enquiryStyles.supportTitle}>Need immediate assistance?</h4>
                  <p className={enquiryStyles.supportText}>Speak directly with our senior destination designers.</p>
                </div>
                <Link to="/contact" className={enquiryStyles.supportLink}>
                  <span>Contact Travel Desk</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Luxury Elevated Enquiry Form Card */}
            <div className={enquiryStyles.rightCol}>
              <div className={enquiryStyles.formCard}>
                <div className={enquiryStyles.formCardTopBar} />
                <div className={enquiryStyles.formCardHeader}>
                  <span className={enquiryStyles.formCardBadge}>✦ Complimentary Itinerary Quote</span>
                  <h3 className={enquiryStyles.formCardTitle}>Plan Your Dream Vacation</h3>
                  <p className={enquiryStyles.formCardDesc}>
                    Fill in your preferences and receive an expert-curated proposal within 24 hours.
                  </p>
                </div>
                <EnquiryForm source="HOME_CONSULTATION" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {requestDateDep && (
        <RequestAnotherDateModal
          departure={requestDateDep}
          onClose={() => setRequestDateDep(null)}
        />
      )}
    </>
  );
}
