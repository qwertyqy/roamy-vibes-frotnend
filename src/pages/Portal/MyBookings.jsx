import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useApi from "../../hooks/useApi";
import useAuth from "../../hooks/useAuth";
import { myBookings, payBooking } from "../../services/booking.service";
import { searchPackages } from "../../services/package.service";
import { getPublicDepartures } from "../../services/departure.service";
import { errorMessage } from "../../services/api";
import { formatDate, formatINR } from "../../utils/formatter";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import Button from "../../components/ui/Button";
import CustomerProfile from "./CustomerProfile";
import BookingDetailModal from "./BookingDetailModal";
import styles from "./MyBookings.module.css";

const STATUS_META = {
  PENDING: { label: "Pending", cls: styles.statusPending },
  PARTIALLY_PAID: { label: "Partially Paid", cls: styles.statusPartial },
  CONFIRMED: { label: "Confirmed", cls: styles.statusConfirmed },
  COMPLETED: { label: "Completed", cls: styles.statusConfirmed },
  CANCELLED: { label: "Cancelled", cls: styles.statusCancelled },
};

function getPaymentStatusLabel(b) {
  if (b.status === "CANCELLED") return "Cancelled";
  const total = b.total_amount || 0;
  const paid = b.paid_amount || 0;
  if (total > 0 && paid >= total) return "Paid";
  if (paid > 0) return "Partially Paid";
  return "Pending";
}

