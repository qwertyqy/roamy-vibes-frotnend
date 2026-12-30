import { useState } from "react";
import { Link } from "react-router-dom";
import EnquiryForm from "../../components/forms/EnquiryForm";
import { WHATSAPP_NUMBER } from "../../config/api";
import {
  AWARDS_DATA,
  BLOGS_DATA,
  CAREERS_DATA,
  COMPANY_IMAGES,
  COMPANY_TABS,
  FAQS_DATA,
  HISTORY_MILESTONES,
  MEDIA_DATA,
  TESTIMONIALS_DATA,
} from "../../data/companyContent";
import { DEFAULT_FALLBACK_IMAGE, whatsappLink } from "../../utils/helper";
import styles from "./Company.module.css";
import contactStyles from "./Contact.module.css";

const COMPANY_SECTIONS = [
  "About Us",
  "History",
  "Awards and Achievements",
  "Media",
  "Testimonials",
  "Careers",
  "Blogs",
  "FAQs",
];

const OPERATIONAL_STRENGTHS = [
  {
    icon: "✨",
    title: "AI Planning + Human Advisors",
    desc: "Discover and compare journeys in seconds with our AI travel planner, supported end-to-end by seasoned travel planners.",
  },
  {
    icon: "🗓️",
    title: "Guaranteed Group Departures",
    desc: "Fixed-date departures across India and international destinations with live seat counts and complimentary 24-hour holds.",
  },
  {
    icon: "💎",
    title: "100% Transparent Pricing",
    desc: "Clear per-person fares, early-bird privileges, and itemized GST, TCS, and advance deposit breakdowns with no hidden fees.",
  },
  {
    icon: "🧭",
    title: "Verified Tour Leaders & Support",
    desc: "Multilingual tour leaders on scheduled group departures and dedicated on-trip support from customisation through return.",
  },
];

