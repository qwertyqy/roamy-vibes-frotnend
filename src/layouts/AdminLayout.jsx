import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";
import useAuth from "../hooks/useAuth";
import { useTheme } from "../context/ThemeContext";
import {
  listAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "../services/adminNotifications.service";
import styles from "../components/layout/AdminShell.module.css";

const ROUTE_TITLES = [
  { prefix: "/admin/destinations", label: "Destinations" },
  { prefix: "/admin/categories", label: "Categories" },
  { prefix: "/admin/packages", label: "Packages" },
  { prefix: "/admin/departures/", label: "Departure Details" },
  { prefix: "/admin/departures", label: "Group Departures" },
  { prefix: "/admin/tour-tags", label: "Tour Tags" },
  { prefix: "/admin/departure-cities", label: "Departure Cities" },
  { prefix: "/admin/tour-leaders", label: "Tour Leaders" },
  { prefix: "/admin/languages", label: "Languages" },
  { prefix: "/admin/group-requests", label: "Group Requests" },
  { prefix: "/admin/requests", label: "Group Requests" },
  { prefix: "/admin/display-settings", label: "Display Settings" },
  { prefix: "/admin/ai-receptionist-settings", label: "AI Receptionist · Integration Settings" },
  { prefix: "/admin/reports", label: "Reports" },
  { prefix: "/admin/leads", label: "Leads" },
  { prefix: "/admin/bookings", label: "Bookings" },
  { prefix: "/admin/users", label: "Employees & Users" },
];

const DASHBOARD_ALLOWED_ROLES = new Set([
  "SUPER_ADMIN",
  "ADMIN",
  "SALES_EXECUTIVE",
  "TRAVEL_PLANNER",
  "FINANCE",
]);

function resolvePageTitle(pathname) {
  if (pathname === "/admin" || pathname === "/admin/") {
    return "Executive Dashboard";
  }
  const found = ROUTE_TITLES.find((r) => pathname.startsWith(r.prefix));
  return found ? found.label : "Admin Portal";
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);
  const [notifError, setNotifError] = useState("");
  const notifRef = useRef(null);

  const pageTitle = resolvePageTitle(location.pathname);

  const handleLogout = () => {
    navigate("/", { replace: true });
    logout();
  };

  // Close mobile drawer and notification menu on route transition
  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [location.pathname, location.search]);

  // Escape key closes drawer or notification dropdown
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Outside click closes notification dropdown
  useEffect(() => {
    const onClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Load real persistent notifications from /admin/notifications when role permits
  useEffect(() => {
    let active = true;
    if (!user?.role || !DASHBOARD_ALLOWED_ROLES.has(user.role)) {
      setNotifications([]);
      setUnreadCount(0);
      setNotifError("");
      return undefined;
    }
    setNotifLoading(true);
    setNotifError("");
    listAdminNotifications()
      .then((res) => {
        if (!active) return;
        setNotifications(Array.isArray(res?.items) ? res.items : []);
        setUnreadCount(typeof res?.unread_count === "number" ? res.unread_count : 0);
      })
      .catch(() => {
        if (active) {
          setNotifError("Unable to load notifications.");
        }
      })
      .finally(() => {
        if (active) setNotifLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.role, user?.id, location.pathname]);

  const handleNotificationClick = async (item) => {
    if (!item || notifBusy) return;
    setNotifError("");
    if (!item.is_read) {
      setNotifBusy(true);
      try {
        const res = await markAdminNotificationRead(item.key);
        setNotifications((prev) =>
          prev.map((n) => (n.key === item.key ? { ...n, is_read: true } : n))
        );
        if (typeof res?.unread_count === "number") {
          setUnreadCount(res.unread_count);
        } else {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
      } catch {
        setNotifError("Failed to mark notification as read.");
        setNotifBusy(false);
        return;
      }
      setNotifBusy(false);
    }
    setNotifOpen(false);
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (notifBusy || unreadCount === 0) return;
    setNotifBusy(true);
    setNotifError("");
    try {
      const res = await markAllAdminNotificationsRead();
      if (Array.isArray(res?.items)) {
        setNotifications(res.items);
      } else {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      }
      setUnreadCount(typeof res?.unread_count === "number" ? res.unread_count : 0);
    } catch {
      setNotifError("Failed to mark all notifications as read.");
    } finally {
      setNotifBusy(false);
    }
  };

  const canViewNotifications = Boolean(user?.role && DASHBOARD_ALLOWED_ROLES.has(user.role));
  const userInitial = (user?.name || "A").trim().charAt(0).toUpperCase();

  return (
    <div className={styles.adminShell}>
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className={styles.mainColumn}>
        {/* Premium Admin Topbar */}
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.mobileMenuBtn}
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <div className={styles.breadcrumbWrap}>
              <div className={styles.breadcrumbTrail}>
                <span>Admin Portal</span>
                <span aria-hidden="true">/</span>
                <span className={styles.breadcrumbCurrent}>{pageTitle}</span>
              </div>
              <div className={styles.topbarPageTitle}>{pageTitle}</div>
            </div>
          </div>

          <div className={styles.topbarRight}>
            {/* Real Operational Notifications Indicator */}
            {canViewNotifications && (
              <div className={styles.notifWrapper} ref={notifRef}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label={`Operational alerts: ${unreadCount}`}
                  aria-expanded={notifOpen}
                  title="Notifications"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {unreadCount > 0 && <span className={styles.notifCount}>{unreadCount}</span>}
                </button>

                {notifOpen && (
                  <div className={styles.notifPopover} role="region" aria-label="Operational notifications">
                    <div className={styles.notifHeader}>
                      <div className={styles.notifHeaderLeft}>
                        <span>Notifications</span>
                        <span className={styles.notifBadge}>{unreadCount}</span>
                      </div>
                      <button
                        type="button"
                        className={styles.notifMarkAllBtn}
                        onClick={handleMarkAllRead}
                        disabled={notifBusy || unreadCount === 0}
                      >
                        {notifBusy ? "Updating..." : "Mark All Read"}
                      </button>
                    </div>
                    {notifError && (
                      <div className={styles.notifError} role="alert">
                        {notifError}
                      </div>
                    )}
                    <div className={styles.notifList}>
                      {notifLoading ? (
                        <div className={styles.notifEmpty}>Loading notifications...</div>
                      ) : notifications.length > 0 ? (
                        notifications.map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            className={`${styles.notifItem} ${
                              item.is_read ? styles.notifItemRead : styles.notifItemUnread
                            }`}
                            onClick={() => handleNotificationClick(item)}
                            disabled={notifBusy}
                          >
                            <div className={styles.notifItemContent}>
                              <span className={styles.notifItemTitle}>
                                {!item.is_read && <span className={styles.notifUnreadDot} aria-hidden="true" />}
                                {item.title}
                              </span>
                              <span className={styles.notifItemSub}>{item.message}</span>
                            </div>
                            <span className={styles.notifStatusTag}>
                              {item.is_read ? "Read" : "New"}
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className={styles.notifEmpty}>
                          All monitored operational items are on track.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Theme Toggle (reuses existing ThemeContext) */}
            <button
              type="button"
              className={styles.iconBtn}
              onClick={toggle}
              aria-label="Toggle theme"
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            >
              {theme === "light" ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

            {/* User & Role Badge */}
            <div className={styles.userChip}>
              <span className={styles.userAvatar} aria-hidden="true">{userInitial}</span>
              <span className={styles.userName}>{user?.name}</span>
              <span className={styles.roleBadge}>{user?.role}</span>
            </div>

            {/* Preserved Logout Action */}
            <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span className={styles.logoutText}>Logout</span>
            </button>
          </div>
        </header>

        {/* Independently Scrollable Page Workspace */}
        <main className={styles.contentScroll}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
