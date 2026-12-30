import React, { useEffect, useMemo, useRef, useState } from "react";
import { formatINR } from "../../utils/formatter";
import styles from "./DeparturesCalendarView.module.css";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toIsoDate(year, monthIdx, day) {
  const m = String(monthIdx + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function formatReadableDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function getStatusClass(status) {
  const s = (status || "").toUpperCase();
  if (s === "GUARANTEED") return styles.pillGuaranteed;
  if (s === "OPEN") return styles.pillOpen;
  if (s === "CLOSED" || s === "CANCELLED" || s === "FULL") return styles.pillClosed;
  return styles.pillDefault;
}

function getSeatsInfo(dep) {
  const cap = Number(dep.capacity) || 0;
  const booked = Number(dep.booked) || 0;
  const held = Number(dep.held || dep.held_seats) || 0;
  const blocked = Number(dep.blocked_seats) || 0;
  const left = Math.max(0, cap - booked - held - blocked);
  return { cap, booked, held, left };
}

export default function DeparturesCalendarView({
  departures = [],
  monthFilter = "",
  onEditDeparture,
  onCloneDeparture,
  onAddDepartureForDate,
}) {
  const today = new Date();
  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

  const [cursor, setCursor] = useState(() => {
    if (monthFilter && /^\d{4}-\d{2}$/.test(monthFilter)) {
      const [y, m] = monthFilter.split("-").map(Number);
      return { year: y, month: m - 1 };
    }
    if (departures.length > 0 && departures[0].start_date) {
      const d = new Date(departures[0].start_date);
      if (!Number.isNaN(d.getTime())) {
        return { year: d.getFullYear(), month: d.getMonth() };
      }
    }
    return { year: today.getFullYear(), month: today.getMonth() };
  });

  const [selectedDep, setSelectedDep] = useState(null);
  const [dayOverflow, setDayOverflow] = useState(null); // { dateIso, items }
  const popoverRef = useRef(null);

  // Sync calendar month when top month filter changes
  useEffect(() => {
    if (monthFilter && /^\d{4}-\d{2}$/.test(monthFilter)) {
      const [y, m] = monthFilter.split("-").map(Number);
      setCursor({ year: y, month: m - 1 });
    }
  }, [monthFilter]);

  // Close popovers on Escape or click-outside
  useEffect(() => {
    if (!selectedDep && !dayOverflow) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedDep(null);
        setDayOverflow(null);
      }
    };
    const onMouseDown = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setSelectedDep(null);
        setDayOverflow(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [selectedDep, dayOverflow]);

  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const goPrevMonth = () => {
    setSelectedDep(null);
    setDayOverflow(null);
    setCursor((prev) =>
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 }
    );
  };

  const goNextMonth = () => {
    setSelectedDep(null);
    setDayOverflow(null);
    setCursor((prev) =>
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 }
    );
  };

  const goToday = () => {
    setSelectedDep(null);
    setDayOverflow(null);
    setCursor({ year: today.getFullYear(), month: today.getMonth() });
  };

  const { depsByDate, monthStats, cells, conflictsByDepId } = useMemo(() => {
    const map = new Map();
    const monthPrefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;
    let total = 0;
    let guaranteed = 0;
    let closed = 0;

    // Tour Leader overlap detection (ignoring CANCELLED/CLOSED)
    const conflictsMap = new Map();
    const byLeader = new Map();
    departures.forEach((dep) => {
      const st = (dep.status || "").toUpperCase();
      if (st === "CANCELLED" || st === "CLOSED") return;
      const leaderKey = dep.tour_leader_id
        ? `id:${dep.tour_leader_id}`
        : (dep.tour_leader_name || dep.leader?.name)
          ? `name:${(dep.tour_leader_name || dep.leader?.name).trim().toLowerCase()}`
          : null;
      if (!leaderKey || !dep.start_date) return;
      if (!byLeader.has(leaderKey)) byLeader.set(leaderKey, []);
      byLeader.get(leaderKey).push(dep);
    });

    byLeader.forEach((list) => {
      for (let i = 0; i < list.length; i += 1) {
        const a = list[i];
        const aStart = String(a.start_date).slice(0, 10);
        const aEnd = String(a.end_date || a.start_date).slice(0, 10);
        const leaderName = a.tour_leader_name || a.leader?.name || "Tour Leader";
        for (let j = i + 1; j < list.length; j += 1) {
          const b = list[j];
          const bStart = String(b.start_date).slice(0, 10);
          const bEnd = String(b.end_date || b.start_date).slice(0, 10);
          if (aStart <= bEnd && bStart <= aEnd) {
            if (!conflictsMap.has(a.id)) conflictsMap.set(a.id, []);
            if (!conflictsMap.has(b.id)) conflictsMap.set(b.id, []);
            conflictsMap.get(a.id).push({
              leaderName,
              otherTitle: b.package_title || `Departure #${b.id}`,
              otherDates: `${formatReadableDate(bStart)} – ${formatReadableDate(bEnd)}`,
            });
            conflictsMap.get(b.id).push({
              leaderName,
              otherTitle: a.package_title || `Departure #${a.id}`,
              otherDates: `${formatReadableDate(aStart)} – ${formatReadableDate(aEnd)}`,
            });
          }
        }
      }
    });

    departures.forEach((dep) => {
      const dateStr = (dep.start_date || "").slice(0, 10);
      if (!dateStr) return;
      if (!map.has(dateStr)) map.set(dateStr, []);
      map.get(dateStr).push(dep);

      if (dateStr.startsWith(monthPrefix)) {
        total += 1;
        const st = (dep.status || "").toUpperCase();
        if (st === "GUARANTEED") guaranteed += 1;
        if (st === "CLOSED" || st === "CANCELLED" || st === "FULL") closed += 1;
      }
    });

    const firstDayOfWeek = new Date(cursor.year, cursor.month, 1).getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const gridCells = [];

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      gridCells.push({ empty: true, key: `empty-start-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toIsoDate(cursor.year, cursor.month, day);
      gridCells.push({
        empty: false,
        day,
        iso,
        isToday: iso === todayIso,
        items: map.get(iso) || [],
        key: iso,
      });
    }
    const trailing = (7 - (gridCells.length % 7)) % 7;
    for (let i = 0; i < trailing; i += 1) {
      gridCells.push({ empty: true, key: `empty-end-${i}` });
    }

    return {
      depsByDate: map,
      monthStats: { total, guaranteed, closed },
      cells: gridCells,
      conflictsByDepId: conflictsMap,
    };
  }, [departures, cursor, todayIso]);

  return (
    <div className={styles.calendarCard}>
      {/* Month Header & Live Summary Strip */}
      <div className={styles.calHeader}>
        <div className={styles.calNavGroup}>
          <button
            type="button"
            className={styles.navBtn}
            onClick={goPrevMonth}
            aria-label="Previous month"
          >
            &larr;
          </button>
          <h2 className={styles.monthTitle}>{monthLabel}</h2>
          <button
            type="button"
            className={styles.navBtn}
            onClick={goNextMonth}
            aria-label="Next month"
          >
            Next &rarr;
          </button>
          <button
            type="button"
            className={styles.todayBtn}
            onClick={goToday}
          >
            Today
          </button>
        </div>

        <div className={styles.summaryStrip} aria-live="polite">
          <span><strong>{monthStats.total}</strong> Departure{monthStats.total === 1 ? "" : "s"}</span>
          <span className={styles.dotSep} aria-hidden="true">&middot;</span>
          <span className={styles.statGuaranteed}><strong>{monthStats.guaranteed}</strong> Guaranteed</span>
          <span className={styles.dotSep} aria-hidden="true">&middot;</span>
          <span className={styles.statClosed}><strong>{monthStats.closed}</strong> Closed</span>
        </div>
      </div>

      {monthStats.total === 0 && (
        <div className={styles.emptyMonthNotice}>
          No departures scheduled in this month
        </div>
      )}

      {/* 7-Column Weekday Header */}
      <div className={styles.gridWrap}>
        <div className={styles.weekdaysRow}>
          {WEEKDAYS.map((wd) => (
            <div key={wd} className={styles.weekdayCell}>{wd}</div>
          ))}
        </div>

        {/* 7-Column Day Grid */}
        <div className={styles.daysGrid}>
          {cells.map((cell) => {
            if (cell.empty) {
              return <div key={cell.key} className={styles.dayCellEmpty} aria-hidden="true" />;
            }
            const visibleItems = cell.items.slice(0, 3);
            const overflowCount = cell.items.length - visibleItems.length;

            return (
              <div
                key={cell.key}
                className={`${styles.dayCell} ${cell.isToday ? styles.dayCellToday : ""}`}
              >
                <div className={styles.dayNumRow}>
                  <div className={styles.dayNumLeft}>
                    <span className={`${styles.dayNum} ${cell.isToday ? styles.dayNumToday : ""}`}>
                      {cell.day}
                    </span>
                    {cell.isToday && <span className={styles.todayBadge}>Today</span>}
                  </div>
                  {onAddDepartureForDate && (
                    <button
                      type="button"
                      className={styles.cellAddBtn}
                      onClick={() => onAddDepartureForDate(cell.iso)}
                      aria-label={`Add departure on ${formatReadableDate(cell.iso)}`}
                      title={`Add departure on ${formatReadableDate(cell.iso)}`}
                    >
                      +
                    </button>
                  )}
                </div>

                <div className={styles.pillsStack}>
                  {visibleItems.map((dep) => {
                    const { left } = getSeatsInfo(dep);
                    const st = (dep.status || "").toUpperCase();
                    const isSoldOut = left === 0 && st !== "CANCELLED" && st !== "CLOSED";
                    const isLowSeats = !isSoldOut && left >= 1 && left <= 5 && st !== "CANCELLED" && st !== "CLOSED";
                    const depConflicts = conflictsByDepId.get(dep.id) || [];
                    const shortTitle = (dep.package_title || "Departure").split(" ").slice(0, 2).join(" ");
                    const cityLabel = dep.departure_city || dep.city || "";
                    const pillLabel = [shortTitle, cityLabel, isSoldOut ? "Sold out" : `${left} left`].filter(Boolean).join(" · ");

                    return (
                      <button
                        key={dep.id}
                        type="button"
                        className={`${styles.depPill} ${getStatusClass(dep.status)}`}
                        onClick={() => {
                          setDayOverflow(null);
                          setSelectedDep(dep);
                        }}
                        title={
                          depConflicts.length > 0
                            ? `${dep.package_title} — Leader conflict`
                            : isLowSeats
                              ? `${dep.package_title} — Only ${left} seats left`
                              : isSoldOut
                                ? `${dep.package_title} — Sold out`
                                : `${dep.package_title} (${dep.status})`
                        }
                      >
                        <span className={styles.pillInner}>
                          {isSoldOut && (
                            <span className={styles.seatDotSoldOut} title="Sold out" aria-label="Sold out" />
                          )}
                          {isLowSeats && (
                            <span className={styles.seatDotLow} title={`Only ${left} seats left`} aria-label={`Only ${left} seats left`} />
                          )}
                          <span className={styles.pillText}>{pillLabel}</span>
                          {depConflicts.length > 0 && (
                            <span className={styles.conflictIcon} title="Tour leader date conflict" aria-label="Tour leader date conflict">
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                                <path d="M12 9v4" />
                                <path d="M12 17h.01" />
                              </svg>
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}

                  {overflowCount > 0 && (
                    <button
                      type="button"
                      className={styles.moreBtn}
                      onClick={() => {
                        setSelectedDep(null);
                        setDayOverflow({ dateIso: cell.iso, items: cell.items });
                      }}
                    >
                      +{overflowCount} more
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Day Overflow List Popover */}
      {dayOverflow && (
        <div className={styles.popoverOverlay} role="presentation">
          <div ref={popoverRef} className={styles.popoverCard} role="dialog" aria-modal="true" aria-label="All departures on day">
            <div className={styles.popoverHeader}>
              <div>
                <h3 className={styles.popoverTitle}>Departures on {formatReadableDate(dayOverflow.dateIso)}</h3>
                <span className={styles.popoverSub}>{dayOverflow.items.length} scheduled</span>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setDayOverflow(null)}
                aria-label="Close day list"
              >
                ✕
              </button>
            </div>
            <div className={styles.overflowList}>
              {dayOverflow.items.map((dep) => {
                const { left } = getSeatsInfo(dep);
                return (
                  <button
                    key={dep.id}
                    type="button"
                    className={`${styles.depPill} ${styles.overflowPill} ${getStatusClass(dep.status)}`}
                    onClick={() => {
                      setDayOverflow(null);
                      setSelectedDep(dep);
                    }}
                  >
                    <span>{dep.package_title}</span>
                    <span>{dep.departure_city || dep.city || "-"} · {left} left</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Departure Quick Summary Popover */}
      {selectedDep && (() => {
        const { cap, booked, held, left } = getSeatsInfo(selectedDep);
        const pricePaise = selectedDep.price || selectedDep.price_from || 0;
        const leaderName = selectedDep.tour_leader_name || selectedDep.leader?.name || "Unassigned";
        const selectedConflicts = conflictsByDepId.get(selectedDep.id) || [];
        return (
          <div className={styles.popoverOverlay} role="presentation">
            <div ref={popoverRef} className={styles.popoverCard} role="dialog" aria-modal="true" aria-label="Departure summary">
              <div className={styles.popoverHeader}>
                <div>
                  <span className={`${styles.statusBadge} ${getStatusClass(selectedDep.status)}`}>
                    {selectedDep.status}
                  </span>
                  <h3 className={styles.popoverTitle} style={{ marginTop: 6 }}>
                    {selectedDep.package_title || `Departure #${selectedDep.id}`}
                  </h3>
                </div>
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={() => setSelectedDep(null)}
                  aria-label="Close summary"
                >
                  ✕
                </button>
              </div>

              {selectedConflicts.length > 0 && (
                <div className={styles.conflictAlertBox} role="alert">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                    <path d="M12 9v4" />
                    <path d="M12 17h.01" />
                  </svg>
                  <div>
                    {selectedConflicts.map((c, idx) => (
                      <div key={idx}>
                        Conflict: <strong>{c.leaderName}</strong> is also assigned to{" "}
                        <strong>{c.otherTitle}</strong> ({c.otherDates}).
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className={styles.summaryGrid}>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Dates</span>
                  <span className={styles.summaryValue}>
                    {formatReadableDate(selectedDep.start_date)} &rarr; {formatReadableDate(selectedDep.end_date)}
                  </span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Departure City</span>
                  <span className={styles.summaryValue}>{selectedDep.departure_city || selectedDep.city || "-"}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Price</span>
                  <span className={styles.summaryValue}>{formatINR(pricePaise)}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Tour Leader</span>
                  <span className={styles.summaryValue}>{leaderName}</span>
                </div>
                <div className={styles.summaryItem} style={{ gridColumn: "span 2" }}>
                  <span className={styles.summaryLabel}>Booked / Held / Left / Capacity</span>
                  <span className={styles.summaryValue}>
                    {booked} booked &middot; {held} held &middot; <strong>{left} left</strong> / {cap} cap
                  </span>
                </div>
              </div>

              <div className={styles.popoverActions}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => {
                    const id = selectedDep.id;
                    setSelectedDep(null);
                    onCloneDeparture?.(id);
                  }}
                >
                  Clone
                </button>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={() => {
                    const id = selectedDep.id;
                    setSelectedDep(null);
                    onEditDeparture?.(id);
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={() => setSelectedDep(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
