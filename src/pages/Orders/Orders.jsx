import { useCallback, useEffect, useMemo, useState } from "react";
import useApi from "../../hooks/useApi";
import {
  allBookings,
  cancelBooking,
  getBooking,
  payBooking,
} from "../../services/booking.service";
import { searchPackages } from "../../services/package.service";
import { getPublicDepartures } from "../../services/departure.service";
import api, { errorMessage } from "../../services/api";
import { formatDate, formatINR } from "../../utils/formatter";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import styles from "./Orders.module.css";

const BOOKING_STATUS_ORDER = [
  "CONFIRMED",
  "PENDING",
  "PARTIALLY_PAID",
  "COMPLETED",
  "CANCELLED",
];

const PAYMENT_FILTER_OPTIONS = [
  { value: "FULLY_PAID", label: "Fully Paid" },
  { value: "PARTIALLY_PAID", label: "Partially Paid" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function getPaymentState(booking) {
  if (!booking) return "UNPAID";
  if (booking.status === "CANCELLED") return "CANCELLED";
  const total = Number(booking.total_amount) || 0;
  const paid = Number(booking.paid_amount) || 0;
  if (total > 0 && paid >= total) return "FULLY_PAID";
  if (paid > 0 && (total === 0 || paid < total)) return "PARTIALLY_PAID";
  return "UNPAID";
}

function StatusIcon({ type }) {
  switch (type) {
    case "check-circle":
      return (
        <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      );
    case "circle-check":
      return (
        <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "clock":
      return (
        <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    case "wallet":
      return (
        <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
          <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
        </svg>
      );
    case "circle-x":
      return (
        <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </svg>
      );
    default:
      return (
        <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
  }
}

const BOOKING_STATUS_META = {
  CONFIRMED: { label: "Confirmed", cls: styles.badgeConfirmed, icon: "check-circle" },
  PENDING: { label: "Pending", cls: styles.badgePending, icon: "clock" },
  PARTIALLY_PAID: { label: "Partially Paid", cls: styles.badgePartiallyPaid, icon: "wallet" },
  COMPLETED: { label: "Completed", cls: styles.badgeCompleted, icon: "circle-check" },
  CANCELLED: { label: "Cancelled", cls: styles.badgeCancelled, icon: "circle-x" },
};

const PAYMENT_STATE_META = {
  FULLY_PAID: { label: "Fully Paid", cls: styles.badgeFullyPaid, icon: "circle-check" },
  PARTIALLY_PAID: { label: "Partially Paid", cls: styles.badgePartiallyPaid, icon: "wallet" },
  UNPAID: { label: "Unpaid", cls: styles.badgeUnpaid, icon: "minus" },
  CANCELLED: { label: "Cancelled", cls: styles.badgeCancelled, icon: "circle-x" },
};

function BookingStatusBadge({ status }) {
  const key = status || "";
  const meta = BOOKING_STATUS_META[key] || {
    label: key ? key.replaceAll("_", " ") : "Unknown",
    cls: styles.badgeFallback,
    icon: "minus",
  };
  return (
    <span className={`${styles.statusBadge} ${meta.cls}`}>
      <StatusIcon type={meta.icon} />
      <span>{meta.label}</span>
    </span>
  );
}

function PaymentStateBadge({ state }) {
  const meta = PAYMENT_STATE_META[state] || PAYMENT_STATE_META.UNPAID;
  return (
    <span className={`${styles.paymentPill} ${meta.cls}`}>
      <StatusIcon type={meta.icon} />
      <span>{meta.label}</span>
    </span>
  );
}

export default function Orders() {
  const { data, loading, error, run, setData } = useApi(() => allBookings(), []);
  const [catalogLookup, setCatalogLookup] = useState({ packages: {}, departures: {} });

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [packageFilter, setPackageFilter] = useState("");

  // Drawer & actions state
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [payAmountInr, setPayAmountInr] = useState("");
  const [payMethod, setPayMethod] = useState("MOCK");
  const [paying, setPaying] = useState(false);

  // Cancel confirmation modal state
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState(null);
  const showToast = useCallback((type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Load package & departure metadata from existing read-only APIs (fallback safely if unavailable)
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      searchPackages({ page_size: 100, status: "ALL" }),
      getPublicDepartures({ page_size: 100 }),
    ]).then(([pkgRes, depRes]) => {
      if (!active) return;
      const packages = {};
      const departures = {};
      if (pkgRes.status === "fulfilled" && Array.isArray(pkgRes.value?.items)) {
        pkgRes.value.items.forEach((p) => {
          packages[p.id] = p;
        });
      }
      if (depRes.status === "fulfilled" && Array.isArray(depRes.value?.items)) {
        depRes.value.items.forEach((d) => {
          departures[d.id] = d;
        });
      }
      setCatalogLookup({ packages, departures });
    });
    return () => {
      active = false;
    };
  }, []);

  // Close top modal/drawer on Escape
  useEffect(() => {
    if (!cancelTarget && !selectedBooking) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (cancelTarget && !cancelling) {
        setCancelTarget(null);
        return;
      }
      if (selectedBooking && !paying && !cancelling) {
        setSelectedBooking(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cancelTarget, selectedBooking, paying, cancelling]);

  const bookings = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const resolveBookingMeta = useCallback(
    (b) => {
      const pkg = b.package || catalogLookup.packages[b.package_id] || null;
      const dep =
        b.departure || (b.departure_id ? catalogLookup.departures[b.departure_id] : null);
      const packageTitle =
        pkg?.title || dep?.package?.title || (b.package_id ? `Package #${b.package_id}` : "Package");
      const hasKnownPackageTitle = Boolean(pkg?.title || dep?.package?.title);
      const departureCity = dep?.departure_city || "";
      const travelDate = b.travel_date || dep?.start_date || null;
      const totalAmount = Number(b.total_amount) || 0;
      const paidAmount = Number(b.paid_amount) || 0;
      const hasTotal = totalAmount > 0;
      const remainingAmount = hasTotal ? Math.max(0, totalAmount - paidAmount) : 0;
      const progressPct = hasTotal
        ? Math.min(100, Math.max(0, Math.round((paidAmount / totalAmount) * 100)))
        : null;
      const paymentState = getPaymentState(b);

      return {
        pkg,
        dep,
        packageTitle,
        hasKnownPackageTitle,
        departureCity,
        travelDate,
        totalAmount,
        paidAmount,
        hasTotal,
        remainingAmount,
        progressPct,
        paymentState,
      };
    },
    [catalogLookup]
  );

  // Summary metrics derived directly from actual records (booking status vs payment state kept separate)
  const summary = useMemo(() => {
    let confirmed = 0;
    let pending = 0;
    let partiallyPaid = 0;
    let partialDueTotal = 0;
    let totalCollected = 0;

    for (const b of bookings) {
      if (b.status === "CONFIRMED") confirmed += 1;
      if (b.status === "PENDING") pending += 1;

      const total = Number(b.total_amount) || 0;
      const paid = Number(b.paid_amount) || 0;
      totalCollected += paid;

      if (getPaymentState(b) === "PARTIALLY_PAID") {
        partiallyPaid += 1;
        if (total > paid) {
          partialDueTotal += total - paid;
        }
      }
    }

    return {
      total: bookings.length,
      confirmed,
      pending,
      partiallyPaid,
      partialDueTotal,
      totalCollected,
    };
  }, [bookings]);

  // Dynamic booking status options preserving enum order + any unexpected backend status
  const statusOptions = useMemo(() => {
    const present = new Set(bookings.map((b) => b.status).filter(Boolean));
    const ordered = BOOKING_STATUS_ORDER.filter((s) => present.has(s));
    const extras = [...present].filter((s) => !BOOKING_STATUS_ORDER.includes(s)).sort();
    return [...ordered, ...extras];
  }, [bookings]);

  // Dynamic package options for filter
  const packageOptions = useMemo(() => {
    const seen = new Map();
    for (const b of bookings) {
      if (!b.package_id || seen.has(b.package_id)) continue;
      const { packageTitle } = resolveBookingMeta(b);
      seen.set(b.package_id, packageTitle);
    }
    return [...seen.entries()]
      .map(([id, title]) => ({ id: String(id), title }))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [bookings, resolveBookingMeta]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const meta = resolveBookingMeta(b);
      if (statusFilter && b.status !== statusFilter) return false;
      if (paymentFilter && meta.paymentState !== paymentFilter) return false;
      if (packageFilter && String(b.package_id) !== packageFilter) return false;
      if (q) {
        const hay = [
          b.reference,
          meta.packageTitle,
          meta.departureCity,
          `#${b.customer_id}`,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, search, statusFilter, paymentFilter, packageFilter, resolveBookingMeta]);

  const filteredTotals = useMemo(() => {
    let gross = 0;
    let paid = 0;
    let due = 0;
    for (const b of filtered) {
      const total = Number(b.total_amount) || 0;
      const amtPaid = Number(b.paid_amount) || 0;
      gross += total;
      paid += amtPaid;
      if (b.status !== "CANCELLED" && total > amtPaid) {
        due += total - amtPaid;
      }
    }
    return { gross, paid, due };
  }, [filtered]);

  const hasFilters = Boolean(search.trim() || statusFilter || paymentFilter || packageFilter);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setPaymentFilter("");
    setPackageFilter("");
  };

  const openBookingDetail = async (booking) => {
    setSelectedBooking(booking);
    const total = Number(booking.total_amount) || 0;
    const paid = Number(booking.paid_amount) || 0;
    const due = Math.max(0, total - paid);
    const suggestedPaise = paid === 0 ? booking.price_breakdown?.advance || due : due;
    setPayAmountInr(suggestedPaise > 0 ? String(Math.round(suggestedPaise / 100)) : "");
    setPayMethod("MOCK");

    setDetailLoading(true);
    try {
      const fresh = await getBooking(booking.id);
      if (fresh) {
        setSelectedBooking(fresh);
        if (Array.isArray(data)) {
          setData(data.map((row) => (row.id === fresh.id ? fresh : row)));
        }
      }
    } catch {
      // Keep list record if detail fetch transiently fails
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenInvoice = async (booking) => {
    try {
      const res = await api.get(`/bookings/${booking.id}/invoice`, {
        responseType: "text",
      });
      const blob = new Blob([res.data], { type: "text/html;charset=utf-8" });
      const blobUrl = URL.createObjectURL(blob);
      const opened = window.open(blobUrl, "_blank", "noopener,noreferrer");
      if (!opened) {
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = `Invoice-${booking.reference}.html`;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (ex) {
      showToast("error", errorMessage(ex));
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedBooking || paying) return;
    const duePaise = Math.max(
      0,
      (Number(selectedBooking.total_amount) || 0) - (Number(selectedBooking.paid_amount) || 0)
    );
    if (duePaise <= 0) {
      showToast("error", "No remaining balance due on this booking.");
      return;
    }

    let amountPaise = undefined;
    if (payAmountInr.trim() !== "") {
      const parsedInr = Number(payAmountInr);
      if (!Number.isFinite(parsedInr) || parsedInr <= 0) {
        showToast("error", "Enter a valid positive payment amount in INR.");
        return;
      }
      amountPaise = Math.min(Math.round(parsedInr * 100), duePaise);
    }

    setPaying(true);
    try {
      const updated = await payBooking(selectedBooking.id, {
        ...(amountPaise ? { amount: amountPaise } : {}),
        method: payMethod || "MOCK",
      });
      if (updated) {
        setSelectedBooking(updated);
        if (Array.isArray(data)) {
          setData(data.map((row) => (row.id === updated.id ? updated : row)));
        } else {
          await run();
        }
        const nextDue = Math.max(
          0,
          (Number(updated.total_amount) || 0) - (Number(updated.paid_amount) || 0)
        );
        setPayAmountInr(nextDue > 0 ? String(Math.round(nextDue / 100)) : "");
        showToast("success", `Payment recorded for ${updated.reference}.`);
      }
    } catch (ex) {
      showToast("error", errorMessage(ex));
    } finally {
      setPaying(false);
    }
  };

  const openCancelDialog = (booking) => {
    setCancelTarget(booking);
    setCancelReason("");
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      const updated = await cancelBooking(cancelTarget.id, {
        reason: cancelReason.trim(),
      });
      if (updated) {
        if (Array.isArray(data)) {
          setData(data.map((row) => (row.id === updated.id ? updated : row)));
        } else {
          await run();
        }
        if (selectedBooking?.id === updated.id) {
          setSelectedBooking(updated);
        }
        showToast("success", `Booking ${updated.reference} cancelled.`);
      }
      setCancelTarget(null);
      setCancelReason("");
    } catch (ex) {
      showToast("error", errorMessage(ex));
    } finally {
      setCancelling(false);
    }
  };

  const selectedMeta = selectedBooking ? resolveBookingMeta(selectedBooking) : null;

  return (
    <div className={styles.wrap}>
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

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>Bookings Management</h1>
          <p className={styles.subtitle}>
            Monitor reservations, payment progress, and booking confirmations in one place.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => run()}
            disabled={loading}
            aria-label="Refresh bookings list"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* ── Summary Cards ────────────────────────────────────────────────── */}
      {(!loading || Boolean(data)) && !error && (
        <div className={styles.summaryGrid} aria-label="Booking summary metrics">
          <div className={styles.summaryCard}>
            <div>
              <div className={styles.summaryLabel}>Total Bookings</div>
              <div className={styles.summaryValue}>{summary.total}</div>
              <div className={styles.summaryHint}>
                {formatINR(summary.totalCollected)} collected
              </div>
            </div>
            <div className={`${styles.summaryIcon} ${styles.iconTeal}`} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 10h18" />
              </svg>
            </div>
          </div>

          <div className={styles.summaryCard}>
            <div>
              <div className={styles.summaryLabel}>Confirmed</div>
              <div className={styles.summaryValue}>{summary.confirmed}</div>
              <div className={styles.summaryHint}>Booking status confirmed</div>
            </div>
            <div className={`${styles.summaryIcon} ${styles.iconEmerald}`} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
          </div>

          <div className={styles.summaryCard}>
            <div>
              <div className={styles.summaryLabel}>Pending</div>
              <div className={styles.summaryValue}>{summary.pending}</div>
              <div className={styles.summaryHint}>Awaiting confirmation</div>
            </div>
            <div className={`${styles.summaryIcon} ${styles.iconAmber}`} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
          </div>

          <div className={styles.summaryCard}>
            <div>
              <div className={styles.summaryLabel}>Partially Paid</div>
              <div className={styles.summaryValue}>{summary.partiallyPaid}</div>
              <div className={styles.summaryHint}>
                {summary.partiallyPaid > 0
                  ? `${formatINR(summary.partialDueTotal)} balance due`
                  : "Balance due in progress"}
              </div>
            </div>
            <div className={`${styles.summaryIcon} ${styles.iconBlue}`} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* ── Search & Filters Toolbar ─────────────────────────────────────── */}
      {(!loading || Boolean(data)) && !error && (
        <div className={styles.toolbarCard}>
          <div className={styles.toolbarGrid}>
            <div className={styles.searchWrap}>
              <svg
                className={styles.searchIcon}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                className={styles.searchInput}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reference or package..."
                aria-label="Search bookings by reference or package name"
              />
              {search && (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  onClick={() => setSearch("")}
                  aria-label="Clear booking search"
                >
                  ✕
                </button>
              )}
            </div>

            <select
              className={styles.filterSelect}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by booking status"
            >
              <option value="">All Booking Statuses</option>
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {BOOKING_STATUS_META[st]?.label || st.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            <select
              className={styles.filterSelect}
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              aria-label="Filter by payment status"
            >
              <option value="">All Payment States</option>
              {PAYMENT_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className={styles.filterSelect}
              value={packageFilter}
              onChange={(e) => setPackageFilter(e.target.value)}
              aria-label="Filter by package"
            >
              <option value="">All Packages</option>
              {packageOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              className={styles.btnSecondary}
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              Clear filters
            </button>
          </div>

          <div className={styles.toolbarMeta}>
            <span>
              Showing <strong>{filtered.length}</strong> of <strong>{bookings.length}</strong>{" "}
              bookings
            </span>
            <span className={styles.toolbarLegend}>
              <span>Filtered Gross: <strong>{formatINR(filteredTotals.gross)}</strong></span>
              <span>Paid: <strong>{formatINR(filteredTotals.paid)}</strong></span>
              <span>Balance Due: <strong>{formatINR(filteredTotals.due)}</strong></span>
            </span>
          </div>
        </div>
      )}

      {/* ── Table / Loading / Error / Empty States ───────────────────────── */}
      {loading && !data ? (
        <Loader label="Loading bookings..." />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={run} />
      ) : filtered.length > 0 ? (
        <div className={styles.tableCard}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Package</th>
                <th>Travel Date</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => {
                const meta = resolveBookingMeta(b);
                const passengerSummary = `${b.adults} ${b.adults === 1 ? "Adult" : "Adults"}${
                  b.children > 0 ? `, ${b.children} ${b.children === 1 ? "Child" : "Children"}` : ""
                }`;
                const fillCls =
                  meta.paymentState === "FULLY_PAID"
                    ? styles.progressFull
                    : meta.paymentState === "PARTIALLY_PAID"
                    ? styles.progressPartial
                    : styles.progressUnpaid;

                return (
                  <tr key={b.id}>
                    <td>
                      <div className={styles.refCode}>{b.reference}</div>
                      <div className={styles.cellSub}>
                        {b.created_at ? formatDate(b.created_at) : `Customer #${b.customer_id}`}
                        {" · "}
                        {passengerSummary}
                      </div>
                    </td>

                    <td>
                      <div
                        className={
                          meta.hasKnownPackageTitle ? styles.pkgTitle : styles.pkgFallback
                        }
                      >
                        {meta.packageTitle}
                      </div>
                      <div className={styles.cellSub}>
                        {meta.departureCity
                          ? `From ${meta.departureCity}`
                          : `Customer #${b.customer_id}`}
                      </div>
                    </td>

                    <td>
                      {meta.travelDate ? (
                        <span className={styles.datePrimary}>{formatDate(meta.travelDate)}</span>
                      ) : (
                        <span className={styles.dateMuted}>Not set</span>
                      )}
                    </td>

                    <td className={styles.amountCell}>
                      <div className={styles.totalAmt}>{formatINR(meta.totalAmount)}</div>
                      {b.price_breakdown?.payment_plan && (
                        <div className={styles.cellSub}>
                          {b.price_breakdown.payment_plan === "FULL" ? "Full plan" : "Advance plan"}
                        </div>
                      )}
                    </td>

                    <td className={styles.paidCell}>
                      <div className={styles.paidTop}>
                        <span className={styles.paidAmt}>{formatINR(meta.paidAmount)}</span>
                        {meta.hasTotal && b.status !== "CANCELLED" ? (
                          <span className={styles.paidPct}>{meta.progressPct}%</span>
                        ) : (
                          <span className={styles.dateMuted}>—</span>
                        )}
                      </div>

                      {meta.hasTotal && b.status !== "CANCELLED" && (
                        <div
                          className={styles.progressTrack}
                          role="progressbar"
                          aria-valuenow={meta.progressPct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`Payment progress for booking ${b.reference}: ${meta.progressPct}%`}
                        >
                          <div
                            className={`${styles.progressFill} ${fillCls}`}
                            style={{ width: `${meta.progressPct}%` }}
                          />
                        </div>
                      )}

                      <div className={styles.paidMetaRow}>
                        <PaymentStateBadge state={meta.paymentState} />
                        {meta.hasTotal &&
                          b.status !== "CANCELLED" &&
                          meta.remainingAmount > 0 && (
                            <span className={`${styles.balanceText} ${styles.balanceDue}`}>
                              Due {formatINR(meta.remainingAmount)}
                            </span>
                          )}
                      </div>
                    </td>

                    <td>
                      <BookingStatusBadge status={b.status} />
                    </td>

                    <td>
                      <button
                        type="button"
                        className={styles.viewBtn}
                        onClick={() => openBookingDetail(b)}
                        aria-label={`View details for booking ${b.reference}`}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title={hasFilters ? "No matching bookings found" : "No bookings yet"}
          message={
            hasFilters
              ? "Try clearing your search or status/payment filters to see all bookings."
              : "Customer and manual reservations will appear here once created."
          }
          action={
            hasFilters ? (
              <button type="button" className={styles.btnSecondary} onClick={clearFilters}>
                Clear filters
              </button>
            ) : null
          }
        />
      )}

      {/* ── Booking Details & Actions Drawer ─────────────────────────────── */}
      {selectedBooking && selectedMeta && (
        <div
          className={styles.drawerOverlay}
          onClick={() => !paying && !cancelling && setSelectedBooking(null)}
        >
          <div
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-drawer-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="booking-drawer-title">{selectedBooking.reference}</h2>
                <div className={styles.modalSub}>{selectedMeta.packageTitle}</div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details drawer"
                disabled={paying || cancelling}
              >
                ✕
              </button>
            </div>

            <div className={styles.drawerBody}>
              <div className={styles.drawerBadges}>
                <BookingStatusBadge status={selectedBooking.status} />
                <PaymentStateBadge state={selectedMeta.paymentState} />
                {detailLoading && <span className={styles.cellSub}>Syncing latest...</span>}
              </div>

              <div className={styles.infoGrid}>
                <div>
                  <div className={styles.infoLabel}>Package</div>
                  <div className={styles.infoVal}>{selectedMeta.packageTitle}</div>
                </div>
                <div>
                  <div className={styles.infoLabel}>Travel Date</div>
                  <div className={styles.infoVal}>
                    {selectedMeta.travelDate ? formatDate(selectedMeta.travelDate) : "Not set"}
                  </div>
                </div>
                <div>
                  <div className={styles.infoLabel}>Customer</div>
                  <div className={styles.infoVal}>Customer #{selectedBooking.customer_id}</div>
                </div>
                <div>
                  <div className={styles.infoLabel}>Travellers</div>
                  <div className={styles.infoVal}>
                    {selectedBooking.adults} {selectedBooking.adults === 1 ? "Adult" : "Adults"}
                    {selectedBooking.children > 0
                      ? `, ${selectedBooking.children} ${
                          selectedBooking.children === 1 ? "Child" : "Children"
                        }`
                      : ""}
                  </div>
                </div>
                {selectedMeta.departureCity && (
                  <div>
                    <div className={styles.infoLabel}>Departure City</div>
                    <div className={styles.infoVal}>{selectedMeta.departureCity}</div>
                  </div>
                )}
                <div>
                  <div className={styles.infoLabel}>Booked On</div>
                  <div className={styles.infoVal}>
                    {selectedBooking.created_at ? formatDate(selectedBooking.created_at) : "—"}
                  </div>
                </div>
                {selectedBooking.price_breakdown?.room_type && (
                  <div>
                    <div className={styles.infoLabel}>Room Type</div>
                    <div className={styles.infoVal} style={{ textTransform: "capitalize" }}>
                      {selectedBooking.price_breakdown.room_type}
                    </div>
                  </div>
                )}
                {selectedBooking.price_breakdown?.cancellation_reason && (
                  <div style={{ gridColumn: "1 / -1" }}>
                    <div className={styles.infoLabel}>Cancellation Reason</div>
                    <div className={styles.infoVal}>
                      {selectedBooking.price_breakdown.cancellation_reason}
                    </div>
                  </div>
                )}
              </div>

              {/* Financial Breakdown & Progress */}
              <div>
                <div className={styles.sectionHeading}>Payment Progress &amp; Summary</div>
                <div className={styles.financeCard}>
                  <div className={styles.amountsRow}>
                    <div className={styles.amountBox}>
                      <div className={styles.infoLabel}>Total</div>
                      <div className={styles.amountBoxVal}>
                        {formatINR(selectedMeta.totalAmount)}
                      </div>
                    </div>
                    <div className={styles.amountBox}>
                      <div className={styles.infoLabel}>Paid</div>
                      <div className={styles.amountBoxVal}>
                        {formatINR(selectedMeta.paidAmount)}
                      </div>
                    </div>
                    <div className={styles.amountBox}>
                      <div className={styles.infoLabel}>Remaining</div>
                      <div
                        className={`${styles.amountBoxVal} ${
                          selectedMeta.remainingAmount > 0 &&
                          selectedBooking.status !== "CANCELLED"
                            ? styles.balanceDue
                            : ""
                        }`}
                      >
                        {formatINR(selectedMeta.remainingAmount)}
                      </div>
                    </div>
                  </div>

                  {selectedMeta.hasTotal && selectedBooking.status !== "CANCELLED" && (
                    <div>
                      <div className={styles.paidTop}>
                        <span className={styles.cellSub}>Collection Progress</span>
                        <span className={styles.paidPct}>{selectedMeta.progressPct}% paid</span>
                      </div>
                      <div
                        className={styles.progressTrack}
                        role="progressbar"
                        aria-valuenow={selectedMeta.progressPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Collection progress for ${selectedBooking.reference}`}
                      >
                        <div
                          className={`${styles.progressFill} ${
                            selectedMeta.paymentState === "FULLY_PAID"
                              ? styles.progressFull
                              : selectedMeta.paymentState === "PARTIALLY_PAID"
                              ? styles.progressPartial
                              : styles.progressUnpaid
                          }`}
                          style={{ width: `${selectedMeta.progressPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {selectedBooking.price_breakdown?.subtotal != null && (
                    <div className={styles.breakdownStrip}>
                      <span>
                        Subtotal: <strong>{formatINR(selectedBooking.price_breakdown.subtotal)}</strong>
                      </span>
                      {selectedBooking.price_breakdown.gst > 0 && (
                        <span>
                          GST ({selectedBooking.price_breakdown.gst_percent}%):{" "}
                          <strong>{formatINR(selectedBooking.price_breakdown.gst)}</strong>
                        </span>
                      )}
                      {selectedBooking.price_breakdown.tcs > 0 && (
                        <span>
                          TCS ({selectedBooking.price_breakdown.tcs_percent}%):{" "}
                          <strong>{formatINR(selectedBooking.price_breakdown.tcs)}</strong>
                        </span>
                      )}
                      {selectedBooking.price_breakdown.advance > 0 && (
                        <span>
                          Advance ({selectedBooking.price_breakdown.advance_percent || 30}%):{" "}
                          <strong>{formatINR(selectedBooking.price_breakdown.advance)}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Record Mock Payment (only when balance due and not cancelled) */}
              {selectedBooking.status !== "CANCELLED" &&
                selectedMeta.hasTotal &&
                selectedMeta.remainingAmount > 0 && (
                  <form className={styles.paymentForm} onSubmit={handleRecordPayment}>
                    <div className={styles.sectionHeading} style={{ marginBottom: 2 }}>
                      Record Payment (Mock Gateway)
                    </div>
                    <div className={styles.paymentFormGrid}>
                      <div className={styles.field}>
                        <label htmlFor="pay-amount-inr">Amount (INR)</label>
                        <input
                          id="pay-amount-inr"
                          type="number"
                          min="1"
                          max={Math.max(1, Math.ceil(selectedMeta.remainingAmount / 100))}
                          step="1"
                          value={payAmountInr}
                          onChange={(e) => setPayAmountInr(e.target.value)}
                          placeholder={String(Math.round(selectedMeta.remainingAmount / 100))}
                          disabled={paying}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor="pay-method">Method</label>
                        <select
                          id="pay-method"
                          value={payMethod}
                          onChange={(e) => setPayMethod(e.target.value)}
                          disabled={paying}
                        >
                          <option value="MOCK">MOCK</option>
                          <option value="UPI">UPI</option>
                          <option value="CARD">CARD</option>
                          <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                      <button
                        type="submit"
                        className={styles.btnPrimary}
                        disabled={paying || cancelling}
                      >
                        {paying ? "Recording..." : "Record Payment"}
                      </button>
                    </div>
                  </form>
                )}

              {/* Payment History */}
              <div>
                <div className={styles.sectionHeading}>
                  Recorded Payments ({selectedBooking.payments?.length || 0})
                </div>
                {Array.isArray(selectedBooking.payments) && selectedBooking.payments.length > 0 ? (
                  <div className={styles.paymentsList}>
                    {selectedBooking.payments.map((p) => (
                      <div key={p.id} className={styles.paymentItem}>
                        <div>
                          <strong>{p.method}</strong>
                          {p.created_at && (
                            <div className={styles.cellSub}>{formatDate(p.created_at)}</div>
                          )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span className={styles.totalAmt}>{formatINR(p.amount)}</span>
                          <span className={`${styles.paymentPill} ${styles.badgeFullyPaid}`}>
                            {p.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.dateMuted} style={{ margin: 0 }}>
                    No payments have been recorded for this booking yet.
                  </p>
                )}
              </div>
            </div>

            <div className={styles.drawerFooter}>
              <div className={styles.drawerFooterGroup}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => handleOpenInvoice(selectedBooking)}
                >
                  View Tax Invoice
                </button>
                {selectedBooking.status !== "CANCELLED" && (
                  <button
                    type="button"
                    className={styles.btnDangerOutline}
                    onClick={() => openCancelDialog(selectedBooking)}
                    disabled={paying || cancelling}
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setSelectedBooking(null)}
                disabled={paying || cancelling}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Accessible Cancellation Confirmation Modal ───────────────────── */}
      {cancelTarget && (
        <div
          className={styles.modalOverlay}
          onClick={() => !cancelling && setCancelTarget(null)}
        >
          <div
            className={styles.confirmModal}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-booking-title"
            aria-describedby="cancel-booking-desc"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="cancel-booking-title">Cancel Booking {cancelTarget.reference}?</h2>
                <div className={styles.modalSub}>This updates booking status to Cancelled</div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setCancelTarget(null)}
                aria-label="Close cancellation dialog"
                disabled={cancelling}
              >
                ✕
              </button>
            </div>

            <div className={styles.confirmBody}>
              <p id="cancel-booking-desc" style={{ margin: 0, lineHeight: 1.5 }}>
                Cancelling <strong>{cancelTarget.reference}</strong> marks the booking as
                cancelled
                {cancelTarget.departure_id
                  ? " and releases its reserved seats back to the linked departure."
                  : "."}
              </p>
              <div className={styles.field}>
                <label htmlFor="cancel-reason-input">Cancellation Reason (optional)</label>
                <textarea
                  id="cancel-reason-input"
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Enter reason for cancellation..."
                  disabled={cancelling}
                />
              </div>
            </div>

            <div className={styles.confirmFooter}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setCancelTarget(null)}
                disabled={cancelling}
              >
                Keep Booking
              </button>
              <button
                type="button"
                className={styles.btnDanger}
                onClick={handleConfirmCancel}
                disabled={cancelling}
              >
                {cancelling ? "Cancelling..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
