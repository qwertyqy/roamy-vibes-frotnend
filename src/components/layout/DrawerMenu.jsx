import React, { useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { useTheme } from "../../context/ThemeContext";
import { useWishlistStore } from "../../store/wishlistStore";
import styles from "./DrawerMenu.module.css";

function DrawerIcon({ name, className = styles.linkIconSvg }) {
  const props = {
    className,
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.9",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };
  switch (name) {
    case "home":
      return (
        <svg {...props}>
          <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1V9.5z" />
        </svg>
      );
    case "destinations":
      return (
        <svg {...props}>
          <path d="M12 21s7-6.8 7-12a7 7 0 1 0-14 0c0 5.2 7 12 7 12z" />
          <circle cx="12" cy="9" r="2.5" />
        </svg>
      );
    case "packages":
      return (
        <svg {...props}>
          <path d="M6 7h12l1 13H5L6 7z" />
          <path d="M9 7V5a3 3 0 0 1 6 0v2" />
        </svg>
      );
    case "groupTours":
      return (
        <svg {...props}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "company":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
      );
    case "contact":
      return (
        <svg {...props}>
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      );
    case "admin":
      return (
        <svg {...props}>
          <path d="M12 2l7 4v6c0 5-3.5 9.5-7 10-3.5-.5-7-5-7-10V6l7-4z" />
          <path d="M9.5 12l1.8 1.8 3.7-3.8" />
        </svg>
      );
    case "bookings":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="17" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case "portal":
      return (
        <svg {...props}>
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
    case "logout":
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    default:
      return null;
  }
}

export default function DrawerMenu({ open, onClose }) {
  const { user, isAuthenticated, isStaff, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const { theme, toggle } = useTheme();
  const count = useWishlistStore((s) => s.slugs.length);

  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (closeBtnRef.current) {
      closeBtnRef.current.focus();
    }

    const handleKey = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleLogout = () => {
    onClose();
    navigate("/", { replace: true });
    logout();
  };

  const isActive = (path) => {
    if (path === "/home") {
      return currentPath === "/" || currentPath === "/home";
    }
    return currentPath.startsWith(path);
  };

  const initials = (user?.name || user?.email || "RV")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const roleLabel = user?.role ? String(user.role).replace(/_/g, " ") : "Member";

  return (
    <>
      <div className={styles.drawerOverlay} onClick={onClose} aria-label="Close drawer" />

      <nav className={styles.drawerPanel} aria-label="Main navigation drawer">
        {/* Branded Header */}
        <div className={styles.drawerHeader}>
          <div className={styles.brandInfo}>
            <svg width="24" height="24" viewBox="0 0 28 28" fill="none" style={{ flexShrink: 0 }} aria-hidden="true">
              <circle cx="14" cy="14" r="13" stroke="var(--gold, #d9b56d)" strokeWidth="1.5" strokeDasharray="3 2" />
              <polygon points="14,4 16.5,12 24,14 16.5,16 14,24 11.5,12" fill="var(--gold, #d9b56d)" />
              <circle cx="14" cy="14" r="2.5" fill="#ffffff" />
            </svg>
            <span className={styles.brandName}>
              Roamy <span className={styles.brandAccent}>Vibes</span>
            </span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className={styles.drawerCloseBtn}
            onClick={onClose}
            aria-label="Close drawer"
          >
            ✕
          </button>
        </div>

        {/* Quick Tools: Wishlist + Theme Toggle */}
        <div className={styles.drawerTools}>
          <Link
            to="/wishlist"
            onClick={onClose}
            className={styles.drawerWishlistBtn}
            aria-label={`View Wishlist, ${count} packages saved`}
          >
            <span className={styles.wishlistHeart} aria-hidden="true">♥</span>
            <span>Saved Wishlist</span>
            <span className={styles.drawerWishlistBadge}>{count}</span>
          </Link>

          <button
            type="button"
            className={styles.drawerThemeBtn}
            onClick={toggle}
            aria-label="Toggle theme"
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {theme === "light" ? "🌙" : "☀️"}
          </button>
        </div>

        {/* Primary Website Navigation (Matches Main Navbar Exactly) */}
        <div className={styles.navSectionLabel}>Explore</div>
        <div className={styles.linkContainer}>
          {/* 1. Home */}
          <Link
            to="/home"
            className={`${styles.drawerLink} ${isActive("/home") ? styles.drawerLinkActive : ""}`}
            onClick={onClose}
          >
            <span className={styles.linkIconWrap}>
              <DrawerIcon name="home" />
            </span>
            <span>Home</span>
          </Link>

          {/* 2. Destinations */}
          <Link
            to="/destinations"
            className={`${styles.drawerLink} ${isActive("/destinations") ? styles.drawerLinkActive : ""}`}
            onClick={onClose}
          >
            <span className={styles.linkIconWrap}>
              <DrawerIcon name="destinations" />
            </span>
            <span>Destinations</span>
          </Link>

          {/* 3. Packages */}
          <Link
            to="/packages"
            className={`${styles.drawerLink} ${isActive("/packages") ? styles.drawerLinkActive : ""}`}
            onClick={onClose}
          >
            <span className={styles.linkIconWrap}>
              <DrawerIcon name="packages" />
            </span>
            <span>Packages</span>
          </Link>

          {/* 4. Group Tours */}
          <Link
            to="/group-tours"
            className={`${styles.drawerLink} ${isActive("/group-tours") ? styles.drawerLinkActive : ""}`}
            onClick={onClose}
          >
            <span className={styles.linkIconWrap}>
              <DrawerIcon name="groupTours" />
            </span>
            <span>Group Tours</span>
          </Link>

          {/* 5. Company */}
          <Link
            to="/about"
            className={`${styles.drawerLink} ${(isActive("/about") || isActive("/company")) ? styles.drawerLinkActive : ""}`}
            onClick={onClose}
          >
            <span className={styles.linkIconWrap}>
              <DrawerIcon name="company" />
            </span>
            <span>Company</span>
          </Link>

          {/* 6. Contact */}
          <Link
            to="/contact"
            className={`${styles.drawerLink} ${isActive("/contact") ? styles.drawerLinkActive : ""}`}
            onClick={onClose}
          >
            <span className={styles.linkIconWrap}>
              <DrawerIcon name="contact" />
            </span>
            <span>Contact</span>
          </Link>
        </div>

        <hr className={styles.divider} />

        {/* Account & Admin Panel Actions */}
        <div className={styles.accountContainer}>
          {!isAuthenticated ? (
            <Link to="/login" className={styles.primaryBtn} onClick={onClose}>
              <DrawerIcon name="portal" />
              <span>Login / Register</span>
            </Link>
          ) : (
            <>
              <div className={styles.profileCard}>
                <div className={styles.profileAvatar} aria-hidden="true">
                  {initials}
                </div>
                <div className={styles.profileMeta}>
                  <div className={styles.profileName}>{user?.name || "Roamy Vibes User"}</div>
                  <div className={styles.profileSub}>
                    <span className={`${styles.rolePill} ${isStaff ? styles.rolePillAdmin : ""}`}>
                      {roleLabel}
                    </span>
                  </div>
                </div>
              </div>

              <Link to="/portal" className={styles.secondaryBtn} onClick={onClose}>
                <DrawerIcon name="bookings" />
                <span>My Bookings</span>
              </Link>

              {isStaff && (
                <Link to="/admin" className={styles.adminPanelBtn} onClick={onClose}>
                  <DrawerIcon name="admin" />
                  <span>Admin Panel</span>
                  <span className={styles.adminArrow} aria-hidden="true">&rarr;</span>
                </Link>
              )}

              <button
                type="button"
                className={styles.logoutBtn}
                onClick={handleLogout}
              >
                <DrawerIcon name="logout" />
                <span>Logout</span>
              </button>
            </>
          )}
        </div>
      </nav>
    </>
  );
}
