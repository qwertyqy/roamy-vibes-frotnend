import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { scrollToSection } from "../../utils/animation";
import { LANDING_NAV_ITEMS } from "./LandingHeader";
import styles from "./LandingFooter.module.css";

export default function LandingFooter() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const goProtected = (path) => {
    if (isAuthenticated) navigate(path);
    else navigate("/login", { state: { from: path } });
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.horizonGlow} aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.topGrid}>
          <div>
            <div className={styles.brandRow}>
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <circle cx="14" cy="14" r="11.5" stroke="#D9B56D" strokeWidth="1.5" strokeDasharray="3 2" />
                <polygon points="14,5 16.5,12 23,14 16.5,16 14,23 11.5,16 5,14 11.5,12" fill="#1CC2D4" />
                <circle cx="14" cy="14" r="2.2" fill="#FFFFFF" />
              </svg>
              <h3 className={styles.brandTitle}>
                <span className={styles.brandRoamy}>ROAMY</span>{" "}
                <span className={styles.brandAccent}>VIBES</span>
              </h3>
            </div>
            <p className={styles.tagline}>
              AI-guided travel planning paired with human specialists for curated international and domestic journeys.
            </p>
            <div className={styles.pillRow}>
              <span className={styles.trustBadge}>AI Travel Guide</span>
              <span className={styles.trustBadge}>Voice Concierge</span>
              <span className={styles.trustBadge}>Curated Group Tours</span>
            </div>
          </div>

          <div>
            <h4 className={styles.colHeading}>Landing Sections</h4>
            <div className={styles.linkList}>
              {LANDING_NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.footerNavBtn}
                  onClick={() => scrollToSection(item.id, 78)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h4 className={styles.colHeading}>Portal Directories</h4>
            <div className={styles.linkList}>
              <button
                type="button"
                className={styles.footerNavBtn}
                onClick={() => goProtected("/destinations")}
              >
                Destinations Directory
              </button>
              <button
                type="button"
                className={styles.footerNavBtn}
                onClick={() => goProtected("/packages")}
              >
                Holiday Packages
              </button>
              <button
                type="button"
                className={styles.footerNavBtn}
                onClick={() => goProtected("/group-tours")}
              >
                Group Departures
              </button>
              <Link to="/about" className={styles.footerLink}>
                About Roamy Vibes
              </Link>
              <Link to="/contact" className={styles.footerLink}>
                Contact &amp; Support
              </Link>
            </div>
          </div>

          <div>
            <h4 className={styles.colHeading}>Traveler Access</h4>
            <div className={styles.ctaCard}>
              <p className={styles.ctaText}>
                Sign in to unlock detailed day-by-day itineraries, transparent pricing quotes, and your trip portal.
              </p>
              <button type="button" className={styles.portalBtn} onClick={() => navigate("/login")}>
                Sign In to Portal
              </button>
            </div>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <span>&copy; {new Date().getFullYear()} Roamy Vibes Tours &amp; Travels. All rights reserved.</span>
          <span>Public Showcase Architecture &bull; Built for Accessible Web &amp; Mobile</span>
        </div>
      </div>
    </footer>
  );
}
