import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { getSavedReturnPath } from "../utils/scrollRestore";
import styles from "./AuthLayout.module.css";

const HERO_BACKDROP_ASSETS = {
  sky: "/images/landing/sky.png",
  bazaar: "/images/landing/bazaar.png",
  splitLeft: "/images/landing/splitLeft.png",
  splitRight: "/images/landing/splitRight.png",
  bridge: "/images/landing/bridge.png",
};

/**
 * Shared Glossy Glassmorphism Authentication Layout for /login and /register.
 * Reuses the existing Roamy Vibes Landing Page Hero destination imagery directly
 * behind a frosted Midnight Navy & Champagne Gold glass card across Light and Dark themes.
 */
export default function AuthLayout() {
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();
  const isRegister = pathname === "/register";

  useEffect(() => {
    const prevTitle = document.title;
    document.title = isRegister
      ? "Roamy Vibes | Create Account"
      : "Roamy Vibes | Sign In";
    return () => {
      document.title = prevTitle;
    };
  }, [isRegister]);

  return (
    <main
      className={styles.authRoot}
      aria-label={isRegister ? "Roamy Vibes Registration" : "Roamy Vibes Login"}
    >
      {/* Existing Landing Page Hero Landscape Composition Backdrop */}
      <div className={styles.heroBackdrop} aria-hidden="true">
        <div className={styles.heroMotionLayer}>
          <img className={`${styles.sceneLayer} ${styles.skyLayer}`} src={HERO_BACKDROP_ASSETS.sky} alt="" />
          <img className={`${styles.sceneLayer} ${styles.bazaarLayer}`} src={HERO_BACKDROP_ASSETS.bazaar} alt="" />
          <img className={`${styles.sceneLayer} ${styles.splitLeftLayer}`} src={HERO_BACKDROP_ASSETS.splitLeft} alt="" />
          <img className={`${styles.sceneLayer} ${styles.splitRightLayer}`} src={HERO_BACKDROP_ASSETS.splitRight} alt="" />
          <img className={`${styles.sceneLayer} ${styles.bridgeLayer}`} src={HERO_BACKDROP_ASSETS.bridge} alt="" />
        </div>
        <div className={styles.backdropReadabilityScrim} />
        <div className={styles.backdropGoldAura} />
      </div>

      {/* Top Minimal Utility Bar */}
      <header className={styles.topBar}>
        <Link to={getSavedReturnPath()} className={styles.backHomeLink}>
          <span aria-hidden="true">&larr;</span>
          <span>Back to Home</span>
        </Link>

        <button
          type="button"
          className={styles.themeToggleBtn}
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
      </header>

      {/* Centered Premium Glassmorphism Card (smooth transition between Login & Register) */}
      <section className={styles.cardStage}>
        <div key={pathname} className={styles.authCard}>
          <div className={`${styles.cardBrand} ${styles.stagger1}`}>
            <span className={styles.brandMark} aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
                <circle cx="14" cy="14" r="11.5" stroke="#D9B56D" strokeWidth="1.5" strokeDasharray="3 2" />
                <polygon points="14,5 16.5,12 23,14 16.5,16 14,23 11.5,16 5,14 11.5,12" fill="#0E9EAD" />
                <circle cx="14" cy="14" r="2.2" fill="#FFFFFF" />
              </svg>
            </span>
            <span className={styles.brandText}>
              <span className={styles.brandRoamy}>ROAMY</span>{" "}
              <span className={styles.brandVibes}>VIBES</span>
            </span>
          </div>

          <Outlet />
        </div>
      </section>
    </main>
  );
}
