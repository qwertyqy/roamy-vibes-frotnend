import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AnimatedSection from "../../../components/landing/AnimatedSection";
import TiltCard3D from "../../../components/landing/TiltCard3D";
import { WHATSAPP_NUMBER } from "../../../config/api";
import { createLead } from "../../../services/lead.service";
import { PACKAGE_FALLBACK_IMAGE, resolveImageUrl } from "../../../utils/helper";
import { saveReturnScrollForLogin } from "../../../utils/scrollRestore";
import styles from "../LandingPageFoundation.module.css";

const STORY_PILLARS = [
  {
    tag: "AI Planning",
    title: "AI-Powered Travel Planning",
    description:
      "Match destinations, duration, and experiences rapidly using our conversational travel assistant.",
    icon: "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 5v5l4 2",
  },
  {
    tag: "Tailored",
    title: "Custom Trips",
    description:
      "Flexible private itineraries built around your preferred pace, comfort tier, and dates.",
    icon: "M3 12h18M12 3l9 9-9 9",
  },
  {
    tag: "Romance",
    title: "Honeymoon Journeys",
    description:
      "Intimate island, mountain, and scenic escapes designed carefully for couples.",
    icon: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z",
  },
  {
    tag: "Togetherness",
    title: "Family Vacations",
    description:
      "Multi-generational holidays balancing comfort, safety, and unforgettable experiences.",
    icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  },
  {
    tag: "Community",
    title: "Group Departures",
    description:
      "Scheduled fixed-departure tours with dedicated departure cities and curated tour leaders.",
    icon: "M3 4h18v16H3zM16 2v4M8 2v4M3 10h18",
  },
  {
    tag: "Support",
    title: "Travel Assistance",
    description:
      "Human specialists guide you from initial consultation through portal booking and trip execution.",
    icon: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  },
];

