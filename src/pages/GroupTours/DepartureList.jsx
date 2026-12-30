import { formatINR, formatDate } from "../../utils/formatter";
import { resolveImageUrl, PACKAGE_FALLBACK_IMAGE } from "../../utils/helper";
import styles from "./GroupTours.module.css";

export default function DepartureList({
  departures = [],
  t,
  onViewDetails,
  onReserve,
  onWaitlist,
  onEnquire,
}) {
  return (
    <div className={styles.listTableWrap}>
      <table className={styles.listTable}>
        <thead>
          <tr>
            <th>{t.list.tour}</th>
            <th>{t.list.destination}</th>
            <th>{t.list.dates}</th>
            <th>{t.list.city}</th>
            <th>{t.list.seats}</th>
            <th>{t.list.price}</th>
            <th>{t.list.actions}</th>
          </tr>
        </thead>
        <tbody>
          {departures.map((dep) => {
            const pkg = dep.package || {};
            const seatsLeft = dep.seats_left ?? 0;
            const capacity = dep.capacity || 30;
            const isSoldOut = dep.status === "SOLD_OUT" || seatsLeft === 0;
            const isFewSeats = dep.status === "FEW_SEATS" || (seatsLeft > 0 && seatsLeft <= 5);
            const seatsPct = Math.min(100, Math.max(0, Math.round((seatsLeft / capacity) * 100)));
            const barColor = isSoldOut ? "#64748b" : isFewSeats ? "#ef4444" : "#10b981";

            return (
              <tr key={dep.id}>
                <td>
                  <div className={styles.listTourCell}>
                    <img
                      src={resolveImageUrl(pkg.cover_image) || PACKAGE_FALLBACK_IMAGE}
                      alt={pkg.title}
                      className={styles.listThumb}
                      onError={(e) => {
                        if (e.target.src !== PACKAGE_FALLBACK_IMAGE) e.target.src = PACKAGE_FALLBACK_IMAGE;
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, color: "var(--text)" }}>{pkg.title}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                        {pkg.days} Days / {pkg.nights || pkg.days - 1} Nights
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={styles.destinationChip}>{pkg.destination || "Destination"}</span>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {formatDate(dep.start_date)} - {formatDate(dep.end_date)}
                </td>
                <td>{dep.departure_city}</td>
                <td style={{ minWidth: 120 }}>
                  <div style={{ fontSize: "0.75rem", marginBottom: 4, fontWeight: 600 }}>
                    {seatsLeft} of {capacity}
                  </div>
                  <div className={styles.progressBarBg}>
                    <div
                      className={styles.progressBarFill}
                      style={{ width: `${seatsPct}%`, backgroundColor: barColor }}
                    />
                  </div>
                </td>
                <td>
                  <div>
                    {dep.original_price && dep.price_from < dep.original_price && (
                      <span className={styles.originalPrice}>{formatINR(dep.original_price)}</span>
                    )}
                    <span style={{ fontWeight: 700, color: "var(--primary)" }}>{formatINR(dep.price_from)}</span>
                  </div>
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className={styles.btnOutline}
                      style={{ padding: "6px 10px", fontSize: "0.75rem" }}
                      onClick={() => onViewDetails(dep)}
                    >
                      {t.card.viewDetails}
                    </button>
                    {isSoldOut ? (
                      <button
                        type="button"
                        className={styles.btnWaitlist}
                        style={{ padding: "6px 10px", fontSize: "0.75rem" }}
                        onClick={() => onWaitlist(dep)}
                      >
                        {t.card.joinWaitlist}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={styles.btnPrimary}
                        style={{ padding: "6px 10px", fontSize: "0.75rem" }}
                        onClick={() => onReserve(dep)}
                      >
                        {t.card.reserveSeat}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
