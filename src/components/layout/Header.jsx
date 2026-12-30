import React, { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { useTheme } from "../../context/ThemeContext";
import { useWishlistStore } from "../../store/wishlistStore";
import DrawerMenu from "./DrawerMenu";
import DestinationsMegaMenu from "./DestinationsMegaMenu";
import { fetchMegaMenuTree } from "../../hooks/useMegaMenuData";
import styles from "./Header.module.css";
import { APP_NAME } from "../../config/api";

export default function Header() {
  const { user, isAuthenticated, isStaff, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const handleLogout = () => {
    navigate("/", { replace: true });
    logout();
  };

  const { theme, toggle } = useTheme();
  const count = useWishlistStore((s) => s.slugs.length);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const megaCloseTimer = useRef(null);

  const toggleDropdown = () => setDropdownOpen((prev) => !prev);
  const closeDropdown = () => setDropdownOpen(false);
  const toggleDrawer = () => setDrawerOpen((prev) => !prev);
  const closeDrawer = () => setDrawerOpen(false);

  // Active navigation parent logic
  const isHomeActive = currentPath === "/" || currentPath === "/home";
  const isDestinationsActive = currentPath.startsWith("/destinations");
  const isPackagesActive = currentPath.startsWith("/packages");
  const isGroupToursActive = currentPath.startsWith("/group-tours");
  const isCompanyActive = currentPath.startsWith("/about") || currentPath.startsWith("/company");
  const isContactActive = currentPath.startsWith("/contact");

  // Prefetch mega menu tree data on mount
  useEffect(() => {
    fetchMegaMenuTree().catch(() => {});
  }, []);

  // Grace hover open/close for mega menu
  const handleMouseEnter = () => {
    if (megaCloseTimer.current) clearTimeout(megaCloseTimer.current);
    setMegaOpen(true);
  };

  const handleMouseLeave = () => {
    megaCloseTimer.current = setTimeout(() => {
      setMegaOpen(false);
    }, 180);
  };

  // Close dropdown and mega menu on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!e.target.closest(`.${styles.userDropdownWrapper}`)) {
        closeDropdown();
      }
      if (!e.target.closest(`.${styles.destinationsNavItem}`)) {
        setMegaOpen(false);
      }
    };
    window.addEventListener("click", handler);
    return () => window.removeEventListener("click", handler);
  }, []);

  return (
    <>
      <header className={styles.headerWrapper}>
        <div className={`container ${styles.headerContainer}`}>
          {/* Brand Logo & Name */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              type="button"
              className={styles.drawerToggle}
              aria-label="Open navigation menu"
              title="Open navigation menu"
              onClick={toggleDrawer}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <Link to={isAuthenticated ? "/home" : "/"} className={styles.brandLink}>
              <div className={styles.logoMark}>
                <svg width="30" height="30" viewBox="0 0 28 28" fill="none">
                  <circle cx="14" cy="14" r="13" stroke="var(--gold, #d9b56d)" strokeWidth="1.5" strokeDasharray="3 2" />
                  <circle cx="14" cy="14" r="10" stroke="var(--primary, #0e9ead)" strokeWidth="1.2" opacity="0.85" />
                  <polygon points="14,4 16.5,12 24,14 16.5,16 14,24 11.5,16 4,14 11.5,12" fill="url(#brandGradient)" />
                  <circle cx="14" cy="14" r="2.5" fill="#ffffff" />
                  <defs>
                    <linearGradient id="brandGradient" x1="4" y1="4" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                      <stop stopColor="var(--primary, #0e9ead)" />
                      <stop offset="1" stopColor="var(--gold, #d9b56d)" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <span className={styles.brandText}>
                Roamy <span className={styles.brandAccent}>Vibes</span>
              </span>
            </Link>
          </div>

          {/* Desktop Navigation Links with Active Indicator */}
          <nav className={styles.desktopNav} aria-label="Main Navigation">
            <Link
              to={isAuthenticated ? "/home" : "/"}
              className={`${styles.navLink} ${isHomeActive ? styles.navLinkActive : ""}`}
            >
              Home
            </Link>

            {/* Destinations with Mega Menu */}
            <div
              className={styles.destinationsNavItem}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <Link
                to="/destinations"
                className={`${styles.navLink} ${styles.destLinkWrapper} ${isDestinationsActive ? styles.navLinkActive : ""}`}
                onClick={() => setMegaOpen(false)}
              >
                <span>Destinations</span>
                <span className={`${styles.navArrow} ${megaOpen ? styles.navArrowOpen : ""}`}>
                  ▾
                </span>
              </Link>

              {megaOpen && (
                <DestinationsMegaMenu onClose={() => setMegaOpen(false)} />
              )}
            </div>

            <Link
              to="/packages"
              className={`${styles.navLink} ${isPackagesActive ? styles.navLinkActive : ""}`}
            >
              Packages
            </Link>

            <Link
              to="/group-tours"
              className={`${styles.navLink} ${isGroupToursActive ? styles.navLinkActive : ""}`}
            >
              Group Tours
            </Link>

            <Link
              to="/about"
              className={`${styles.navLink} ${isCompanyActive ? styles.navLinkActive : ""}`}
            >
              Company
            </Link>

            <Link
              to="/contact"
              className={`${styles.navLink} ${isContactActive ? styles.navLinkActive : ""}`}
            >
              Contact
            </Link>
          </nav>

          {/* Toolbar: Wishlist, Theme Toggle, User Profile */}
          <div className={styles.toolbar}>
            {/* Favourites / Wishlist */}
            <Link
              to="/wishlist"
              className={styles.wishlistBtn}
              aria-label={`View Wishlist, ${count} packages saved`}
            >
              <svg
                className={`${styles.heartIcon} ${count > 0 ? styles.heartActive : ""}`}
                viewBox="0 0 24 24"
                width="16"
                height="16"
              >
                <path
                  fill={count > 0 ? "var(--coral, #f2674a)" : "none"}
                  stroke={count > 0 ? "var(--coral, #f2674a)" : "currentColor"}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
                />
              </svg>
              <span>{count}</span>
            </Link>

            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              className={styles.themeToggleBtn}
              onClick={toggle}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            >
              {theme === "light" ? (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              )}
            </button>

            {/* User Account / Auth Entry */}
            {isAuthenticated ? (
              <div className={styles.userDropdownWrapper}>
                <button
                  type="button"
                  className={styles.userBtn}
                  onClick={toggleDropdown}
                  aria-expanded={dropdownOpen}
                >
                  <span style={{ fontSize: "14px" }}>👤</span>
                  <span>{user?.name?.split(" ")[0] || "Account"}</span>
                  <span style={{ fontSize: "10px", opacity: 0.8 }}>▾</span>
                </button>
                {dropdownOpen && (
                  <ul className={styles.userDropdown} role="menu">
                    {isStaff ? (
                      <li>
                        <Link
                          to="/admin"
                          className={styles.dropdownItem}
                          onClick={closeDropdown}
                          role="menuitem"
                        >
                          ⚙️ Admin Panel
                        </Link>
                      </li>
                    ) : (
                      <>
                        <li>
                          <Link
                            to="/portal?tab=profile"
                            className={styles.dropdownItem}
                            onClick={closeDropdown}
                            role="menuitem"
                          >
                            👤 My Profile
                          </Link>
                        </li>
                        <li>
                          <Link
                            to="/portal"
                            className={styles.dropdownItem}
                            onClick={closeDropdown}
                            role="menuitem"
                          >
                            🎫 My Bookings
                          </Link>
                        </li>
                        <li>
                          <Link
                            to="/wishlist"
                            className={styles.dropdownItem}
                            onClick={closeDropdown}
                            role="menuitem"
                          >
                            ♥ Saved Wishlist
                          </Link>
                        </li>
                      </>
                    )}
                    <li className={styles.dropdownDivider} />
                    <li>
                      <button
                        type="button"
                        className={styles.dropdownItem}
                        onClick={handleLogout}
                        role="menuitem"
                        style={{ color: "#dc2626" }}
                      >
                        🚪 Logout
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            ) : (
              <Link className="btn coral sm" to="/login" style={{ borderRadius: "var(--radius-full)" }}>
                Login
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      <DrawerMenu open={drawerOpen} onClose={closeDrawer} />
    </>
  );
}