export default function CompanyAndCtaSection({
  metrics,
  metricsRef,
  storyImage = "",
  prefilledDestination = "",
}) {
  const navigate = useNavigate();
  const [leadForm, setLeadForm] = useState({ name: "", mobile: "", destination: "" });
  const [leadBusy, setLeadBusy] = useState(false);
  const [leadSent, setLeadSent] = useState(false);
  const [leadError, setLeadError] = useState("");

  const waDigits = (WHATSAPP_NUMBER || "").replace(/\D/g, "");
  const resolvedStoryImg = resolveImageUrl(storyImage) || PACKAGE_FALLBACK_IMAGE;

  const handleLeadSubmit = async (e) => {
    e.preventDefault();
    setLeadError("");
    if (leadForm.name.trim().length < 2 || leadForm.mobile.replace(/\D/g, "").length < 7) {
      setLeadError("Please enter your name and valid phone number.");
      return;
    }
    setLeadBusy(true);
    try {
      await createLead({
        name: leadForm.name.trim(),
        mobile: leadForm.mobile.trim(),
        destination:
          leadForm.destination.trim() || prefilledDestination || "General Enquiry",
        source: "LANDING_PAGE",
        consent: true,
      });
      setLeadSent(true);
      setLeadForm({ name: "", mobile: "", destination: "" });
    } catch {
      setLeadError("Could not submit enquiry right now. Please try again shortly.");
    } finally {
      setLeadBusy(false);
    }
  };

  return (
    <>
      <AnimatedSection
        id="company"
        variant="light"
        animation="up"
        centered
        eyebrow="About Roamy Vibes"
        title="Crafted Around Every Chapter of Your Journey"
        subtitle="Built on live platform operations—combining AI planning agility with transparent specialist support."
      >
        {/* Verified Live Platform Counters */}
        <div ref={metricsRef} className={styles.metricsStrip}>
          <div className={`${styles.metricTile} rv-metric-tile`}>
            <div className={`${styles.metricNum} rv-count-up`} data-target={metrics.published_destinations_count}>
              {metrics.published_destinations_count}
            </div>
            <div className={styles.metricLabel}>Published Destinations</div>
          </div>
          <div className={`${styles.metricTile} rv-metric-tile`}>
            <div className={`${styles.metricNum} rv-count-up`} data-target={metrics.published_packages_count}>
              {metrics.published_packages_count}
            </div>
            <div className={styles.metricLabel}>Curated Holiday Packages</div>
          </div>
          <div className={`${styles.metricTile} rv-metric-tile`}>
            <div className={`${styles.metricNum} rv-count-up`} data-target={metrics.upcoming_group_tours_count}>
              {metrics.upcoming_group_tours_count}
            </div>
            <div className={styles.metricLabel}>Upcoming Group Departures</div>
          </div>
        </div>

        {/* Editorial Story Block */}
        <div className={styles.storyGrid}>
          <div className={styles.storyMediaWrap}>
            <img
              src={resolvedStoryImg}
              alt="Roamy Vibes curated travel destination"
              className={styles.storyImg}
              loading="lazy"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
              }}
            />
          </div>
          <div>
            <span className={styles.accentBadgeGold}>Our Travel Philosophy</span>
            <h3 className={styles.cardTitle} style={{ fontSize: "1.55rem" }}>
              Where Smart Technology Meets Human Travel Care
            </h3>
            <p className={styles.cardText}>
              Whether you are discovering your next destination through interactive 3D visuals,
              brainstorming routes with our AI Travel Guide, or booking a fixed-departure group
              escape, Roamy Vibes keeps detailed itineraries and private pricing safely inside your
              protected Customer Portal.
            </p>
          </div>
        </div>

        {/* 6 Story Service Pillars */}
        <div className={styles.tripleGrid}>
          {STORY_PILLARS.map((pillar, idx) => (
            <TiltCard3D key={pillar.title} className="rv-pillar-stagger" maxTilt={4}>
              <article className={styles.glassCard} style={{ textAlign: "left", height: "100%" }}>
                <div
                  className={styles.floatIconTile}
                  style={{ animationDelay: `${idx * 0.4}s` }}
                  aria-hidden="true"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                    <path d={pillar.icon} />
                  </svg>
                </div>
                <span className={styles.accentBadgeTeal}>{pillar.tag}</span>
                <h3 className={styles.cardTitle}>{pillar.title}</h3>
                <p className={styles.cardText} style={{ marginBottom: 0 }}>
                  {pillar.description}
                </p>
              </article>
            </TiltCard3D>
          ))}
        </div>
      </AnimatedSection>

      <AnimatedSection
        id="contact"
        variant="sand"
        animation="fade"
        eyebrow="Start Your Journey"
        title="Connect With Roamy Vibes Travel Planners"
        subtitle="Share your trip idea for a personal callback, or sign in to continue into the separate Customer Portal."
      >
        <div className={styles.ctaBanner}>
          <div>
            <h3 className={styles.ctaBannerTitle}>Ready for Your Next Escape?</h3>
            <p className={styles.ctaBannerDesc}>
              Leave your details for an expert callback, or sign in to access detailed day-by-day
              itineraries, transparent quotes, and bookings inside your protected Customer Portal.
            </p>
            <div className={styles.heroCtaRow} style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => {
                  saveReturnScrollForLogin();
                  navigate("/login");
                }}
              >
                Sign In to Portal
              </button>
              <button type="button" className={styles.btnSecondary} onClick={() => navigate("/register")}>
                Create Account
              </button>
              {waDigits && (
                <a
                  href={`https://wa.me/${waDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.btnSecondary}
                >
                  WhatsApp Concierge
                </a>
              )}
            </div>
            <div style={{ marginTop: 14 }}>
              <Link to="/contact" style={{ color: "var(--rv-teal)", fontSize: "0.86rem", fontWeight: 500 }}>
                View Contact &amp; Office Information &rarr;
              </Link>
            </div>
          </div>

          <form className={styles.leadForm} onSubmit={handleLeadSubmit}>
            <h4 style={{ margin: "0 0 4px", color: "var(--rv-text-primary)" }}>Request a Quick Callback</h4>
            {leadSent && (
              <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--badge-success-bg, rgba(16,185,129,0.2))", color: "var(--badge-success-text, #A7F3D0)", fontSize: "0.86rem" }}>
                Thank you! Our travel team has received your enquiry.
              </div>
            )}
            {leadError && (
              <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--badge-high-bg, rgba(239,68,68,0.22))", color: "var(--badge-high-text, #FECACA)", fontSize: "0.86rem" }}>
                {leadError}
              </div>
            )}
            <input
              type="text"
              className={styles.leadInput}
              placeholder="Your Full Name *"
              value={leadForm.name}
              onChange={(e) => setLeadForm((s) => ({ ...s, name: e.target.value }))}
              required
            />
            <input
              type="tel"
              className={styles.leadInput}
              placeholder="Phone / WhatsApp Number *"
              value={leadForm.mobile}
              onChange={(e) => setLeadForm((s) => ({ ...s, mobile: e.target.value }))}
              required
            />
            <input
              type="text"
              className={styles.leadInput}
              placeholder={
                prefilledDestination
                  ? `Destination (default: ${prefilledDestination})`
                  : "Preferred Destination (optional)"
              }
              value={leadForm.destination}
              onChange={(e) => setLeadForm((s) => ({ ...s, destination: e.target.value }))}
            />
            <button type="submit" className={styles.btnPrimary} disabled={leadBusy}>
              {leadBusy ? "Submitting..." : "Request Callback"}
            </button>
          </form>
        </div>
      </AnimatedSection>
    </>
  );
}