export function About() {
  const [activeTab, setActiveTab] = useState("about");
  const [openFaq, setOpenFaq] = useState(0);

  const whatsappUrl = WHATSAPP_NUMBER
    ? whatsappLink(
        WHATSAPP_NUMBER,
        "Hi Roamy Vibes! I would like to connect with a travel advisor to plan my holiday."
      )
    : null;

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.container}>
        {/* ── A. COMPANY HERO SECTION ───────────────────────────────── */}
        <section
          className={styles.heroSection}
          style={{
            backgroundImage: `linear-gradient(135deg, rgba(11, 48, 73, 0.90) 0%, rgba(14, 158, 173, 0.72) 100%), url(${COMPANY_IMAGES.holidayPackages})`,
          }}
          aria-label="About Roamy Vibes Header"
        >
          <div className={styles.heroGlowLeft} aria-hidden="true" />
          <div className={styles.heroGlowRight} aria-hidden="true" />
          <div className={styles.heroPattern} aria-hidden="true" />

          <div className={styles.heroContent}>
            <div className={styles.heroEyebrow}>
              <span aria-hidden="true">✦</span>
              <span>About Roamy Vibes</span>
            </div>

            <h1 className={styles.heroTitle}>
              About <span className={styles.heroAccent}>Roamy Vibes</span>
            </h1>

            <p className={styles.heroLead}>
              Roamy Vibes combines an AI travel planner with real travel experts. The AI helps you
              discover and compare trips in seconds; our planners handle the details, from
              customisation to payments and on-trip support.
            </p>

            <div className={styles.heroActions}>
              <Link to="/packages" className={styles.heroBtnPrimary}>
                <span>Explore Holiday Packages</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link to="/contact" className={styles.heroBtnSecondary}>
                <span>Contact Our Experts</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ── A2. INTERACTIVE COMPANY DIRECTORY TABS ───────────────── */}
        <nav className={styles.tabsBarWrap} aria-label="Company sections">
          <div className={styles.tabsList} role="tablist" aria-label="Company information tabs">
            {COMPANY_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`company-panel-${tab.id}`}
                  id={`company-tab-${tab.id}`}
                  className={`${styles.tabBtn} ${isSelected ? styles.tabBtnActive : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* ── TAB PANEL: ABOUT US (DEFAULT) ─────────────────────────── */}
        {activeTab === "about" && (
          <div id="company-panel-about" role="tabpanel" aria-labelledby="company-tab-about" className={styles.tabPanel}>
        {/* ── B. ABOUT ROAMY VIBES EDITORIAL SECTION ────────────────── */}
        <section className={styles.sectionBlock} aria-labelledby="about-story-heading">
          <div className={styles.aboutCard}>
            <div>
              <span className={styles.sectionEyebrow}>Who We Are</span>
              <h2 id="about-story-heading" className={styles.sectionHeading}>
                Thoughtful Travel Planning, Built Around You
              </h2>
              <p className={styles.aboutParagraph}>
                Roamy Vibes combines an AI travel planner with real travel experts. Whether you are
                comparing curated domestic retreats, international getaways, or fixed-date group
                departures, our platform lets you explore routes and transparent pricing effortlessly.
              </p>
              <p className={styles.aboutParagraph} style={{ marginBottom: 0 }}>
                Once you narrow down your ideal itinerary, dedicated travel planners step in to
                manage every practical detail — from itinerary customisation and room sharing options
                to secure advance payments and attentive on-trip support.
              </p>

              <div className={styles.aboutWorkflowRow}>
                <div className={styles.aboutStepPill}>
                  <div className={styles.aboutStepLabel}>01 • AI Discovery</div>
                  <div className={styles.aboutStepText}>
                    Discover &amp; compare destinations, durations, and transparent fares in seconds.
                  </div>
                </div>
                <div className={styles.aboutStepPill}>
                  <div className={styles.aboutStepLabel}>02 • Expert Concierge</div>
                  <div className={styles.aboutStepText}>
                    Dedicated planners manage customisation, payments, and on-trip support.
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.aboutImageFrame}>
              <img
                src={COMPANY_IMAGES.whoWeAre}
                alt="Curated travel experience with Roamy Vibes"
                className={styles.aboutImage}
              />
              <div className={styles.aboutImageCaption}>
                Bespoke domestic &amp; international holiday planning with real-time departure care.
              </div>
            </div>
          </div>
        </section>

        {/* ── C. MISSION & VISION ───────────────────────────────────── */}
        <section className={styles.sectionBlock} aria-labelledby="mission-vision-heading">
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionEyebrow}>Purpose &amp; Direction</span>
            <h2 id="mission-vision-heading" className={styles.sectionHeading}>
              Our Mission &amp; Vision
            </h2>
            <p className={styles.sectionSubtext}>
              Delivering clarity at every planning step and peace of mind throughout every journey.
            </p>
          </div>

          <div className={styles.missionVisionGrid}>
            <article className={`${styles.mvCard} ${styles.mvAccentGold}`}>
              <div className={styles.mvBadge}>
                <span aria-hidden="true">🎯</span>
                <span>Our Mission</span>
              </div>
              <h3 className={styles.mvTitle}>Seamless Discovery Backed by Real Experts</h3>
              <p className={styles.mvDesc}>
                To simplify how travellers discover and compare holidays by pairing instant AI trip
                planning with attentive travel advisors who oversee customisation, transparent
                bookings, and reliable on-trip assistance.
              </p>
            </article>

            <article className={`${styles.mvCard} ${styles.mvAccentTeal}`}>
              <div className={styles.mvBadge}>
                <span aria-hidden="true">🌍</span>
                <span>Our Vision</span>
              </div>
              <h3 className={styles.mvTitle}>Trusted Journeys Across Every Horizon</h3>
              <p className={styles.mvDesc}>
                To build a trusted modern travel experience across India and international
                destinations where every traveller enjoys upfront pricing, verified tour
                leadership, and stress-free departure coordination.
              </p>
            </article>
          </div>
        </section>

        {/* ── D. WHY CHOOSE ROAMY VIBES ─────────────────────────────── */}
        <section className={styles.sectionBlock} aria-labelledby="why-roamy-heading">
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionEyebrow}>The Roamy Vibes Advantage</span>
            <h2 id="why-roamy-heading" className={styles.sectionHeading}>
              Why Choose Roamy Vibes
            </h2>
            <p className={styles.sectionSubtext}>
              Every package and group departure is structured around clarity, accountability, and
              attentive guest care.
            </p>
          </div>

          <div className={styles.strengthsGrid}>
            {OPERATIONAL_STRENGTHS.map((item) => (
              <div key={item.title} className={styles.strengthCard}>
                <div className={styles.strengthIcon} aria-hidden="true">
                  {item.icon}
                </div>
                <h3 className={styles.strengthTitle}>{item.title}</h3>
                <p className={styles.strengthDesc}>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── E. TRAVEL EXPERIENCES & COMPANY PILLARS ───────────────── */}
        <section className={styles.sectionBlock} aria-labelledby="company-pillars-heading">
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionEyebrow}>Travel Experiences</span>
            <h2 id="company-pillars-heading" className={styles.sectionHeading}>
              Explore How You Travel With Us
            </h2>
          </div>

          <div className={styles.experiencesGrid}>
            <Link to="/destinations" className={styles.experienceCard}>
              <img
                src={COMPANY_IMAGES.curatedDestinations}
                alt="Curated Destinations"
                className={styles.experienceImg}
              />
              <div className={styles.experienceOverlay} aria-hidden="true" />
              <div className={styles.experienceContent}>
                <span className={styles.experienceTag}>Discover Places</span>
                <h3 className={styles.experienceTitle}>Curated Destinations</h3>
                <span className={styles.experienceLinkText}>Browse India &amp; International →</span>
              </div>
            </Link>

            <Link to="/packages" className={styles.experienceCard}>
              <img
                src={COMPANY_IMAGES.holidayPackages}
                alt="Custom Holiday Packages"
                className={styles.experienceImg}
              />
              <div className={styles.experienceOverlay} aria-hidden="true" />
              <div className={styles.experienceContent}>
                <span className={styles.experienceTag}>Private &amp; Tailored</span>
                <h3 className={styles.experienceTitle}>Holiday Packages</h3>
                <span className={styles.experienceLinkText}>Compare itineraries &amp; quotes →</span>
              </div>
            </Link>

            <Link to="/group-tours" className={styles.experienceCard}>
              <img
                src={COMPANY_IMAGES.groupDepartures}
                alt="Group Tour Departures"
                className={styles.experienceImg}
              />
              <div className={styles.experienceOverlay} aria-hidden="true" />
              <div className={styles.experienceContent}>
                <span className={styles.experienceTag}>Fixed Dates</span>
                <h3 className={styles.experienceTitle}>Group Tour Departures</h3>
                <span className={styles.experienceLinkText}>View live seats &amp; calendar →</span>
              </div>
            </Link>
          </div>
        </section>
          </div>
        )}

        {/* ── TAB PANEL: HISTORY ────────────────────────────────────── */}
        {activeTab === "history" && (
          <section id="company-panel-history" role="tabpanel" aria-labelledby="company-tab-history" className={`${styles.sectionBlock} ${styles.tabPanel}`}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Our Journey</span>
              <h2 className={styles.sectionHeading}>Milestones &amp; Growth</h2>
              <p className={styles.sectionSubtext}>
                From a Chennai-born vision for transparent holidays to AI-assisted trip discovery and pan-India group tours.
              </p>
            </div>
            <div className={styles.timelineList}>
              {HISTORY_MILESTONES.map((m) => (
                <article key={m.year} className={styles.timelineCard}>
                  <div className={styles.timelineYearCol}>
                    <span className={styles.timelineYear}>{m.year}</span>
                    <span className={styles.timelineBadge}>{m.badge}</span>
                  </div>
                  <div className={styles.timelineBody}>
                    <h3 className={styles.timelineTitle}>{m.title}</h3>
                    <p className={styles.timelineDesc}>{m.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── TAB PANEL: AWARDS & ACHIEVEMENTS ──────────────────────── */}
        {activeTab === "awards" && (
          <section id="company-panel-awards" role="tabpanel" aria-labelledby="company-tab-awards" className={`${styles.sectionBlock} ${styles.tabPanel}`}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Recognition &amp; Impact</span>
              <h2 className={styles.sectionHeading}>Awards &amp; Achievements</h2>
              <p className={styles.sectionSubtext}>
                Measured by guest trust, upfront pricing clarity, and dependable on-ground execution.
              </p>
            </div>
            <div className={styles.metricsGrid}>
              {AWARDS_DATA.metrics.map((m) => (
                <div key={m.label} className={styles.metricCard}>
                  <div className={styles.metricValue}>{m.value}</div>
                  <div className={styles.metricLabel}>{m.label}</div>
                  <div className={styles.metricSub}>{m.sub}</div>
                </div>
              ))}
            </div>
            <div className={styles.cardsGrid3}>
              {AWARDS_DATA.highlights.map((a) => (
                <article key={a.title} className={styles.infoCard}>
                  <div className={styles.cardTopMeta}>
                    <span className={styles.cardTag}>{a.issuer}</span>
                    <span className={styles.cardYear}>{a.year}</span>
                  </div>
                  <h3 className={styles.infoCardTitle}>{a.title}</h3>
                  <p className={styles.infoCardDesc}>{a.desc}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── TAB PANEL: MEDIA ──────────────────────────────────────── */}
        {activeTab === "media" && (
          <section id="company-panel-media" role="tabpanel" aria-labelledby="company-tab-media" className={`${styles.sectionBlock} ${styles.tabPanel}`}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Press &amp; Coverage</span>
              <h2 className={styles.sectionHeading}>Roamy Vibes in the Media</h2>
              <p className={styles.sectionSubtext}>
                Stories, product spotlights, and destination insights featuring our team and platform.
              </p>
            </div>
            <div className={styles.cardsGrid3}>
              {MEDIA_DATA.pressItems.map((p) => (
                <article key={p.headline} className={styles.infoCard}>
                  <div className={styles.cardTopMeta}>
                    <span className={styles.cardTag}>{p.tag}</span>
                    <span className={styles.cardYear}>{p.date}</span>
                  </div>
                  <h3 className={styles.infoCardTitle}>{p.headline}</h3>
                  <p className={styles.infoCardDesc}>{p.summary}</p>
                  <div className={styles.pressOutlet}>{p.outlet}</div>
                </article>
              ))}
            </div>
            <div className={styles.mediaContactBox}>
              <div>
                <h3 className={styles.infoCardTitle} style={{ marginBottom: 4 }}>Press &amp; Media Inquiries</h3>
                <p className={styles.infoCardDesc} style={{ margin: 0 }}>
                  For interviews, brand assets, or partnership features, reach our communications desk at{" "}
                  <strong>{MEDIA_DATA.contactEmail}</strong>.
                </p>
              </div>
              <Link to="/contact" className={styles.heroBtnPrimary}>
                <span>Contact Press Team</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </section>
        )}

        {/* ── TAB PANEL: TESTIMONIALS ───────────────────────────────── */}
        {activeTab === "testimonials" && (
          <section id="company-panel-testimonials" role="tabpanel" aria-labelledby="company-tab-testimonials" className={`${styles.sectionBlock} ${styles.tabPanel}`}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Guest Stories</span>
              <h2 className={styles.sectionHeading}>Trusted by Travellers Across India</h2>
              <p className={styles.sectionSubtext}>
                Real feedback from honeymooners, families, friends, and spiritual group travellers.
              </p>
            </div>
            <div className={styles.cardsGrid2}>
              {TESTIMONIALS_DATA.map((t) => (
                <article key={t.name} className={styles.infoCard}>
                  <div className={styles.cardTopMeta}>
                    <span className={styles.cardTag}>{t.category}</span>
                    <span className={styles.starRow} aria-label={`${t.rating} out of 5 stars`}>
                      {"★".repeat(t.rating)}
                    </span>
                  </div>
                  <p className={styles.testimonialQuote}>“{t.quote}”</p>
                  <div className={styles.testimonialAuthor}>
                    <strong>{t.name}</strong>
                    <span>{t.city}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── TAB PANEL: CAREERS ────────────────────────────────────── */}
        {activeTab === "careers" && (
          <section id="company-panel-careers" role="tabpanel" aria-labelledby="company-tab-careers" className={`${styles.sectionBlock} ${styles.tabPanel}`}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Join Our Team</span>
              <h2 className={styles.sectionHeading}>Careers at Roamy Vibes</h2>
              <p className={styles.sectionSubtext}>
                Build thoughtful travel technology and craft unforgettable journeys with us.
              </p>
            </div>
            <div className={styles.cardsGrid3} style={{ marginBottom: 24 }}>
              {CAREERS_DATA.culture.map((c) => (
                <div key={c.title} className={styles.infoCard}>
                  <div className={styles.strengthIcon} aria-hidden="true">{c.icon}</div>
                  <h3 className={styles.infoCardTitle}>{c.title}</h3>
                  <p className={styles.infoCardDesc}>{c.desc}</p>
                </div>
              ))}
            </div>
            <div className={styles.cardsGrid2}>
              {CAREERS_DATA.roles.map((r) => (
                <article key={r.title} className={styles.roleCard}>
                  <div className={styles.cardTopMeta}>
                    <span className={styles.cardTag}>{r.department}</span>
                    <span className={styles.cardYear}>{r.type}</span>
                  </div>
                  <h3 className={styles.infoCardTitle}>{r.title}</h3>
                  <p className={styles.infoCardDesc}>{r.summary}</p>
                  <div className={styles.roleFooter}>
                    <span className={styles.roleLocation}>📍 {r.location}</span>
                    <Link to="/contact" className={styles.applyBtn}>
                      <span>Apply</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── TAB PANEL: BLOGS ──────────────────────────────────────── */}
        {activeTab === "blogs" && (
          <section id="company-panel-blogs" role="tabpanel" aria-labelledby="company-tab-blogs" className={`${styles.sectionBlock} ${styles.tabPanel}`}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Travel Journal</span>
              <h2 className={styles.sectionHeading}>Destination Guides &amp; Tips</h2>
              <p className={styles.sectionSubtext}>
                Practical planning guides curated by our regional destination specialists.
              </p>
            </div>
            <div className={styles.cardsGrid3}>
              {BLOGS_DATA.map((b) => (
                <article key={b.slug} className={styles.infoCard}>
                  <div className={styles.cardTopMeta}>
                    <span className={styles.cardTag}>{b.category}</span>
                    <span className={styles.cardYear}>{b.readTime}</span>
                  </div>
                  <h3 className={styles.infoCardTitle}>{b.title}</h3>
                  <p className={styles.infoCardDesc}>{b.excerpt}</p>
                  <Link to={b.ctaTo} className={styles.blogLink}>
                    <span>Explore related trips</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── TAB PANEL: FAQS ───────────────────────────────────────── */}
        {activeTab === "faqs" && (
          <section id="company-panel-faqs" role="tabpanel" aria-labelledby="company-tab-faqs" className={`${styles.sectionBlock} ${styles.tabPanel}`}>
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionEyebrow}>Common Questions</span>
              <h2 className={styles.sectionHeading}>Frequently Asked Questions</h2>
              <p className={styles.sectionSubtext}>
                Everything you need to know about AI trip planning, customisation, group departures, and support.
              </p>
            </div>
            <div className={styles.faqList}>
              {FAQS_DATA.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className={`${styles.faqItem} ${isOpen ? styles.faqItemOpen : ""}`}>
                    <button
                      type="button"
                      className={styles.faqQuestion}
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    >
                      <span>{item.q}</span>
                      <span className={styles.faqChevron} aria-hidden="true">{isOpen ? "−" : "+"}</span>
                    </button>
                    {isOpen && <div className={styles.faqAnswer}>{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ── F. CALL TO ACTION SECTION ─────────────────────────────── */}
        <section className={styles.ctaBanner} aria-labelledby="company-cta-heading">
          <div className={styles.heroGlowLeft} aria-hidden="true" />
          <div className={styles.heroGlowRight} aria-hidden="true" />
          <div className={styles.ctaInner}>
            <h2 id="company-cta-heading" className={styles.ctaTitle}>
              Ready to Plan Your Next Journey?
            </h2>
            <p className={styles.ctaDesc}>
              Connect with our travel specialists for personalized itinerary planning, custom group
              departures, or booking guidance.
            </p>
            <div className={styles.ctaButtons}>
              <Link to="/contact" className={styles.heroBtnPrimary}>
                <span>Contact Our Experts</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link to="/group-tours" className={styles.heroBtnSecondary}>
                <span>Explore Group Departures</span>
              </Link>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.heroBtnSecondary}
                >
                  <span>💬 Chat on WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function Contact() {
  const hasWhatsApp = Boolean(WHATSAPP_NUMBER && String(WHATSAPP_NUMBER).trim());

  const focusEnquiryForm = () => {
    const formEl = document.getElementById("contact-form");
    const nameInput = document.getElementById("enquiry-name");
    if (formEl) {
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      formEl.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }
    if (nameInput) {
      window.setTimeout(() => nameInput.focus({ preventScroll: true }), 180);
    }
  };

  return (
    <div className={contactStyles.contactPage}>
      {/* A. Contact Hero */}
      <section className={contactStyles.hero} aria-labelledby="contact-hero-title">
        <img
          src={COMPANY_IMAGES.curatedDestinations}
          alt="Scenic coastal destination curated by Roamy Vibes"
          className={contactStyles.heroBg}
          onError={(e) => {
            if (e.currentTarget.src !== DEFAULT_FALLBACK_IMAGE) {
              e.currentTarget.src = DEFAULT_FALLBACK_IMAGE;
            }
          }}
        />
        <div className={contactStyles.heroOverlay} aria-hidden="true" />
        <div className={contactStyles.heroGlowLeft} aria-hidden="true" />
        <div className={contactStyles.heroGlowRight} aria-hidden="true" />
        <div className={contactStyles.heroPattern} aria-hidden="true" />
        <div className={contactStyles.heroInner}>
          <span className={contactStyles.heroEyebrow}>Roamy Vibes Concierge</span>
          <h1 id="contact-hero-title" className={contactStyles.heroTitle}>
            Let&apos;s Plan Your{" "}
            <span className={contactStyles.heroAccent}>Next Journey</span>
          </h1>
          <p className={contactStyles.heroSubtitle}>
            Send an enquiry and our team will call you back. Whether you are dreaming of a
            serene spiritual retreat, family holiday, honeymoon escape, or guided group departure,
            our travel specialists are ready to craft every detail.
          </p>
          <div className={contactStyles.heroPills}>
            <span className={contactStyles.heroPill}>Bespoke Holiday Planning</span>
            <span className={contactStyles.heroPill}>Guided Group Departures</span>
            <span className={contactStyles.heroPill}>Dedicated Concierge Callback</span>
          </div>
        </div>
      </section>

      {/* B. Two-Column Contact Layout */}
      <div className={contactStyles.mainWrap}>
        <div className={contactStyles.splitGrid}>
          {/* Left Column: EnquiryForm Card */}
          <section
            id="contact-form"
            className={contactStyles.formCard}
            aria-labelledby="contact-form-heading"
          >
            <div className={contactStyles.cardHeader}>
              <span className={contactStyles.sectionEyebrow}>Travel Enquiry Form</span>
              <h2 id="contact-form-heading" className={contactStyles.cardTitle}>
                Share Your Trip Preferences
              </h2>
              <p className={contactStyles.cardDesc}>
                Tell us your preferred destination, tentative dates, and group size — we will
                reach out with curated recommendations.
              </p>
            </div>
            <EnquiryForm source="CONTACT_PAGE" />
          </section>

          {/* Right Column: Configured Contact Info */}
          <aside className={contactStyles.infoStack} aria-label="Contact information">
            <div className={contactStyles.infoCard}>
              <span className={contactStyles.sectionEyebrow}>Direct Channels</span>
              <h2 className={contactStyles.cardTitle}>Connect With Our Desk</h2>
              <p className={contactStyles.cardDesc}>
                Prefer speaking directly? Use our verified concierge email or phone line below.
              </p>

              <div className={contactStyles.channelList}>
                <a
                  href="mailto:aminoid@roamyvibes.com"
                  className={contactStyles.channelItem}
                >
                  <span className={contactStyles.channelIcon} aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </span>
                  <span className={contactStyles.channelBody}>
                    <span className={contactStyles.channelLabel}>Concierge Email</span>
                    <span className={contactStyles.channelValue}>aminoid@roamyvibes.com</span>
                    <span className={contactStyles.channelHint}>
                      Custom itineraries, package questions &amp; group enquiries
                    </span>
                  </span>
                  <span className={contactStyles.channelArrow} aria-hidden="true">→</span>
                </a>

                <a href="tel:+918049001200" className={contactStyles.channelItem}>
                  <span className={contactStyles.channelIcon} aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </span>
                  <span className={contactStyles.channelBody}>
                    <span className={contactStyles.channelLabel}>Concierge Phone</span>
                    <span className={contactStyles.channelValue}>+91 (0) 80 4900 1200</span>
                    <span className={contactStyles.channelHint}>
                      Speak directly with a Roamy Vibes destination advisor
                    </span>
                  </span>
                  <span className={contactStyles.channelArrow} aria-hidden="true">→</span>
                </a>

                {hasWhatsApp && (
                  <a
                    href={whatsappLink(
                      WHATSAPP_NUMBER,
                      "Hi Roamy Vibes! I'd like help planning my next trip."
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className={contactStyles.channelItem}
                  >
                    <span className={contactStyles.channelIcon} aria-hidden="true">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                      </svg>
                    </span>
                    <span className={contactStyles.channelBody}>
                      <span className={contactStyles.channelLabel}>WhatsApp Concierge</span>
                      <span className={contactStyles.channelValue}>Chat on WhatsApp</span>
                      <span className={contactStyles.channelHint}>
                        Instant assistance for upcoming trips and departures
                      </span>
                    </span>
                    <span className={contactStyles.channelArrow} aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            </div>

            <div className={contactStyles.conciergeNoteCard}>
              <span className={contactStyles.conciergeBadge}>Personalized Assistance</span>
              <h3 className={contactStyles.conciergeTitle}>What Happens After You Enquire</h3>
              <p className={contactStyles.conciergeText}>
                Every enquiry goes straight to our travel desk so you receive thoughtful options
                tailored to your pace, budget, and travel companions.
              </p>
              <ul className={contactStyles.conciergeList}>
                <li>
                  <span className={contactStyles.checkDot} aria-hidden="true">
                    ✓
                  </span>
                  <span>Curated holiday packages across 8 distinct travel styles</span>
                </li>
                <li>
                  <span className={contactStyles.checkDot} aria-hidden="true">
                    ✓
                  </span>
                  <span>Live seat availability on fixed-date group departures</span>
                </li>
                <li>
                  <span className={contactStyles.checkDot} aria-hidden="true">
                    ✓
                  </span>
                  <span>Transparent inclusions, pacing, and advisor callback</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>

        {/* C. Contact Options Grid */}
        <section className={contactStyles.optionsSection} aria-labelledby="contact-options-title">
          <div className={contactStyles.optionsHeader}>
            <div>
              <span className={contactStyles.sectionEyebrow}>Explore &amp; Enquire</span>
              <h2 id="contact-options-title" className={contactStyles.optionsTitle}>
                Choose How You Would Like to Begin
              </h2>
              <p className={contactStyles.optionsSubtitle}>
                Jump straight to our enquiry form, explore curated holiday packages, or browse
                upcoming group departures.
              </p>
            </div>
          </div>

          <div className={contactStyles.optionsGrid}>
            <article className={contactStyles.optionCard}>
              <div className={contactStyles.optionTop}>
                <span className={contactStyles.optionIcon} aria-hidden="true">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </span>
                <h3 className={contactStyles.optionTitle}>General Enquiry</h3>
                <p className={contactStyles.optionDesc}>
                  Not sure where to start? Share your dates and travel mood and let our team
                  suggest destinations.
                </p>
              </div>
              <button
                type="button"
                onClick={focusEnquiryForm}
                className={`${contactStyles.optionButton} ${contactStyles.optionActionAccent}`}
              >
                <span>Fill Enquiry Form</span>
                <span aria-hidden="true">↑</span>
              </button>
            </article>

            <article className={contactStyles.optionCard}>
              <div className={contactStyles.optionTop}>
                <span className={contactStyles.optionIcon} aria-hidden="true">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
                  </svg>
                </span>
                <h3 className={contactStyles.optionTitle}>Holiday Package Enquiry</h3>
                <p className={contactStyles.optionDesc}>
                  Explore curated itineraries across spiritual, family, adventure, couple, and
                  wellness escapes.
                </p>
              </div>
              <Link to="/packages" className={contactStyles.optionAction}>
                <span>Explore Packages</span>
                <span aria-hidden="true">→</span>
              </Link>
            </article>

            <article className={contactStyles.optionCard}>
              <div className={contactStyles.optionTop}>
                <span className={contactStyles.optionIcon} aria-hidden="true">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                  </svg>
                </span>
                <h3 className={contactStyles.optionTitle}>Group Tour Enquiry</h3>
                <p className={contactStyles.optionDesc}>
                  Discover fixed-date hosted departures with live seat counts, clear pricing, and
                  curated pacing.
                </p>
              </div>
              <Link to="/group-tours" className={contactStyles.optionAction}>
                <span>View Group Tours</span>
                <span aria-hidden="true">→</span>
              </Link>
            </article>

            <article className={contactStyles.optionCard}>
              {hasWhatsApp ? (
                <>
                  <div className={contactStyles.optionTop}>
                    <span className={contactStyles.optionIcon} aria-hidden="true">
                      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                      </svg>
                    </span>
                    <h3 className={contactStyles.optionTitle}>WhatsApp Assistance</h3>
                    <p className={contactStyles.optionDesc}>
                      Message our travel concierge directly on WhatsApp for quick answers and trip
                      guidance.
                    </p>
                  </div>
                  <a
                    href={whatsappLink(
                      WHATSAPP_NUMBER,
                      "Hi Roamy Vibes! I'd like help planning my next trip."
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className={contactStyles.optionAction}
                  >
                    <span>Chat on WhatsApp</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </>
              ) : (
                <>
                  <div className={contactStyles.optionTop}>
                    <span className={contactStyles.optionIcon} aria-hidden="true">
                      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                    </span>
                    <h3 className={contactStyles.optionTitle}>Concierge Email</h3>
                    <p className={contactStyles.optionDesc}>
                      Send detailed trip briefs or multi-family travel requirements directly to our
                      concierge inbox.
                    </p>
                  </div>
                  <a
                    href="mailto:aminoid@roamyvibes.com"
                    className={contactStyles.optionAction}
                  >
                    <span>Email Travel Desk</span>
                    <span aria-hidden="true">→</span>
                  </a>
                </>
              )}
            </article>
          </div>
        </section>
      </div>
    </div>
  );
}
