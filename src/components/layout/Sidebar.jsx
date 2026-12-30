import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import styles from "./AdminShell.module.css";

function NavIcon({ name }) {
  const common = {
    className: styles.navIcon,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.9",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };
  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "destinations":
      return (
        <svg {...common}>
          <path d="M12 22s7-7.4 7-13a7 7 0 1 0-14 0c0 5.6 7 13 7 13z" />
          <circle cx="12" cy="9" r="2.5" />
        </svg>
      );
    case "categories":
      return (
        <svg {...common}>
          <path d="M4 6h16M4 12h10M4 18h6" />
        </svg>
      );
    case "packages":
      return (
        <svg {...common}>
          <path d="M6 7h12l1 13H5L6 7z" />
          <path d="M9 7V5a3 3 0 0 1 6 0v2" />
        </svg>
      );
    case "departures":
      return (
        <svg {...common}>
          <rect x="3" y="4" width="18" height="17" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "tags":
      return (
        <svg {...common}>
          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
          <circle cx="7" cy="7" r="1.5" />
        </svg>
      );
    case "cities":
      return (
        <svg {...common}>
          <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4" />
        </svg>
      );
    case "leaders":
      return (
        <svg {...common}>
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
    case "languages":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14.5 14.5 0 0 0 0 18M12 3a14.5 14.5 0 0 1 0 18" />
        </svg>
      );
    case "requests":
      return (
        <svg {...common}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "pageSettings":
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M9 13h6M9 17h4" />
        </svg>
      );
    case "leads":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
          <path d="M20 8v6M23 11h-6" />
        </svg>
      );
    case "bookings":
      return (
        <svg {...common}>
          <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V9z" />
        </svg>
      );
    case "reports":
      return (
        <svg {...common}>
          <path d="M18 20V10M12 20V4M6 20v-6" />
        </svg>
      );
    case "display":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09c-.658.003-1.25.396-1.51 1z" />
        </svg>
      );
    case "images":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="M21 15l-5-5L5 21" />
        </svg>
      );
    case "users":
      return (
        <svg {...common}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    default:
      return null;
  }
}

const NAV_GROUPS = [
  {
    id: "overview",
    label: "Overview",
    collapsible: false,
    items: [
      { to: "/admin", label: "Dashboard", end: true, icon: "dashboard" },
    ],
  },
  {
    id: "catalog",
    label: "Catalog",
    collapsible: false,
    items: [
      { to: "/admin/destinations", label: "Destinations", roles: ["SUPER_ADMIN", "ADMIN", "CONTENT_EDITOR"], icon: "destinations" },
      { to: "/admin/categories", label: "Categories", roles: ["SUPER_ADMIN", "ADMIN", "CONTENT_EDITOR"], icon: "categories" },
      { to: "/admin/packages", label: "Packages", roles: ["SUPER_ADMIN", "ADMIN", "TRAVEL_PLANNER", "CONTENT_EDITOR"], icon: "packages" },
    ],
  },
  {
    id: "group-tours",
    label: "Group Tours",
    collapsible: true,
    items: [
      { to: "/admin/departures", label: "Departures", roles: ["SUPER_ADMIN", "ADMIN", "TRAVEL_PLANNER"], icon: "departures", isSub: true },
      { to: "/admin/tour-tags", label: "Tags", roles: ["SUPER_ADMIN", "ADMIN", "CONTENT_EDITOR"], icon: "tags", isSub: true },
      { to: "/admin/departure-cities", label: "Departure Cities", roles: ["SUPER_ADMIN", "ADMIN", "TRAVEL_PLANNER"], icon: "cities", isSub: true },
      { to: "/admin/tour-leaders", label: "Tour Leaders", roles: ["SUPER_ADMIN", "ADMIN", "TRAVEL_PLANNER"], icon: "leaders", isSub: true },
      { to: "/admin/languages", label: "Languages", roles: ["SUPER_ADMIN"], icon: "languages", isSub: true },
      { to: "/admin/group-requests", label: "Requests", roles: ["SUPER_ADMIN", "ADMIN", "SALES_EXECUTIVE"], icon: "requests", isSub: true },
    ],
  },
  {
    id: "sales-bookings",
    label: "Sales & Bookings",
    collapsible: false,
    items: [
      { to: "/admin/leads", label: "Leads", roles: ["SUPER_ADMIN", "ADMIN", "SALES_EXECUTIVE", "TRAVEL_PLANNER"], icon: "leads" },
      { to: "/admin/bookings", label: "Bookings", roles: ["SUPER_ADMIN", "ADMIN", "FINANCE", "TRAVEL_PLANNER", "SALES_EXECUTIVE"], icon: "bookings" },
      { to: "/admin/reports", label: "Reports", roles: ["SUPER_ADMIN", "ADMIN", "FINANCE"], icon: "reports" },
    ],
  },
  {
    id: "ai-receptionist",
    label: "AI Receptionist",
    collapsible: false,
    items: [
      {
        to: "/admin/ai-receptionist-settings",
        label: "Integration Settings",
        roles: ["SUPER_ADMIN"],
        icon: "pageSettings",
      },
    ],
  },
  {
    id: "system",
    label: "System",
    collapsible: false,
    items: [
      { to: "/admin/display-settings", label: "Display Settings", roles: ["SUPER_ADMIN", "ADMIN"], icon: "display" },
      { to: "/admin/users", label: "Employees", roles: ["SUPER_ADMIN", "ADMIN"], icon: "users" },
    ],
  },
];

