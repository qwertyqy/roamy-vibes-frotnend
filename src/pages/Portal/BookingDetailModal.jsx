import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getBooking } from "../../services/booking.service";
import { getPackage } from "../../services/package.service";
import { getDepartureDetail } from "../../services/departure.service";
import { formatDate, formatINR } from "../../utils/formatter";
import Button from "../../components/ui/Button";
import styles from "./BookingDetailModal.module.css";

const STATUS_META = {
  PENDING: { label: "Pending", cls: styles.statusPending },
  PARTIALLY_PAID: { label: "Partially Paid", cls: styles.statusPartial },
  CONFIRMED: { label: "Confirmed", cls: styles.statusConfirmed },
  COMPLETED: { label: "Completed", cls: styles.statusConfirmed },
  CANCELLED: { label: "Cancelled", cls: styles.statusCancelled },
};

function getPaymentStatus(b) {
  if (b.status === "CANCELLED") return "Cancelled";
  const total = b.total_amount || 0;
  const paid = b.paid_amount || 0;
  if (total > 0 && paid >= total) return "Paid";
  if (paid > 0) return "Partially Paid";
  return "Pending";
}

export default function BookingDetailModal({
  booking,
  initialPkg,
  initialDep,
  payingId,
  onPay,
  onClose,
}) {
  const [liveBooking, setLiveBooking] = useState(booking);
  const [pkgDetail, setPkgDetail] = useState(initialPkg || null);
  const [depDetail, setDepDetail] = useState(initialDep || null);
  const [loadingExtra, setLoadingExtra] = useState(false);

  // Sync liveBooking whenever parent booking updates (e.g., after mock payment)
  useEffect(() => {
    setLiveBooking(booking);
  }, [booking]);

  // Fetch fresh single booking + full package (for itinerary) + departure detail
  useEffect(() => {
    if (!booking?.id) return;
    let active = true;
    setLoadingExtra(true);

    const slug = initialPkg?.slug || initialDep?.package?.slug || "";
    const tasks = [getBooking(booking.id)];
    tasks.push(slug ? getPackage(slug) : Promise.resolve(null));
    tasks.push(booking.departure_id ? getDepartureDetail(booking.departure_id) : Promise.resolve(null));

    Promise.allSettled(tasks).then(([bRes, pRes, dRes]) => {
      if (!active) return;
      if (bRes.status === "fulfilled" && bRes.value) {
        setLiveBooking(bRes.value);
      }
      if (pRes.status === "fulfilled" && pRes.value) {
        setPkgDetail(pRes.value);
      } else if (initialPkg) {
        setPkgDetail(initialPkg);
      }
      if (dRes.status === "fulfilled" && dRes.value) {
        setDepDetail(dRes.value);
      } else if (initialDep) {
        setDepDetail(initialDep);
      }
      setLoadingExtra(false);
    });

    return () => {
      active = false;
    };
  }, [booking?.id, booking?.departure_id, initialPkg, initialDep]);

  // Close on Escape + lock page scroll while modal is open
  useEffect(() => {
    if (!booking) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [booking, onClose]);

  if (!booking) return null;

  const b = liveBooking || booking;
  const pkg = b.package || pkgDetail || initialPkg || null;
  const dep = b.departure || depDetail || initialDep || null;

  const packageTitle = pkg?.title || dep?.package?.title || `Package #${b.package_id}`;
  const packageSlug = pkg?.slug || dep?.package?.slug || "";
  const destinationName =
    pkg?.destination?.name ||
    pkg?.destination_name ||
    dep?.package?.destination_name ||
    "";
  const departureDate = dep?.start_date || b.travel_date;
  const returnDate = dep?.end_date || null;
  const departureCity = dep?.departure_city || "";
  const breakdown = b.price_breakdown || {};

  const totalAmount = b.total_amount || 0;
  const paidAmount = b.paid_amount || 0;
  const remainingBalance = Math.max(0, totalAmount - paidAmount);
  const progressPct =
    totalAmount > 0 ? Math.min(100, Math.max(0, Math.round((paidAmount / totalAmount) * 100))) : 0;

  const statusInfo = STATUS_META[b.status] || {
    label: b.status || "Pending",
    cls: styles.statusPending,
  };
  const paymentLabel = getPaymentStatus(b);
  const canPay = b.status !== "CANCELLED" && paidAmount < totalAmount;
  const itinerary = Array.isArray(pkg?.itinerary) ? pkg.itinerary : [];

  return (
    <div
      className={styles.overlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-detail-title"
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTop}>
            <div>
              <span className={styles.refPill}>Ref {b.reference}</span>
              <h2 id="booking-detail-title" className={styles.modalTitle}>
                {packageTitle}
              </h2>
              <div className={styles.headerBadges}>
                <span className={`${styles.statusBadge} ${statusInfo.cls}`}>
                  {statusInfo.label}
                </span>
                <span className={styles.paymentPill}>Payment: {paymentLabel}</span>
              </div>
            </div>
            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close booking details"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className={styles.modalBody}>
          {/* 1. Trip Information */}
          <section className={styles.sectionBox} aria-label="Trip summary">
            <h3 className={styles.sectionHeading}>Trip &amp; Passenger Information</h3>
            <div className={styles.infoGrid}>
              <div>
                <span className={styles.infoLabel}>Booking Reference</span>
                <span className={styles.infoValue}>{b.reference}</span>
              </div>
              {destinationName && (
                <div>
                  <span className={styles.infoLabel}>Destination</span>
                  <span className={styles.infoValue}>{destinationName}</span>
                </div>
              )}
              <div>
                <span className={styles.infoLabel}>
                  {returnDate ? "Departure & Return" : "Departure Date"}
                </span>
                <span className={styles.infoValue}>
                  {formatDate(departureDate)}
                  {returnDate ? ` → ${formatDate(returnDate)}` : ""}
                </span>
              </div>
              {departureCity && (
                <div>
                  <span className={styles.infoLabel}>Departure City</span>
                  <span className={styles.infoValue}>{departureCity}</span>
                </div>
              )}
              <div>
                <span className={styles.infoLabel}>Travellers</span>
                <span className={styles.infoValue}>
                  {b.adults} {b.adults === 1 ? "adult" : "adults"}, {b.children}{" "}
                  {b.children === 1 ? "child" : "children"}
                </span>
              </div>
              {breakdown.room_type && (
                <div>
                  <span className={styles.infoLabel}>Room Basis</span>
                  <span className={styles.infoValue} style={{ textTransform: "capitalize" }}>
                    {breakdown.room_type}
                  </span>
                </div>
              )}
              {b.created_at && (
                <div>
                  <span className={styles.infoLabel}>Booked On</span>
                  <span className={styles.infoValue}>{formatDate(b.created_at)}</span>
                </div>
              )}
            </div>
          </section>

          {/* 2. Financial Summary */}
          <section className={styles.sectionBox} aria-label="Financial summary">
            <h3 className={styles.sectionHeading}>Payment &amp; Pricing Summary</h3>
            <div className={styles.amountsGrid}>
              <div className={styles.amountStat}>
                <span className={styles.infoLabel}>Total Amount</span>
                <span className={styles.amountBig}>{formatINR(totalAmount)}</span>
              </div>
              <div className={styles.amountStat}>
                <span className={styles.infoLabel}>Amount Paid</span>
                <span className={`${styles.amountBig} ${styles.paidText}`}>
                  {formatINR(paidAmount)}
                </span>
              </div>
              <div className={styles.amountStat}>
                <span className={styles.infoLabel}>Remaining Balance</span>
                <span
                  className={`${styles.amountBig} ${
                    remainingBalance > 0 && b.status !== "CANCELLED" ? styles.dueText : ""
                  }`}
                >
                  {formatINR(remainingBalance)}
                </span>
              </div>
            </div>

            {totalAmount > 0 && b.status !== "CANCELLED" && (
              <>
                <div className={styles.progressMeta}>
                  <span>Payment Progress</span>
                  <span>{progressPct}% paid</span>
                </div>
                <div className={styles.progressTrack}>
                  <div
                    className={`${styles.progressFill} ${
                      progressPct >= 100 ? styles.progressFillDone : ""
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </>
            )}

            {breakdown.subtotal != null && (
              <div className={styles.breakdownList}>
                <span>Base Fare: <strong>{formatINR(breakdown.subtotal)}</strong></span>
                {breakdown.gst > 0 && (
                  <span>GST ({breakdown.gst_percent}%): <strong>{formatINR(breakdown.gst)}</strong></span>
                )}
                {breakdown.tcs > 0 && (
                  <span>TCS ({breakdown.tcs_percent}%): <strong>{formatINR(breakdown.tcs)}</strong></span>
                )}
                {breakdown.advance > 0 && (
                  <span>Advance ({breakdown.advance_percent || 30}%): <strong>{formatINR(breakdown.advance)}</strong></span>
                )}
              </div>
            )}
          </section>

          {/* 3. Recorded Payment History */}
          <section className={styles.sectionBox} aria-label="Payment history">
            <h3 className={styles.sectionHeading}>Recorded Payment History</h3>
            {Array.isArray(b.payments) && b.payments.length > 0 ? (
              <div className={styles.paymentsTable}>
                {b.payments.map((p) => (
                  <div key={p.id} className={styles.paymentRow}>
                    <div>
                      <span className={styles.paymentMethod}>{p.method} Payment</span>
                      {p.created_at && (
                        <div className={styles.paymentDate}>{formatDate(p.created_at)}</div>
                      )}
                    </div>
                    <div className={styles.paymentRight}>
                      <span className={styles.paymentAmt}>{formatINR(p.amount)}</span>
                      <span className={styles.paymentState}>{p.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.unavailableNote}>No payments recorded yet for this booking.</p>
            )}
          </section>

          {/* 4. Day-Wise Travel Itinerary (Only Real API Data) */}
          <section className={styles.sectionBox} aria-label="Travel itinerary">
            <h3 className={styles.sectionHeading}>Day-Wise Travel Itinerary</h3>
            {loadingExtra && itinerary.length === 0 ? (
              <p className={styles.unavailableNote}>Checking package itinerary details...</p>
            ) : itinerary.length > 0 ? (
              <div className={styles.timeline}>
                {itinerary.map((item, idx) => {
                  const dayNum = item.day ?? idx + 1;
                  const extraMeta = [
                    item.accommodation || item.hotel
                      ? `Stay: ${item.accommodation || item.hotel}`
                      : null,
                    item.transport ? `Transport: ${item.transport}` : null,
                    item.meals ? `Meals: ${item.meals}` : null,
                  ].filter(Boolean);

                  return (
                    <div key={`${dayNum}-${idx}`} className={styles.dayCard}>
                      <div className={styles.dayTop}>
                        <span className={styles.dayPill}>Day {dayNum}</span>
                        {item.title && <h4 className={styles.dayTitle}>{item.title}</h4>}
                      </div>
                      {item.description && <p className={styles.dayDesc}>{item.description}</p>}
                      {Array.isArray(item.activities) && item.activities.length > 0 && (
                        <p className={styles.dayDesc} style={{ marginTop: 6 }}>
                          Activities: {item.activities.join(", ")}
                        </p>
                      )}
                      {extraMeta.length > 0 && (
                        <div className={styles.dayMetaTags}>
                          {extraMeta.map((tag) => (
                            <span key={tag} className={styles.dayMetaTag}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className={styles.unavailableNote}>
                Detailed day-wise itinerary information is currently unavailable for this booking.
              </p>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className={styles.modalFooter}>
          <div className={styles.footerActions}>
            {canPay && (
              <Button
                size="sm"
                loading={payingId === b.id}
                disabled={payingId !== null}
                onClick={() => onPay?.(b.id)}
              >
                {paidAmount > 0 ? "Pay balance (mock)" : "Pay advance (mock)"}
              </Button>
            )}
            {packageSlug && (
              <Link to={`/packages/${packageSlug}`} className={styles.secondaryLink} onClick={onClose}>
                <span>View Package Page</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            )}
          </div>
          <button type="button" className={styles.closeFooterBtn} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
