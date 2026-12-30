import { Link } from "react-router-dom";
import useApi from "../../hooks/useApi";
import useAuth from "../../hooks/useAuth";
import { dashboardStats } from "../../services/lead.service";
import { formatDate, formatINR } from "../../utils/formatter";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import styles from "./Dashboard.module.css";

function KpiIcon({ name }) {
  const props = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  switch (name) {
    case "enquiries":
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "newLeads":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
          <line x1="20" y1="8" x2="20" y2="14" />
          <line x1="23" y1="11" x2="17" y2="11" />
        </svg>
      );
    case "converted":
      return (
        <svg {...props}>
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      );
    case "followups":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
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
    case "revenue":
      return (
        <svg {...props}>
          <path d="M6 3h12" />
          <path d="M6 8h12" />
          <path d="m6 13 8.5 8" />
          <path d="M6 13h3a4 4 0 0 0 0-8" />
        </svg>
      );
    case "conversion":
      return (
        <svg {...props}>
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        </svg>
      );
    default:
      return null;
  }
}

export default function Dashboard() {
  const { user } = useAuth();
  const userRole = user?.role;
  const { data, loading, error, run } = useApi(() => dashboardStats(), []);

  if (loading) return <Loader label="Loading executive dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={run} />;

  const totalEnquiries = data.total_enquiries ?? 0;
  const newLeads = data.new_leads ?? 0;
  const convertedLeads = data.converted_leads ?? 0;
  const pendingFollowups = data.pending_followups ?? 0;
  const totalBookings = data.total_bookings ?? 0;
  const revenue = data.revenue ?? 0;
  const conversionRate = Math.min(100, Math.max(0, Number(data.conversion_rate) || 0));

  const newLeadShare =
    totalEnquiries > 0 ? Math.round((newLeads / totalEnquiries) * 100) : null;

  const leadCards = [
    {
      label: "Total Enquiries",
      value: totalEnquiries,
      meta: "All captured enquiries",
      icon: "enquiries",
      iconCls: styles.iconTeal,
      to: "/admin/leads",
    },
    {
      label: "New Leads",
      value: newLeads,
      meta: newLeadShare !== null ? `${newLeadShare}% of enquiries` : "Awaiting first touch",
      icon: "newLeads",
      iconCls: styles.iconBlue,
      to: "/admin/leads",
    },
    {
      label: "Converted Leads",
      value: convertedLeads,
      meta: "Status booked",
      icon: "converted",
      iconCls: styles.iconEmerald,
      to: "/admin/leads",
    },
    {
      label: "Pending Follow-ups",
      value: pendingFollowups,
      meta: "Contacted & qualified",
      icon: "followups",
      iconCls: styles.iconAmber,
      to: "/admin/leads",
    },
  ];

  const revenueCards = [
    {
      label: "Total Bookings",
      value: totalBookings,
      meta: "Confirmed & active reservations",
      icon: "bookings",
      iconCls: styles.iconNavy,
      to: "/admin/bookings",
    },
    {
      label: "Revenue",
      value: formatINR(revenue),
      meta: "Total collected booking payments",
      icon: "revenue",
      iconCls: styles.iconGold,
      featured: true,
      to: "/admin/bookings",
    },
    {
      label: "Conversion Rate",
      value: `${data.conversion_rate ?? 0}%`,
      meta: `${convertedLeads} converted of ${totalEnquiries} enquiries`,
      icon: "conversion",
      iconCls: styles.iconTeal,
      progress: conversionRate,
      to: "/admin/reports",
    },
  ];

  const quickShortcuts = [
    { to: "/admin/packages", label: "Packages", sub: "Catalog & itineraries", roles: ["SUPER_ADMIN", "ADMIN", "TRAVEL_PLANNER", "CONTENT_EDITOR"] },
    { to: "/admin/destinations", label: "Destinations", sub: "Countries, states & cities", roles: ["SUPER_ADMIN", "ADMIN", "CONTENT_EDITOR"] },
    { to: "/admin/departures", label: "Group Departures", sub: "Batches & seat capacity", roles: ["SUPER_ADMIN", "ADMIN", "TRAVEL_PLANNER"] },
    { to: "/admin/leads", label: "Leads Pipeline", sub: "Enquiries & follow-ups", roles: ["SUPER_ADMIN", "ADMIN", "SALES_EXECUTIVE", "TRAVEL_PLANNER"] },
    { to: "/admin/bookings", label: "Bookings", sub: "Reservations & payments", roles: ["SUPER_ADMIN", "ADMIN", "FINANCE", "TRAVEL_PLANNER", "SALES_EXECUTIVE"] },
    { to: "/admin/reports", label: "Reports", sub: "Revenue & conversion", roles: ["SUPER_ADMIN", "ADMIN", "FINANCE"] },
  ].filter((s) => !userRole || s.roles.includes(userRole));

  const funnelBase = Math.max(totalEnquiries, 1);
  const newPct = Math.round((newLeads / funnelBase) * 100);
  const followPct = Math.round((pendingFollowups / funnelBase) * 100);
  const convPct = Math.round((convertedLeads / funnelBase) * 100);

  const atRiskList = data.departures_at_risk || [];
  const startingWeekList = data.starting_this_week || [];
  const attentionTotal = data.needs_attention?.total_count ?? 0;

  return (
    <div className={styles.dashboardWrap}>
      {/* ── 1. Executive Header ──────────────────────────────────────────── */}
      <header className={styles.heroHeader}>
        <div className={styles.heroAccentBar} aria-hidden="true" />
        <div className={styles.heroTitleGroup}>
          <div className={styles.heroEyebrow}>
            <span className={styles.heroDot} aria-hidden="true" />
            <span>Roamy Vibes Control Center</span>
          </div>
          <h1 className={styles.pageTitle}>Executive Dashboard</h1>
          <p className={styles.pageSubtitle}>
            Live overview of customer enquiries, booking revenue, conversion rate, and upcoming group departures.
          </p>
        </div>

        <Link to="/admin/reports" className={styles.reportsBtn}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 20V10M12 20V4M6 20v-6" />
          </svg>
          <span>View Detailed Reports</span>
          <span className={styles.reportsBtnArrow} aria-hidden="true">
            &rarr;
          </span>
        </Link>
      </header>

      {/* ── 2. Seven KPI Summary Cards ───────────────────────────────────── */}
      <section className={styles.kpiSection} aria-label="Executive KPI Summary">
        <div className={styles.kpiRowLead}>
          {leadCards.map((card) => (
            <Link key={card.label} to={card.to} className={`${styles.kpiCard} ${styles.kpiCardLink}`}>
              <div className={styles.kpiTop}>
                <span className={styles.kpiLabel}>{card.label}</span>
                <span className={`${styles.kpiIconBox} ${card.iconCls}`}>
                  <KpiIcon name={card.icon} />
                </span>
              </div>
              <div className={styles.kpiValue}>{card.value}</div>
              <div className={styles.kpiFooter}>
                <span className={styles.kpiMeta}>{card.meta}</span>
              </div>
            </Link>
          ))}
        </div>

        <div className={styles.kpiRowRevenue}>
          {revenueCards.map((card) => (
            <Link
              key={card.label}
              to={card.to}
              className={`${styles.kpiCard} ${styles.kpiCardLink} ${card.featured ? styles.kpiCardRevenue : ""}`}
            >
              <div className={styles.kpiTop}>
                <span className={styles.kpiLabel}>{card.label}</span>
                <span className={`${styles.kpiIconBox} ${card.iconCls}`}>
                  <KpiIcon name={card.icon} />
                </span>
              </div>
              <div className={styles.kpiValue}>{card.value}</div>
              <div className={styles.kpiFooter}>
                {card.progress !== undefined && (
                  <div
                    className={styles.convTrack}
                    role="progressbar"
                    aria-valuenow={card.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Lead conversion rate ${card.progress}%`}
                  >
                    <div className={styles.convFill} style={{ width: `${card.progress}%` }} />
                  </div>
                )}
                <span className={styles.kpiMeta}>{card.meta}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── 2B. Lead Funnel & Quick Management Shortcuts ────────────────── */}
      <section className={styles.funnelShortcutsGrid} aria-label="Pipeline Breakdown and Quick Actions">
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>Enquiry Conversion Funnel</h2>
              <p className={styles.panelSubtitle}>Distribution across {totalEnquiries} total enquiries</p>
            </div>
          </div>
          <div className={styles.funnelBars}>
            <div className={styles.funnelRow}>
              <div className={styles.funnelRowMeta}>
                <span>New Leads</span>
                <strong>{newLeads} ({newPct}%)</strong>
              </div>
              <div className={styles.funnelTrack}>
                <div className={`${styles.funnelFill} ${styles.funnelBlue}`} style={{ width: `${newPct}%` }} />
              </div>
            </div>
            <div className={styles.funnelRow}>
              <div className={styles.funnelRowMeta}>
                <span>Pending Follow-ups</span>
                <strong>{pendingFollowups} ({followPct}%)</strong>
              </div>
              <div className={styles.funnelTrack}>
                <div className={`${styles.funnelFill} ${styles.funnelAmber}`} style={{ width: `${followPct}%` }} />
              </div>
            </div>
            <div className={styles.funnelRow}>
              <div className={styles.funnelRowMeta}>
                <span>Converted to Bookings</span>
                <strong>{convertedLeads} ({convPct}%)</strong>
              </div>
              <div className={styles.funnelTrack}>
                <div className={`${styles.funnelFill} ${styles.funnelTeal}`} style={{ width: `${convPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <h2 className={styles.panelTitle}>Quick Management</h2>
              <p className={styles.panelSubtitle}>Jump directly to permitted admin modules</p>
            </div>
          </div>
          <div className={styles.shortcutsGrid}>
            {quickShortcuts.map((s) => (
              <Link key={s.to} to={s.to} className={styles.shortcutCard}>
                <div className={styles.shortcutTitle}>{s.label}</div>
                <div className={styles.shortcutSub}>{s.sub}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── 3. Needs Attention (Group Tours) ─────────────────────────────── */}
      {data.needs_attention && (
        <section
          className={`${styles.panel} ${styles.attentionPanel} ${
            attentionTotal === 0 ? styles.attentionPanelClear : ""
          }`}
          aria-labelledby="needs-attention-title"
        >
          <div className={styles.panelHeader}>
            <div className={styles.panelTitleRow}>
              <span
                className={`${styles.sectionIcon} ${
                  attentionTotal > 0 ? styles.iconAmber : styles.iconEmerald
                }`}
                aria-hidden="true"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </span>
              <div>
                <h2 id="needs-attention-title" className={styles.panelTitle}>
                  Needs Attention (Group Tours)
                </h2>
                <p className={styles.panelSubtitle}>
                  Real-time operational alerts requiring coordinator or sales action
                </p>
              </div>
            </div>

            <span
              className={`${styles.pillBadge} ${
                attentionTotal > 0 ? styles.pillWarn : styles.pillSuccess
              }`}
            >
              {attentionTotal} action item(s)
            </span>
          </div>

          <div className={styles.alertsGrid}>
            {data.needs_attention.items?.map((item) => {
              const isActive = item.count > 0;
              const badgeCls = !isActive
                ? styles.pillNeutral
                : item.severity === "high"
                ? styles.pillDanger
                : item.severity === "medium"
                ? styles.pillWarn
                : styles.pillInfo;

              const dotCls = !isActive
                ? styles.dotMuted
                : item.severity === "high"
                ? styles.dotHigh
                : item.severity === "medium"
                ? styles.dotMedium
                : styles.dotLow;

              const cardHighlightCls = isActive
                ? item.severity === "high"
                  ? styles.alertCardActiveHigh
                  : styles.alertCardActive
                : "";

              return (
                <Link
                  key={item.key}
                  to={item.link}
                  className={`${styles.alertCard} ${cardHighlightCls}`}
                >
                  <div className={styles.alertLeft}>
                    <span className={`${styles.severityDot} ${dotCls}`} aria-hidden="true" />
                    <span
                      className={`${styles.alertLabel} ${
                        isActive ? styles.alertLabelActive : ""
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>

                  <div className={styles.alertRight}>
                    <span className={`${styles.alertCountBadge} ${badgeCls}`}>
                      {item.count}
                    </span>
                    <svg
                      className={styles.alertChevron}
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── 4. Group Departure Operational Panels ────────────────────────── */}
      <div className={styles.opsGrid}>
        {/* Card 1: Departures At Risk */}
        <section
          className={`${styles.panel} ${styles.riskPanel} ${
            atRiskList.length > 0 ? styles.riskPanelActive : ""
          }`}
          aria-labelledby="departures-risk-title"
        >
          <div className={styles.panelHeader}>
            <div className={styles.panelTitleRow}>
              <span
                className={`${styles.sectionIcon} ${
                  atRiskList.length > 0 ? styles.pillDanger : styles.iconEmerald
                }`}
                aria-hidden="true"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </span>
              <div>
                <h2 id="departures-risk-title" className={styles.panelTitle}>
                  Departures at Risk
                </h2>
                <p className={styles.panelSubtitle}>
                  Starting in &le;14 days under minimum group size
                </p>
              </div>
            </div>

            <span
              className={`${styles.pillBadge} ${
                atRiskList.length > 0 ? styles.pillDanger : styles.pillSuccess
              }`}
            >
              {atRiskList.length} at risk
            </span>
          </div>

          {atRiskList.length === 0 ? (
            <div className={`${styles.emptyStateBox} ${styles.emptyStateSuccess}`}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span>All upcoming departures have met their group minimums.</span>
            </div>
          ) : (
            <div className={styles.opsList}>
              {atRiskList.map((d) => (
                <article key={d.id} className={styles.opsCard}>
                  <div className={styles.opsCardTop}>
                    <div>
                      <div className={styles.opsPkgTitle}>{d.package_title}</div>
                      <div className={styles.opsMeta}>
                        {formatDate(d.start_date)} · From {d.departure_city} · T-{d.days_to_start} days
                      </div>
                    </div>
                  </div>
                  <div className={styles.opsBottomRow}>
                    <span className={styles.riskShortageText}>
                      Only {d.booked} of {d.min_group_size} booked
                    </span>
                    <div className={styles.suggestionGroup}>
                      {d.suggestions?.map((s) => (
                        <span key={s} className={styles.suggestionPill}>
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Card 2: Departures Starting This Week */}
        <section
          className={`${styles.panel} ${styles.weekPanel}`}
          aria-labelledby="starting-week-title"
        >
          <div className={styles.panelHeader}>
            <div className={styles.panelTitleRow}>
              <span className={`${styles.sectionIcon} ${styles.iconTeal}`} aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
              </span>
              <div>
                <h2 id="starting-week-title" className={styles.panelTitle}>
                  Starting This Week
                </h2>
                <p className={styles.panelSubtitle}>
                  Departures leaving within the next 7 days
                </p>
              </div>
            </div>

            <span className={`${styles.pillBadge} ${styles.pillInfo}`}>
              {startingWeekList.length} departures
            </span>
          </div>

          {startingWeekList.length === 0 ? (
            <div className={styles.emptyStateBox}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>No departures scheduled to leave this week.</span>
            </div>
          ) : (
            <div className={styles.opsList}>
              {startingWeekList.map((d) => {
                const fillPct = Math.min(100, Math.max(0, Number(d.fill_rate_percent) || 0));
                return (
                  <article key={d.id} className={styles.opsCard}>
                    <div className={styles.opsCardTop}>
                      <div>
                        <div className={styles.opsPkgTitle}>{d.package_title}</div>
                        <div className={styles.opsMeta}>
                          {formatDate(d.start_date)} ({d.departure_city}) · Guide:{" "}
                          {d.tour_leader_name}
                        </div>
                      </div>
                      <span className={styles.fillPctPill}>{d.fill_rate_percent}% full</span>
                    </div>
                    <div
                      className={styles.weekProgressTrack}
                      role="progressbar"
                      aria-valuenow={fillPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Fill rate for ${d.package_title}: ${d.fill_rate_percent}%`}
                    >
                      <div className={styles.weekProgressFill} style={{ width: `${fillPct}%` }} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