export default function MyBookings() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isProfileTab = searchParams.get("tab") === "profile";
  const { data, loading, error, run, setData } = useApi(() => myBookings(), []);
  const [payingId, setPayingId] = useState(null);
  const [payError, setPayError] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [catalogLookup, setCatalogLookup] = useState({ packages: {}, departures: {} });

  // Enrich package & departure metadata from existing read-only public APIs when available
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      searchPackages({ page_size: 100 }),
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

  const bookings = Array.isArray(data) ? data : [];

  const summary = useMemo(() => {
    return {
      total: bookings.length,
      confirmed: bookings.filter(
        (b) => b.status === "CONFIRMED" || b.status === "COMPLETED"
      ).length,
      pending: bookings.filter((b) => b.status === "PENDING").length,
      partiallyPaid: bookings.filter((b) => b.status === "PARTIALLY_PAID").length,
    };
  }, [bookings]);

  const pay = async (id) => {
    if (payingId !== null) return;
    setPayingId(id);
    setPayError("");
    try {
      const updated = await payBooking(id);
      if (updated && Array.isArray(data)) {
        setData(data.map((item) => (item.id === id ? updated : item)));
      } else {
        await run();
      }
      if (updated && selectedBooking?.id === id) {
        setSelectedBooking(updated);
      }
    } catch (ex) {
      setPayError(errorMessage(ex));
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className={styles.portalPage}>
      {/* ── Dashboard Header ── */}
      <section className={styles.hero} aria-labelledby="portal-bookings-title">
        <div className={styles.heroGlowLeft} aria-hidden="true" />
        <div className={styles.heroGlowRight} aria-hidden="true" />
        <div className={styles.heroPattern} aria-hidden="true" />

        <div className={styles.heroInner}>
          <div>
            <span className={styles.heroEyebrow}>
              ✦ {user?.name ? `${user.name}'s Travel Portal` : "Customer Travel Portal"}
            </span>
            <h1 id="portal-bookings-title" className={styles.heroTitle}>
              {isProfileTab ? (
                <>
                  My <span className={styles.heroAccent}>Profile &amp; Account</span>
                </>
              ) : (
                <>
                  My <span className={styles.heroAccent}>Travel Bookings</span>
                </>
              )}
            </h1>
            <p className={styles.heroSubtitle}>
              {isProfileTab
                ? "Review your authenticated Roamy Vibes account details, preferences, and portal shortcuts."
                : "Review your confirmed itineraries, departure dates, traveller counts, and payment balances across your Roamy Vibes holidays."}
            </p>
          </div>

          <div className={styles.heroActions}>
            <Link
              to="/portal"
              className={`${styles.heroLink} ${!isProfileTab ? styles.heroLinkActive : ""}`}
            >
              <span>My Bookings</span>
            </Link>
            <Link
              to="/portal?tab=profile"
              className={`${styles.heroLink} ${isProfileTab ? styles.heroLinkActive : ""}`}
            >
              <span>Profile &amp; Account</span>
            </Link>
            <Link to="/packages" className={styles.heroLink}>
              <span>Explore Packages</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      <div className={styles.mainWrap}>
        {isProfileTab ? (
          <CustomerProfile />
        ) : (
          <>
        {/* ── Summary Cards (Actual API Data) ── */}
        {(!loading || Boolean(data)) && !error && (
          <div className={styles.summaryGrid} aria-label="Booking summary metrics">
            <div className={styles.summaryCard}>
              <div className={`${styles.summaryIcon} ${styles.iconNavy}`} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 10h18" />
                </svg>
              </div>
              <div>
                <span className={styles.summaryLabel}>Total Bookings</span>
                <span className={styles.summaryValue}>{summary.total}</span>
              </div>
            </div>

            <div className={styles.summaryCard}>
              <div className={`${styles.summaryIcon} ${styles.iconGreen}`} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div>
                <span className={styles.summaryLabel}>Confirmed Bookings</span>
                <span className={styles.summaryValue}>{summary.confirmed}</span>
              </div>
            </div>

            <div className={styles.summaryCard}>
              <div className={`${styles.summaryIcon} ${styles.iconAmber}`} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div>
                <span className={styles.summaryLabel}>Pending Payments</span>
                <span className={styles.summaryValue}>{summary.pending}</span>
              </div>
            </div>

            <div className={styles.summaryCard}>
              <div className={`${styles.summaryIcon} ${styles.iconTeal}`} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
              </div>
              <div>
                <span className={styles.summaryLabel}>Partially Paid</span>
                <span className={styles.summaryValue}>{summary.partiallyPaid}</span>
              </div>
            </div>
          </div>
        )}

        {payError && (
          <div className={styles.paymentAlert} role="alert">
            <span>⚠ {payError}</span>
            <button
              type="button"
              className={styles.alertDismiss}
              onClick={() => setPayError("")}
              aria-label="Dismiss payment error"
            >
              ✕
            </button>
          </div>
        )}

        {/* ── Loading / Error / Bookings / Empty States ── */}
        {loading && !data ? (
          <div className={styles.stateCard}>
            <Loader label="Loading your travel bookings..." />
          </div>
        ) : error && !data ? (
          <div className={styles.stateCard}>
            <ErrorState message={error} onRetry={run} />
          </div>
        ) : bookings.length > 0 ? (
          <div className={styles.bookingsGrid}>
            {bookings.map((b) => {
              const pkg = b.package || catalogLookup.packages[b.package_id] || null;
              const dep = b.departure || (b.departure_id ? catalogLookup.departures[b.departure_id] : null);
              const packageTitle =
                pkg?.title || dep?.package?.title || `Package #${b.package_id}`;
              const packageSlug = pkg?.slug || dep?.package?.slug || "";
              const destinationName =
                pkg?.destination?.name ||
                pkg?.destination_name ||
                dep?.package?.destination_name ||
                "";
              const departureDate = dep?.start_date || b.travel_date;
              const returnDate = dep?.end_date || null;
              const departureCity = dep?.departure_city || "";

              const totalAmount = b.total_amount || 0;
              const paidAmount = b.paid_amount || 0;
              const remainingBalance = Math.max(0, totalAmount - paidAmount);
              const progressPct =
                totalAmount > 0
                  ? Math.min(100, Math.max(0, Math.round((paidAmount / totalAmount) * 100)))
                  : 0;

              const statusInfo = STATUS_META[b.status] || {
                label: b.status || "Pending",
                cls: styles.statusPending,
              };
              const paymentLabel = getPaymentStatusLabel(b);
              const canPay = b.status !== "CANCELLED" && paidAmount < totalAmount;

              return (
                <article key={b.id} className={styles.bookingCard}>
                  {/* Card Header */}
                  <div className={styles.cardHeader}>
                    <div className={styles.cardTitleGroup}>
                      <span className={styles.refBadge}>Ref {b.reference}</span>
                      <h2 className={styles.packageTitle}>
                        {packageSlug ? (
                          <Link
                            to={`/packages/${packageSlug}`}
                            className={styles.packageTitleLink}
                          >
                            {packageTitle}
                          </Link>
                        ) : (
                          packageTitle
                        )}
                      </h2>
                    </div>

                    <div className={styles.badgesCol}>
                      <span className={`${styles.statusBadge} ${statusInfo.cls}`}>
                        {statusInfo.label}
                      </span>
                      <span className={styles.paymentStatusPill}>
                        Payment: {paymentLabel}
                      </span>
                    </div>
                  </div>

                  {/* Trip Information Grid */}
                  <div className={styles.metaGrid}>
                    {destinationName && (
                      <div className={styles.metaItem}>
                        <span className={styles.metaIcon} aria-hidden="true">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                        </span>
                        <div>
                          <span className={styles.metaLabel}>Destination</span>
                          <span className={styles.metaValue}>{destinationName}</span>
                        </div>
                      </div>
                    )}

                    <div className={styles.metaItem}>
                      <span className={styles.metaIcon} aria-hidden="true">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                      </span>
                      <div>
                        <span className={styles.metaLabel}>
                          {returnDate ? "Departure & Return" : "Departure Date"}
                        </span>
                        <span className={styles.metaValue}>
                          {formatDate(departureDate)}
                          {returnDate ? ` → ${formatDate(returnDate)}` : ""}
                        </span>
                      </div>
                    </div>

                    {departureCity && (
                      <div className={styles.metaItem}>
                        <span className={styles.metaIcon} aria-hidden="true">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
                          </svg>
                        </span>
                        <div>
                          <span className={styles.metaLabel}>Departure City</span>
                          <span className={styles.metaValue}>{departureCity}</span>
                        </div>
                      </div>
                    )}

                    <div className={styles.metaItem}>
                      <span className={styles.metaIcon} aria-hidden="true">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                      </span>
                      <div>
                        <span className={styles.metaLabel}>Travellers</span>
                        <span className={styles.metaValue}>
                          {b.adults} {b.adults === 1 ? "adult" : "adults"}, {b.children}{" "}
                          {b.children === 1 ? "child" : "children"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Financial & Payment Breakdown */}
                  <div className={styles.paymentPanel}>
                    <div className={styles.amountsGrid}>
                      <div>
                        <span className={styles.amountLabel}>Total Amount</span>
                        <span className={styles.amountValue}>{formatINR(totalAmount)}</span>
                      </div>
                      <div>
                        <span className={styles.amountLabel}>Amount Paid</span>
                        <span className={`${styles.amountValue} ${styles.amountPaid}`}>
                          {formatINR(paidAmount)}
                        </span>
                      </div>
                      <div>
                        <span className={styles.amountLabel}>Remaining Balance</span>
                        <span
                          className={`${styles.amountValue} ${
                            remainingBalance > 0 && b.status !== "CANCELLED"
                              ? styles.amountDue
                              : ""
                          }`}
                        >
                          {formatINR(remainingBalance)}
                        </span>
                      </div>
                    </div>

                    {totalAmount > 0 && b.status !== "CANCELLED" && (
                      <div className={styles.progressWrap}>
                        <div className={styles.progressMeta}>
                          <span>Payment Progress</span>
                          <span>{progressPct}% paid</span>
                        </div>
                        <div
                          className={styles.progressTrack}
                          role="progressbar"
                          aria-valuenow={progressPct}
                          aria-valuemin="0"
                          aria-valuemax="100"
                          aria-label={`Payment progress for ${b.reference}`}
                        >
                          <div
                            className={`${styles.progressFill} ${
                              progressPct >= 100 ? styles.progressFillDone : ""
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {Array.isArray(b.payments) && b.payments.length > 0 && (
                      <div className={styles.paymentsHistory}>
                        {b.payments.map((p) => (
                          <span key={p.id} className={styles.paymentChip}>
                            {p.method} • {formatINR(p.amount)} • {p.status}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className={styles.cardFooter}>
                    <div className={styles.footerActionGroup}>
                      <button
                        type="button"
                        className={styles.viewDetailsBtn}
                        onClick={() => setSelectedBooking(b)}
                      >
                        <span>View Booking Details</span>
                      </button>

                      {canPay && (
                        <Button
                          size="sm"
                          loading={payingId === b.id}
                          disabled={payingId !== null}
                          onClick={() => pay(b.id)}
                        >
                          {paidAmount > 0 ? "Pay balance (mock)" : "Pay advance (mock)"}
                        </Button>
                      )}
                    </div>

                    {canPay ? (
                      <span className={styles.mockHint}>
                        Simulated mock payment — updates portal booking record
                      </span>
                    ) : b.status === "CANCELLED" ? (
                      <span className={styles.mockHint}>Booking cancelled — payment disabled</span>
                    ) : (
                      <span className={styles.paidCompletePill}>✓ Fully Paid</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={styles.stateCard}>
            <div className={styles.emptyWrap}>
              <div className={styles.emptyIcon} aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
                </svg>
              </div>
              <h2 className={styles.emptyTitle}>No bookings yet</h2>
              <p className={styles.emptyDesc}>
                Your curated holidays and group tour departures will appear here once you reserve a
                trip. Ready to plan your next journey?
              </p>
              <div className={styles.emptyActions}>
                <Link className="btn primary" to="/packages">
                  Explore Holiday Packages
                </Link>
                <Link className="btn" to="/group-tours">
                  Browse Group Tours
                </Link>
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </div>

      {selectedBooking && (
        <BookingDetailModal
          booking={selectedBooking}
          initialPkg={
            selectedBooking.package || catalogLookup.packages[selectedBooking.package_id] || null
          }
          initialDep={
            selectedBooking.departure ||
            (selectedBooking.departure_id
              ? catalogLookup.departures[selectedBooking.departure_id]
              : null)
          }
          payingId={payingId}
          onPay={pay}
          onClose={() => setSelectedBooking(null)}
        />
      )}
    </div>
  );
}