export default function Sidebar({ mobileOpen = false, onClose }) {
  const { user } = useAuth();
  const userRole = user?.role;
  const location = useLocation();
  const [groupToursOpen, setGroupToursOpen] = useState(true);

  const isGroupToursRoute = [
    "/admin/departures",
    "/admin/tour-tags",
    "/admin/departure-cities",
    "/admin/tour-leaders",
    "/admin/languages",
    "/admin/group-requests",
    "/admin/requests",
  ].some((prefix) => location.pathname.startsWith(prefix));

  useEffect(() => {
    if (isGroupToursRoute) {
      setGroupToursOpen(true);
    }
  }, [isGroupToursRoute]);

  const handleLinkClick = () => {
    if (typeof onClose === "function") onClose();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className={styles.mobileBackdrop}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}
        aria-label="Super Admin Navigation"
      >
        {/* 1. Fixed Sidebar Header */}
        <div className={styles.sidebarHeader}>
          <NavLink to="/admin" className={styles.brandWrap} onClick={handleLinkClick}>
            <div className={styles.brandMark}>
              <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <circle cx="14" cy="14" r="12.5" stroke="#d9b56d" strokeWidth="1.5" strokeDasharray="3 2" />
                <polygon points="14,4.5 16.3,12 23.5,14 16.3,16 14,23.5 11.7,16 4.5,14 11.7,12" fill="#1cc2d4" />
                <circle cx="14" cy="14" r="2.2" fill="#ffffff" />
              </svg>
            </div>
            <div className={styles.brandTextWrap}>
              <span className={styles.brandTitle}>
                Roamy <span className={styles.brandAccent}>Vibes</span>
              </span>
              <span className={styles.brandSubtitle}>Admin Console</span>
            </div>
          </NavLink>

          <button
            type="button"
            className={styles.mobileCloseBtn}
            onClick={onClose}
            aria-label="Close admin menu"
          >
            ✕
          </button>
        </div>

        {/* 2. Independently Scrollable Module List */}
        <nav className={styles.sidebarNav} aria-label="Admin Modules">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter(
              (item) => !item.roles || item.roles.includes(userRole)
            );
            if (visibleItems.length === 0) return null;

            const isExpanded = !group.collapsible || groupToursOpen;

            return (
              <div key={group.id} className={styles.navGroup}>
                {group.collapsible ? (
                  <button
                    type="button"
                    className={styles.groupToggle}
                    onClick={() => setGroupToursOpen((prev) => !prev)}
                    aria-expanded={isExpanded}
                  >
                    <span>{group.label}</span>
                    <svg
                      className={`${styles.groupChevron} ${isExpanded ? styles.groupChevronOpen : ""}`}
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ) : (
                  <div className={styles.groupLabel}>{group.label}</div>
                )}

                {isExpanded && (
                  <div className={styles.groupItems}>
                    {visibleItems.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={handleLinkClick}
                        className={({ isActive }) =>
                          `${styles.navLink} ${item.isSub ? styles.navLinkSub : ""} ${isActive ? styles.navLinkActive : ""}`
                        }
                      >
                        <NavIcon name={item.icon} />
                        <span className={styles.navLabel}>{item.label}</span>
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* 3. Fixed Sidebar Footer */}
        <div className={styles.sidebarFooter}>
          <NavLink to="/" className={styles.footerLink} onClick={handleLinkClick}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            <span>Website</span>
          </NavLink>
        </div>
      </aside>
    </>
  );
}
