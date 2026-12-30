import React from "react";
import { Link } from "react-router-dom";
import { APP_NAME, WHATSAPP_NUMBER } from "../../config/api";
import { whatsappLink } from "../../utils/helper";
import styles from "./Footer.module.css";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={styles.footerWrapper} role="contentinfo">
      {/* Ambient background glows */}
      <div className={styles.bgGlowTop} aria-hidden="true" />
      <div className={styles.bgGlowGold} aria-hidden="true" />

      <div className="container">
        {/* Main 4-column footer grid */}
        <div className={styles.footerGrid}>
          {/* Column 1: Brand & Mission */}
          <div className={styles.brandCol}>
            <Link to="/home" className={styles.brandLink} aria-label={`${APP_NAME} Home`}>
              <svg
                className={styles.brandLogo}
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="14" cy="14" r="13" stroke="var(--gold, #d9b56d)" strokeWidth="1.5" strokeDasharray="3 2" />
                <polygon points="14,4 16.5,12 24,14 16.5,16 14,24 11.5,12" fill="var(--gold, #d9b56d)" />
                <circle cx="14" cy="14" r="2.5" fill="#ffffff" />
              </svg>
              <span className={styles.brandName}>
                Roamy <span className={styles.brandAccent}>Vibes</span>
              </span>
            </Link>

            <p className={styles.brandDesc}>
              Bespoke international holiday planning paired with seasoned local destination advisors. Discover curated group departures, private retreats, and extraordinary journeys worldwide.
            </p>

            {WHATSAPP_NUMBER && (
              <a
                href={whatsappLink(WHATSAPP_NUMBER, "Hi! I would like to plan a bespoke holiday with Roamy Vibes.")}
                target="_blank"
                rel="noreferrer"
                className={styles.whatsappDeskBtn}
                aria-label="Chat with Roamy Vibes Concierge on WhatsApp"
              >
                <span aria-hidden="true">💬</span>
                <span>Chat on WhatsApp</span>
              </a>
            )}
          </div>

          {/* Column 2: Curated Experiences */}
          <div className={styles.navCol}>
            <h4 className={styles.colHeading}>Explore Journeys</h4>
            <ul className={styles.linkList}>
              <li>
                <Link to="/packages" className={styles.footerLink}>
                  <span className={styles.linkDot} aria-hidden="true">◆</span>
                  <span>Holiday Packages</span>
                </Link>
              </li>
              <li>
                <Link to="/group-tours" className={styles.footerLink}>
                  <span className={styles.linkDot} aria-hidden="true">◆</span>
                  <span>Group Tour Departures</span>
                </Link>
              </li>
              <li>
                <Link to="/destinations" className={styles.footerLink}>
                  <span className={styles.linkDot} aria-hidden="true">◆</span>
                  <span>Curated Destinations</span>
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className={styles.footerLink}>
                  <span className={styles.linkDot} aria-hidden="true">◆</span>
                  <span>Saved Wishlist</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Company & Advisory */}
          <div className={styles.navCol}>
            <h4 className={`${styles.colHeading} ${styles.headingGold}`}>Company</h4>
            <ul className={styles.linkList}>
              <li>
                <Link to="/about" className={styles.footerLink}>
                  <span className={styles.linkDot} aria-hidden="true">◆</span>
                  <span>About Roamy Vibes</span>
                </Link>
              </li>
              <li>
                <Link to="/contact" className={styles.footerLink}>
                  <span className={styles.linkDot} aria-hidden="true">◆</span>
                  <span>Contact Our Experts</span>
                </Link>
              </li>
              <li>
                <Link to="/about" className={styles.footerLink}>
                  <span className={styles.linkDot} aria-hidden="true">◆</span>
                  <span>Why Choose Us</span>
                </Link>
              </li>
              <li>
                <Link to="/portal" className={styles.footerLink}>
                  <span className={styles.linkDot} aria-hidden="true">◆</span>
                  <span>My Bookings Portal</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Assurance & Guarantees */}
          <div className={styles.navCol}>
            <h4 className={`${styles.colHeading} ${styles.headingCoral}`}>Assurance</h4>
            <div className={styles.assuranceStack}>
              <div className={styles.assuranceItem}>
                <span className={styles.assuranceIcon} aria-hidden="true">🛡️</span>
                <p className={styles.assuranceText}>
                  <span className={styles.assuranceHighlight}>Guaranteed Departures</span> on confirmed group tour departures.
                </p>
              </div>

              <div className={styles.assuranceItem}>
                <span className={styles.assuranceIcon} aria-hidden="true">💎</span>
                <p className={styles.assuranceText}>
                  <span className={styles.assuranceHighlight}>Price Transparency</span> with early-bird privileges and zero hidden fees.
                </p>
              </div>

              <div className={styles.assuranceItem}>
                <span className={styles.assuranceIcon} aria-hidden="true">🧭</span>
                <p className={styles.assuranceText}>
                  <span className={styles.assuranceHighlight}>Expert Tour Leaders</span> with dedicated 24/7 on-tour guest care.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom divider and copyright */}
        <div className={styles.bottomBar}>
          <p className={styles.copyrightText}>
            © {currentYear} {APP_NAME}. All rights reserved. Crafted for extraordinary journeys.
          </p>
          <div className={styles.legalLinks}>
            <Link to="/about" className={styles.legalLink}>Privacy Policy</Link>
            <span className={styles.legalDivider} aria-hidden="true">•</span>
            <Link to="/about" className={styles.legalLink}>Terms of Service</Link>
            <span className={styles.legalDivider} aria-hidden="true">•</span>
            <Link to="/contact" className={styles.legalLink}>Guest Support</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
