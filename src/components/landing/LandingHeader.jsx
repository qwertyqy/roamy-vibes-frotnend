import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { scrollToSection, useScrollSpy } from "../../utils/animation";
import { saveReturnScrollForLogin } from "../../utils/scrollRestore";
import styles from "./LandingHeader.module.css";

export const LANDING_NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "destinations", label: "Destinations" },
  { id: "packages", label: "Packages" },
  { id: "group-tours", label: "Group Tours" },
  { id: "company", label: "Company" },
  { id: "contact", label: "Contact" },
];

const SECTION_IDS = LANDING_NAV_ITEMS.map((item) => item.id);

export default function LandingHeader() {
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const activeId = useScrollSpy(SECTION_IDS, 120);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 18 : y > 36));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const handleNavClick = (sectionId) => {
    setMenuOpen(false);
    scrollToSection(sectionId, 78);
  };

  return (
    <>
      <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ""}`}>
        <div className={styles.inner}>
          <button
            type="button"
            className={styles.brandBtn}
            onClick={() => handleNavClick("home")}
            aria-label="Roamy Vibes Home"
          >
            <span className={styles.brandMark} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
                <circle cx="14" cy="14" r="11.5" stroke="#D9B56D" strokeWidth="1.5" strokeDasharray="3 2" />
                <polygon points="14,5 16.5,12 23,14 16.5,16 14,23 11.5,16 5,14 11.5,12" fill="#1CC2D4" />
                <circle cx="14" cy="14" r="2.2" fill="#FFFFFF" />
              </svg>
            </span>
            <span className={styles.brandText}>
              <span className={styles.brandRoamy}>ROAMY</span>{" "}
              <span className={styles.brandAccent}>VIBES</span>
            </span>
          </button>

          <nav className={styles.navDesktop} aria-label="Primary landing navigation">
            {LANDING_NAV_ITEMS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`${styles.navItem} ${isActive ? styles.navItemActive : ""}`}
                  aria-current={isActive ? "location" : undefined}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.themeBtn}
              onClick={toggle}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            >
              {theme === "dark" ? (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className={styles.loginBtn}
              onClick={() => {
                saveReturnScrollForLogin();
                navigate("/login");
              }}
            >
              Login
            </button>
            <button type="button" className={styles.registerBtn} onClick={() => navigate("/register")}>
              Get Started
            </button>

            <button
              type="button"
              className={styles.mobileToggle}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                {menuOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className={styles.mobileDrawer} role="dialog" aria-label="Mobile navigation">
          {LANDING_NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`${styles.mobileNavItem} ${isActive ? styles.mobileNavItemActive : ""}`}
              >
                {item.label}
              </button>
            );
          })}
          <div className={styles.mobileAuthRow}>
            <button
              type="button"
              className={styles.loginBtn}
              style={{ display: "block", width: "100%" }}
              onClick={() => {
                setMenuOpen(false);
                saveReturnScrollForLogin();
                navigate("/login");
              }}
            >
              Login
            </button>
            <button
              type="button"
              className={styles.registerBtn}
              style={{ display: "block", width: "100%" }}
              onClick={() => {
                setMenuOpen(false);
                navigate("/register");
              }}
            >
              Get Started
            </button>
          </div>
        </div>
      )}
    </>
  );
}
