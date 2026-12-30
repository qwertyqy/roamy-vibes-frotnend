import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { useAuthStore } from "../../store/authStore";
import * as authService from "../../services/auth.service";
import { errorMessage } from "../../services/api";
import { formatDate } from "../../utils/formatter";
import Loader from "../../components/common/Loader";
import styles from "./CustomerProfile.module.css";

const ROLE_LABELS = {
  CUSTOMER: "Customer",
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  SALES_EXECUTIVE: "Sales Executive",
  TRAVEL_PLANNER: "Travel Planner",
  FINANCE: "Finance",
  SUPPORT: "Support",
  CONTENT_EDITOR: "Content Editor",
};

const LANGUAGE_LABELS = {
  en: "English (EN)",
  hi: "Hindi (HI)",
  te: "Telugu (TE)",
};

function getInitials(name) {
  if (!name || typeof name !== "string") return "RV";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function CustomerProfile() {
  const { user, logout } = useAuth();
  const token = useAuthStore((s) => s.token);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const [profile, setProfile] = useState(user || null);
  const [loading, setLoading] = useState(!user);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const fetchProfile = async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
      setStatusMessage("");
    }
    setError("");
    try {
      const freshUser = await authService.me();
      setProfile(freshUser);
      if (token && freshUser) {
        setAuth(token, freshUser);
      }
      if (isManual) {
        setStatusMessage("Account details synced from server.");
      }
    } catch (ex) {
      setError(errorMessage(ex));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchProfile(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = () => {
    navigate("/", { replace: true });
    logout();
  };

  if (loading && !profile) {
    return (
      <div className={styles.card}>
        <Loader label="Loading your profile details..." />
      </div>
    );
  }

  const displayUser = profile || user || {};
  const roleLabel = ROLE_LABELS[displayUser.role] || displayUser.role || "Customer";
  const langLabel =
    LANGUAGE_LABELS[(displayUser.language || "").toLowerCase()] ||
    (displayUser.language ? displayUser.language.toUpperCase() : "Not specified");

  return (
    <div className={styles.profileGrid}>
      {/* ── Left Column: Customer Profile Details (GET /api/v1/auth/me) ── */}
      <section className={styles.card} aria-labelledby="customer-profile-name">
        {error && (
          <div className={styles.alertBox} role="alert">
            ⚠ {error}
          </div>
        )}

        <div className={styles.identityBanner}>
          <div className={styles.avatarWrap}>
            <div className={styles.avatarCircle} aria-hidden="true">
              {getInitials(displayUser.name)}
            </div>
            <div>
              <h2 id="customer-profile-name" className={styles.userName}>
                {displayUser.name || "Roamy Vibes Guest"}
              </h2>
              <p className={styles.userEmailLead}>{displayUser.email || "—"}</p>
            </div>
          </div>

          <div className={styles.statusRow}>
            <span className={styles.roleBadge}>{roleLabel}</span>
            <span className={styles.activeBadge}>
              {displayUser.is_active === false ? "Inactive" : "Active Account"}
            </span>
          </div>
        </div>

        <span className={styles.sectionEyebrow}>Personal &amp; Account Information</span>

        <div className={styles.detailsGrid}>
          <div className={styles.detailItem}>
            <span className={styles.detailIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </span>
            <div>
              <span className={styles.detailLabel}>Full Name</span>
              <span className={styles.detailValue}>{displayUser.name || "Not provided"}</span>
            </div>
          </div>

          <div className={styles.detailItem}>
            <span className={styles.detailIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </span>
            <div>
              <span className={styles.detailLabel}>Email Address</span>
              <span className={styles.detailValue}>{displayUser.email || "Not provided"}</span>
            </div>
          </div>

          <div className={styles.detailItem}>
            <span className={styles.detailIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </span>
            <div>
              <span className={styles.detailLabel}>Phone Number</span>
              <span
                className={`${styles.detailValue} ${!displayUser.mobile ? styles.mutedValue : ""}`}
              >
                {displayUser.mobile || "Not provided"}
              </span>
            </div>
          </div>

          <div className={styles.detailItem}>
            <span className={styles.detailIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
            </span>
            <div>
              <span className={styles.detailLabel}>Language Preference</span>
              <span className={styles.detailValue}>{langLabel}</span>
            </div>
          </div>

          <div className={styles.detailItem}>
            <span className={styles.detailIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </span>
            <div>
              <span className={styles.detailLabel}>Member Since</span>
              <span className={styles.detailValue}>
                {displayUser.created_at ? formatDate(displayUser.created_at) : "Active member"}
              </span>
            </div>
          </div>

          <div className={styles.detailItem}>
            <span className={styles.detailIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </span>
            <div>
              <span className={styles.detailLabel}>Account ID</span>
              <span className={styles.detailValue}>
                {displayUser.id ? `#${displayUser.id}` : "—"}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.cardActionsRow}>
          <span className={styles.syncNote}>
            {statusMessage || "Synced with your authenticated Roamy Vibes account."}
          </span>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={() => fetchProfile(true)}
            disabled={refreshing}
          >
            <span>{refreshing ? "Refreshing..." : "Refresh Profile Data"}</span>
          </button>
        </div>
      </section>

      {/* ── Right Column: Account Settings, Concierge & Session ── */}
      <aside className={styles.sideStack} aria-label="Account settings and shortcuts">
        <div className={styles.accountCard}>
          <span className={styles.sectionEyebrow}>Account Settings</span>
          <h3 className={styles.accountTitle}>Profile &amp; Security Controls</h3>
          <p className={styles.accountDesc}>
            Manage your Roamy Vibes portal navigation or request verified account updates through
            our travel desk.
          </p>

          <div className={styles.noticeBox}>
            Self-service profile editing and password change are not yet enabled in the customer
            API. To update your registered phone number or name, please message our concierge team.
          </div>

          <div className={styles.quickLinksList}>
            <Link to="/portal" className={styles.quickLinkItem}>
              <span>My Travel Bookings</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
            <Link to="/wishlist" className={styles.quickLinkItem}>
              <span>Saved Wishlist</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
            <Link to="/contact" className={styles.quickLinkItem}>
              <span>Request Account Detail Update</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>

        <div className={styles.logoutPanel}>
          <h3 className={styles.logoutTitle}>Account Session</h3>
          <p className={styles.logoutDesc}>
            Sign out of your customer portal session on this device when you finish reviewing your
            bookings.
          </p>
          <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
            Sign Out of Portal
          </button>
        </div>
      </aside>
    </div>
  );
}
