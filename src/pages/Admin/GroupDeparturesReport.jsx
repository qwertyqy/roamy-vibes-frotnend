import { useCallback, useEffect, useMemo, useState } from "react";
import api, { errorMessage } from "../../services/api";
import { formatDate } from "../../utils/formatter";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import styles from "./GroupDeparturesReport.module.css";

function formatReportINR(value) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function formatMonthLabel(ym) {
  if (!ym || typeof ym !== "string") return "-";
  const parts = ym.split("-");
  if (parts.length !== 2) return ym;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return ym;
  }
  const dt = new Date(Date.UTC(year, monthIdx, 1));
  return dt.toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function getDepartureStatusBadgeClass(status) {
  switch (status) {
    case "GUARANTEED":
      return styles.badgeGuaranteed;
    case "OPEN":
      return styles.badgeOpen;
    case "CANCELLED":
      return styles.badgeRisk;
    default:
      return styles.badgeNeutral;
  }
}

export default function GroupDeparturesReport() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchReport = useCallback(() => {
    setLoading(true);
    setError(null);
    const params = {};
    if (fromDate) params.from_date = fromDate;
    if (toDate) params.to_date = toDate;

    api
      .get("/admin/reports/group-departures", { params })
      .then((res) => {
        setData(res.data);
      })
      .catch((err) => {
        setError(errorMessage(err) || "Failed to load report data");
      })
      .finally(() => setLoading(false));
  }, [fromDate, toDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCSV = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const params = {};
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;

      const res = await api.get("/admin/reports/group-departures/export", {
        params,
        responseType: "blob",
      });

      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "group_departures_report.csv";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      showToast("success", "Group departures report CSV exported.");
    } catch (err) {
      showToast("error", errorMessage(err) || "Failed to export CSV report.");
    } finally {
      setExporting(false);
    }
  };

  const s = data?.summary || {};
  const months = useMemo(() => (Array.isArray(data?.seats_by_month) ? data.seats_by_month : []), [data]);
  const destinations = useMemo(
    () => (Array.isArray(data?.seats_by_destination) ? data.seats_by_destination : []),
    [data]
  );
  const departures = useMemo(() => (Array.isArray(data?.departures) ? data.departures : []), [data]);

  const maxMonthSeats = useMemo(
    () => months.reduce((mx, m) => Math.max(mx, Number(m.seats_sold) || 0), 0),
    [months]
  );
  const maxDestSeats = useMemo(
    () => destinations.reduce((mx, d) => Math.max(mx, Number(d.seats_sold) || 0), 0),
    [destinations]
  );

  const fillRatePct = Math.min(100, Math.max(0, Number(s.overall_fill_rate_percent) || 0));
  const holdConvPct = Math.min(100, Math.max(0, Number(s.hold_to_booking_conversion_rate) || 0));
  const atRiskCount = Number(s.departures_at_risk_count) || 0;
  const totalBookedSeats = Number(s.total_booked_seats) || 0;

  if (loading && !data) return <Loader label="Loading group departures report..." />;
  if (error && !data) return <ErrorState message={error} onRetry={fetchReport} />;

  return (
    <div className={styles.container}>
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.type === "error" ? styles.toastError : styles.toastSuccess
          }`}
          role="status"
          aria-live="polite"
        >
          {toast.msg}
        </div>
      )}

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>Group Departures Report</h1>
          <p className={styles.subtext}>
            Fill rates, revenue analytics, waitlist metrics, and risk management for fixed group tours.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={handleExportCSV}
            disabled={exporting}
            aria-label="Export group departures report as CSV"
          >
            <svg
              className={styles.btnIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>{exporting ? "Exporting..." : "Export CSV"}</span>
          </button>
        </div>
      </div>

      {/* ── Date Filter Toolbar ──────────────────────────────────────────── */}
      <div className={styles.filtersCard} aria-label="Report date range filters">
        <div className={styles.filtersGroup}>
          <div className={styles.filterField}>
            <label htmlFor="report-from-date" className={styles.filterLabel}>
              From
            </label>
            <input
              id="report-from-date"
              type="date"
              className={styles.dateInput}
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="From Date"
            />
          </div>

          <div className={styles.filterField}>
            <label htmlFor="report-to-date" className={styles.filterLabel}>
              To
            </label>
            <input
              id="report-to-date"
              type="date"
              className={styles.dateInput}
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="To Date"
            />
          </div>

          {(fromDate || toDate) && (
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => {
                setFromDate("");
                setToDate("");
              }}
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className={styles.filterMeta}>
          {loading && data && <span className={styles.syncBadge}>Updating report...</span>}
          <span>
            {fromDate || toDate
              ? `Filtered window: ${fromDate ? formatDate(fromDate) : "Any"} → ${
                  toDate ? formatDate(toDate) : "Any"
                }`
              : "Showing all scheduled departures"}
          </span>
        </div>
      </div>

      {error && data && (
        <div style={{ marginBottom: 16 }}>
          <ErrorState message={error} onRetry={fetchReport} />
        </div>
      )}

      {/* ── Summary Stat Cards ───────────────────────────────────────────── */}
      <div className={styles.statsGrid} aria-label="Report summary metrics">
        <div className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Total Departures</span>
            <span className={`${styles.statIcon} ${styles.iconTeal}`} aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </span>
          </div>
          <div className={styles.statValue}>{s.total_departures || 0}</div>
          <div className={styles.statSub}>{s.total_capacity || 0} total capacity</div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Seats Sold &amp; Fill Rate</span>
            <span className={`${styles.statIcon} ${styles.iconEmerald}`} aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="m22 11-3 3-1.5-1.5" />
              </svg>
            </span>
          </div>
          <div className={styles.statValue}>{fillRatePct}%</div>
          <div
            className={styles.miniProgressTrack}
            role="progressbar"
            aria-valuenow={fillRatePct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Overall seat fill rate ${fillRatePct}%`}
          >
            <div
              className={`${styles.miniProgressFill} ${styles.miniProgressEmerald}`}
              style={{ width: `${fillRatePct}%` }}
            />
          </div>
          <div className={styles.statSub}>
            {s.total_booked_seats || 0} of {s.total_capacity || 0} seats booked
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Total Tour Revenue</span>
            <span className={`${styles.statIcon} ${styles.iconRevenue}`} aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 3h12" />
                <path d="M6 8h12" />
                <path d="m6 13 8.5 8" />
                <path d="M6 13h3a4 4 0 0 0 0-8" />
              </svg>
            </span>
          </div>
          <div className={styles.statValue}>{formatReportINR(s.total_revenue_inr || 0)}</div>
          <div className={styles.statSub}>Across confirmed bookings</div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Hold Conversion</span>
            <span className={`${styles.statIcon} ${styles.iconBlue}`} aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
            </span>
          </div>
          <div className={styles.statValue}>{holdConvPct}%</div>
          <div
            className={styles.miniProgressTrack}
            role="progressbar"
            aria-valuenow={holdConvPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Hold to booking conversion rate ${holdConvPct}%`}
          >
            <div
              className={`${styles.miniProgressFill} ${styles.miniProgressBlue}`}
              style={{ width: `${holdConvPct}%` }}
            />
          </div>
          <div className={styles.statSub}>
            {s.converted_holds_count || 0} converted / {s.total_holds_count || 0} held
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Waitlist Demand</span>
            <span className={`${styles.statIcon} ${styles.iconAmber}`} aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </span>
          </div>
          <div className={styles.statValue}>{s.total_waitlist_seats || 0}</div>
          <div className={styles.statSub}>Waiting travellers in queue</div>
        </div>

        <div className={`${styles.statCard} ${atRiskCount > 0 ? styles.statCardRiskActive : ""}`}>
          <div className={styles.statTop}>
            <span className={styles.statLabel}>Departures at Risk</span>
            <span
              className={`${styles.statIcon} ${
                atRiskCount > 0 ? styles.iconDanger : styles.iconNeutral
              }`}
              aria-hidden="true"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </span>
          </div>
          <div
            className={`${styles.statValue} ${atRiskCount > 0 ? styles.statValueDanger : ""}`}
          >
            {atRiskCount}
          </div>
          <div className={styles.statSub}>Under min group size (T-14d)</div>
        </div>
      </div>

      {/* ── Monthly & Destination Analytics Split ────────────────────────── */}
      <div className={styles.splitGrid}>
        <section className={styles.panel} aria-labelledby="panel-monthly-title">
          <div className={styles.panelHeader}>
            <div>
              <h2 id="panel-monthly-title" className={styles.panelTitle}>
                Seats Sold by Month
              </h2>
              <div className={styles.panelSubtitle}>
                Monthly seat volume and booking revenue comparison
              </div>
            </div>
            <span className={styles.panelMetaPill}>
              {months.length} {months.length === 1 ? "month" : "months"}
            </span>
          </div>

          {months.length === 0 ? (
            <div className={styles.emptyPanelState}>
              No monthly departure data available for this date range.
            </div>
          ) : (
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Seats Booked</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {months.map((m) => {
                    const seats = Number(m.seats_sold) || 0;
                    const barPct = maxMonthSeats > 0 ? Math.round((seats / maxMonthSeats) * 100) : 0;
                    const sharePct =
                      totalBookedSeats > 0 ? Math.round((seats / totalBookedSeats) * 100) : 0;
                    return (
                      <tr key={m.month}>
                        <td style={{ fontWeight: 600 }}>{formatMonthLabel(m.month)}</td>
                        <td className={styles.barRowCell}>
                          <div className={styles.barTopLine}>
                            <span className={styles.numCell}>{seats} seats</span>
                            {totalBookedSeats > 0 && (
                              <span className={styles.barShare}>{sharePct}%</span>
                            )}
                          </div>
                          <div className={styles.chartBarTrack} aria-hidden="true">
                            <div
                              className={styles.chartBarFillTeal}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </td>
                        <td className={styles.numCell}>{formatReportINR(m.revenue_inr)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={styles.panel} aria-labelledby="panel-dest-title">
          <div className={styles.panelHeader}>
            <div>
              <h2 id="panel-dest-title" className={styles.panelTitle}>
                Seats Sold by Destination
              </h2>
              <div className={styles.panelSubtitle}>
                Destination demand share and generated tour revenue
              </div>
            </div>
            <span className={styles.panelMetaPill}>
              {destinations.length}{" "}
              {destinations.length === 1 ? "destination" : "destinations"}
            </span>
          </div>

          {destinations.length === 0 ? (
            <div className={styles.emptyPanelState}>
              No destination performance data found for this date range.
            </div>
          ) : (
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Destination</th>
                    <th>Seats Booked</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {destinations.map((d) => {
                    const seats = Number(d.seats_sold) || 0;
                    const barPct = maxDestSeats > 0 ? Math.round((seats / maxDestSeats) * 100) : 0;
                    const sharePct =
                      totalBookedSeats > 0 ? Math.round((seats / totalBookedSeats) * 100) : 0;
                    return (
                      <tr key={d.destination}>
                        <td style={{ fontWeight: 600 }}>{d.destination}</td>
                        <td className={styles.barRowCell}>
                          <div className={styles.barTopLine}>
                            <span className={styles.numCell}>{seats} seats</span>
                            {totalBookedSeats > 0 && (
                              <span className={styles.barShare}>{sharePct}%</span>
                            )}
                          </div>
                          <div className={styles.chartBarTrack} aria-hidden="true">
                            <div
                              className={styles.chartBarFillEmerald}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </td>
                        <td className={styles.numCell}>{formatReportINR(d.revenue_inr)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* ── Departure Performance Manifest ───────────────────────────────── */}
      <section className={styles.panel} aria-labelledby="panel-manifest-title">
        <div className={styles.panelHeader}>
          <div>
            <h2 id="panel-manifest-title" className={styles.panelTitle}>
              Departure Performance Manifest
            </h2>
            <div className={styles.panelSubtitle}>
              Individual departure occupancy, minimum group readiness, waitlist queue, and revenue
            </div>
          </div>
          <span className={styles.panelMetaPill}>
            {departures.length} {departures.length === 1 ? "departure" : "departures"}
          </span>
        </div>

        {departures.length === 0 ? (
          <div className={styles.emptyPanelState}>
            No departures match the selected date range.
          </div>
        ) : (
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Tour Package</th>
                  <th>Dates &amp; City</th>
                  <th>Seats Fill Rate</th>
                  <th>Min Group</th>
                  <th>Revenue</th>
                  <th>Waitlist</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {departures.map((dep) => {
                  const fillPct = Math.min(100, Math.max(0, Number(dep.fill_rate_percent) || 0));
                  const fillBarClass =
                    fillPct >= 75
                      ? styles.fillHigh
                      : fillPct >= 40
                      ? styles.fillMedium
                      : styles.fillLow;
                  const metMinGroup = dep.booked >= dep.min_group_size;

                  return (
                    <tr key={dep.id}>
                      <td>
                        <div className={styles.pkgTitle}>{dep.package_title}</div>
                        <div className={styles.pkgMeta}>
                          {dep.destination} · Guide: {dep.tour_leader_name || "Unassigned"}
                        </div>
                      </td>

                      <td>
                        <div className={styles.dateMain}>
                          {formatDate(dep.start_date)}
                          {dep.end_date && dep.end_date !== dep.start_date
                            ? ` → ${formatDate(dep.end_date)}`
                            : ""}
                        </div>
                        <div className={styles.citySub}>
                          From {dep.departure_city || "TBD"}
                        </div>
                      </td>

                      <td className={styles.fillCell}>
                        <div className={styles.barTopLine}>
                          <span>
                            <strong>{dep.booked}</strong> / {dep.capacity}
                          </span>
                          <span className={styles.barShare}>{dep.fill_rate_percent}%</span>
                        </div>
                        <div
                          className={styles.progressBar}
                          role="progressbar"
                          aria-valuenow={fillPct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`Seat fill rate for ${dep.package_title} on ${dep.start_date}: ${dep.fill_rate_percent}%`}
                        >
                          <div
                            className={`${styles.progressFill} ${fillBarClass}`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </td>

                      <td>
                        {metMinGroup ? (
                          <span className={`${styles.badge} ${styles.badgeMet}`}>
                            <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            <span>Met ({dep.min_group_size})</span>
                          </span>
                        ) : (
                          <span className={`${styles.badge} ${styles.badgeShort}`}>
                            <span>
                              {dep.booked}/{dep.min_group_size}
                            </span>
                          </span>
                        )}
                      </td>

                      <td className={styles.numCell}>{formatReportINR(dep.revenue_inr)}</td>

                      <td>
                        {dep.waitlist_count > 0 ? (
                          <span className={`${styles.badge} ${styles.badgeWaitlist}`}>
                            {dep.waitlist_count} waiting
                          </span>
                        ) : (
                          <span style={{ color: "var(--muted)" }}>—</span>
                        )}
                      </td>

                      <td>
                        <div className={styles.badgeGroup}>
                          {dep.is_at_risk && (
                            <span className={`${styles.badge} ${styles.badgeRisk}`}>
                              <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                                <line x1="12" y1="9" x2="12" y2="13" />
                                <line x1="12" y1="17" x2="12.01" y2="17" />
                              </svg>
                              <span>At Risk</span>
                            </span>
                          )}
                          <span
                            className={`${styles.badge} ${getDepartureStatusBadgeClass(
                              dep.status
                            )}`}
                          >
                            {dep.status}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
