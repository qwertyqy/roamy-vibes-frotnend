import { useState, useEffect } from "react";
import { getDeparturesCalendar } from "../../services/departure.service";
import { formatINR, formatDate } from "../../utils/formatter";
import styles from "./GroupTours.module.css";

export default function DepartureCalendar({
  t,
  allDepartures = [],
  initialMonth,
  onViewDetails,
  onReserve,
  onWaitlist,
}) {
  const today = new Date();
  const currentMonthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const [activeMonth, setActiveMonth] = useState(initialMonth || currentMonthStr);
  const [calendarData, setCalendarData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    getDeparturesCalendar(activeMonth)
      .then((data) => {
        if (mounted) setCalendarData(data);
      })
      .catch((err) => {
        console.error("Calendar fetch error:", err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeMonth]);

  const [year, monthNum] = activeMonth.split("-").map(Number);
  const monthDate = new Date(year, monthNum - 1, 1);
  const monthName = monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const prevMonth = () => {
    const d = new Date(year, monthNum - 2, 1);
    const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    setActiveMonth(mStr);
    setSelectedDate(null);
  };

  const nextMonth = () => {
    const d = new Date(year, monthNum, 1);
    const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    setActiveMonth(mStr);
    setSelectedDate(null);
  };

  const goToday = () => {
    setActiveMonth(currentMonthStr);
    setSelectedDate(null);
  };

  // Build 7-day grid cells
  const firstDayOfWeek = monthDate.getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, monthNum, 0).getDate();

  const daysMap = {};
  if (calendarData?.days) {
    for (const d of calendarData.days) {
      daysMap[d.date] = d;
    }
  }

  // Filter departures matching selected date
  const dayDepartures = selectedDate
    ? allDepartures.filter((dep) => dep.start_date === selectedDate)
    : [];

  const dayHeaders = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className={styles.calendarContainer}>
      {/* CALENDAR NAVIGATION */}
      <div className={styles.calendarNav}>
        <div className={styles.calendarMonthTitle}>
          {monthName} {loading && <span style={{ fontSize: "0.85rem", color: "var(--muted)" }}>⏳</span>}
        </div>
        <div className={styles.calendarNavBtns}>
          <button type="button" className={styles.btnOutline} onClick={prevMonth}>
            ← {t.calendar.prevMonth}
          </button>
          <button type="button" className={styles.btnOutline} onClick={goToday}>
            {t.calendar.today}
          </button>
          <button type="button" className={styles.btnOutline} onClick={nextMonth}>
            {t.calendar.nextMonth} →
          </button>
        </div>
      </div>

      <div className={styles.calendarLayout}>
        {/* CALENDAR GRID */}
        <div>
          <div className={styles.calendarGrid} style={{ marginBottom: 8 }}>
            {dayHeaders.map((dh) => (
              <div key={dh} className={styles.calendarDayHeader}>
                {dh}
              </div>
            ))}
          </div>

          <div className={styles.calendarGrid}>
            {/* Empty padding cells for start of month */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className={`${styles.calendarCell} ${styles.calendarCellEmpty}`} />
            ))}

            {/* Day Cells */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateStr = `${year}-${String(monthNum).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
              const dayInfo = daysMap[dateStr];
              const count = dayInfo?.departure_count || 0;
              const hasTours = count > 0;
              const isSelected = selectedDate === dateStr;

              return (
                <div
                  key={dateStr}
                  className={`${styles.calendarCell} ${hasTours ? styles.calendarCellHasTours : ""} ${
                    isSelected ? styles.calendarCellActive : ""
                  }`}
                  onClick={() => {
                    setSelectedDate(dateStr);
                  }}
                  tabIndex={0}
                  role="button"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setSelectedDate(dateStr);
                    }
                  }}
                >
                  <span className={styles.cellDateNum}>{dayNum}</span>
                  {hasTours && (
                    <div className={styles.cellToursInfo}>
                      <span className={styles.cellCountBadge}>
                        {t.calendar.departuresCount.replace("{count}", count)}
                      </span>
                      {dayInfo.lowest_price && (
                        <div className={styles.cellPrice}>
                          {t.calendar.fromPrice.replace("{price}", Math.round(dayInfo.lowest_price / 100).toLocaleString("en-IN"))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* SIDE PANEL FOR SELECTED DAY */}
        <div className={styles.calendarSidePanel}>
          <h4 className={styles.sidePanelTitle}>
            {selectedDate
              ? t.calendar.toursOnDate.replace("{date}", formatDate(selectedDate))
              : t.calendar.clickToView}
          </h4>

          {selectedDate ? (
            dayDepartures.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {dayDepartures.map((dep) => (
                  <div
                    key={dep.id}
                    style={{
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      padding: 12,
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: 4, color: "var(--text)" }}>
                      {dep.package?.title}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginBottom: 8 }}>
                      {dep.departure_city} • {dep.seats_left} seats left
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ fontWeight: 700, color: "var(--primary)", fontSize: "0.95rem" }}>
                        {formatINR(dep.price_from)}
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className={styles.btnOutline}
                          style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                          onClick={() => onViewDetails(dep)}
                        >
                          Details
                        </button>
                        {dep.seats_left > 0 ? (
                          <button
                            type="button"
                            className={styles.btnPrimary}
                            style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                            onClick={() => onReserve(dep)}
                          >
                            Book
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={styles.btnWaitlist}
                            style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                            onClick={() => onWaitlist(dep)}
                          >
                            Waitlist
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: "0.875rem", color: "var(--muted)" }}>
                {t.calendar.noToursThisDay}
              </p>
            )
          ) : (
            <p style={{ fontSize: "0.875rem", color: "var(--muted)" }}>
              {t.calendar.clickToView}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
