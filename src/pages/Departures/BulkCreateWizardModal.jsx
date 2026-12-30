import React, { useEffect, useMemo, useState } from "react";
import { createAdminDeparture } from "../../services/departure.service";
import { errorMessage } from "../../services/api";
import { formatINR } from "../../utils/formatter";
import styles from "./BulkCreateWizardModal.module.css";

const WEEKDAYS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

function addDaysIso(isoDate, daysToAdd) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysToAdd));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function formatShortIso(isoDate) {
  if (!isoDate) return "-";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function generateWeeklyDates(fromIso, toIso, selectedDays) {
  if (!fromIso || !toIso || selectedDays.length === 0 || fromIso > toIso) return [];
  const daySet = new Set(selectedDays);
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  const curr = new Date(Date.UTC(fy, fm - 1, fd));
  const end = new Date(Date.UTC(ty, tm - 1, td));
  const out = [];
  let guard = 0;
  while (curr <= end && guard < 400) {
    if (daySet.has(curr.getUTCDay())) {
      const yy = curr.getUTCFullYear();
      const mm = String(curr.getUTCMonth() + 1).padStart(2, "0");
      const dd = String(curr.getUTCDate()).padStart(2, "0");
      out.push(`${yy}-${mm}-${dd}`);
    }
    curr.setUTCDate(curr.getUTCDate() + 1);
    guard += 1;
  }
  return out;
}

export default function BulkCreateWizardModal({
  isOpen,
  packagesList = [],
  citiesList = [],
  tagsList = [],
  leadersList = [],
  existingDepartures = [],
  onClose,
  onCreated,
  showToast,
}) {
  const [step, setStep] = useState(1);

  // Step 1: Trip Defaults
  const [packageId, setPackageId] = useState("");
  const [selectedCityIds, setSelectedCityIds] = useState([]);
  const [priceInr, setPriceInr] = useState("");
  const [capacity, setCapacity] = useState(30);
  const [tourLeaderId, setTourLeaderId] = useState("");
  const [statusVal, setStatusVal] = useState("OPEN");
  const [selectedTagIds, setSelectedTagIds] = useState([]);

  // Step 2: Dates
  const [dateMode, setDateMode] = useState("weekly"); // weekly | custom
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [weekdays, setWeekdays] = useState([5]); // Friday default
  const [customDateInput, setCustomDateInput] = useState("");
  const [customDates, setCustomDates] = useState([]);

  // Step 3: Selection & Execution
  const [uncheckedKeys, setUncheckedKeys] = useState(() => new Set());
  const [removedKeys, setRemovedKeys] = useState(() => new Set());
  const [creating, setCreating] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [resultSummary, setResultSummary] = useState(null);
  const [stepError, setStepError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setPackageId(packagesList[0] ? String(packagesList[0].id) : "");
    setPriceInr(packagesList[0]?.base_price ? String(Math.round(packagesList[0].base_price / 100)) : "");
    const defaultCity = citiesList.find((c) => c.name.toLowerCase() === "chennai") || citiesList[0];
    setSelectedCityIds(defaultCity ? [defaultCity.id] : []);
    setCapacity(30);
    setTourLeaderId("");
    setStatusVal("OPEN");
    setSelectedTagIds([]);
    setDateMode("weekly");
    setFromDate("");
    setToDate("");
    setWeekdays([5]);
    setCustomDateInput("");
    setCustomDates([]);
    setUncheckedKeys(new Set());
    setRemovedKeys(new Set());
    setCreating(false);
    setProgress({ done: 0, total: 0 });
    setResultSummary(null);
    setStepError("");
  }, [isOpen, packagesList, citiesList]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !creating) onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, creating, onClose]);

  const selectedPkg = useMemo(
    () => packagesList.find((p) => String(p.id) === String(packageId)) || null,
    [packagesList, packageId]
  );

  const offsetDays = useMemo(() => {
    if (!selectedPkg) return 4;
    if (Number(selectedPkg.duration_nights) > 0) return Number(selectedPkg.duration_nights);
    return Math.max(0, (Number(selectedPkg.duration_days) || 1) - 1);
  }, [selectedPkg]);

  const handlePackageChange = (newPkgId) => {
    setPackageId(newPkgId);
    const pkg = packagesList.find((p) => String(p.id) === String(newPkgId));
    if (pkg?.base_price) {
      setPriceInr(String(Math.round(pkg.base_price / 100)));
    }
  };

  const generatedStartDates = useMemo(() => {
    if (dateMode === "weekly") {
      return generateWeeklyDates(fromDate, toDate, weekdays);
    }
    return [...customDates].sort();
  }, [dateMode, fromDate, toDate, weekdays, customDates]);

  const existingKeys = useMemo(() => {
    const set = new Set();
    existingDepartures.forEach((d) => {
      const sd = String(d.start_date || "").slice(0, 10);
      const city = (d.departure_city || d.city || "").trim().toLowerCase();
      set.add(`${d.package_id}:${sd}:${city}`);
    });
    return set;
  }, [existingDepartures]);

  const previewRows = useMemo(() => {
    const rows = [];
    const chosenCities = citiesList.filter((c) => selectedCityIds.includes(c.id));
    generatedStartDates.forEach((startDate) => {
      const endDate = addDaysIso(startDate, offsetDays);
      chosenCities.forEach((cityObj) => {
        const key = `${cityObj.id}:${startDate}`;
        const duplicateKey = `${packageId}:${startDate}:${cityObj.name.trim().toLowerCase()}`;
        rows.push({
          key,
          cityObj,
          startDate,
          endDate,
          isDuplicate: existingKeys.has(duplicateKey),
        });
      });
    });
    return rows;
  }, [citiesList, selectedCityIds, generatedStartDates, offsetDays, packageId, existingKeys]);

  const visiblePreviewRows = useMemo(
    () => previewRows.filter((r) => !removedKeys.has(r.key)),
    [previewRows, removedKeys]
  );

  const selectedRows = useMemo(
    () => visiblePreviewRows.filter((r) => !uncheckedKeys.has(r.key)),
    [visiblePreviewRows, uncheckedKeys]
  );

  if (!isOpen) return null;

  const toggleCity = (id) => {
    setSelectedCityIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleTag = (id) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleWeekday = (day) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleAddCustomDate = () => {
    if (!customDateInput) return;
    if (!customDates.includes(customDateInput)) {
      setCustomDates((prev) => [...prev, customDateInput].sort());
    }
    setCustomDateInput("");
  };

  const handleNext = () => {
    setStepError("");
    if (step === 1) {
      if (!packageId) {
        setStepError("Please select a package.");
        return;
      }
      if (selectedCityIds.length === 0) {
        setStepError("Please select at least one departure city.");
        return;
      }
      if (!priceInr || Number(priceInr) <= 0) {
        setStepError("Please enter a valid price per person.");
        return;
      }
      if (!capacity || Number(capacity) <= 0) {
        setStepError("Please enter a valid seat capacity.");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (generatedStartDates.length === 0) {
        setStepError("Please generate or add at least one valid start date.");
        return;
      }
      setUncheckedKeys(new Set());
      setRemovedKeys(new Set());
      setResultSummary(null);
      setStep(3);
    }
  };

  const handleExecuteBulkCreate = async () => {
    if (creating || selectedRows.length === 0) return;
    setCreating(true);
    setStepError("");
    setResultSummary(null);
    setProgress({ done: 0, total: selectedRows.length });

    const pricePaise = Math.round(parseFloat(priceInr) * 100);
    let createdCount = 0;
    const failures = [];

    for (let i = 0; i < selectedRows.length; i += 1) {
      const row = selectedRows[i];
      const payload = {
        package_id: parseInt(packageId, 10),
        start_date: row.startDate,
        end_date: row.endDate,
        city_id: row.cityObj.id,
        departure_city: row.cityObj.name,
        capacity: parseInt(capacity, 10),
        min_group_size: Math.min(15, parseInt(capacity, 10)),
        price: pricePaise,
        price_override: pricePaise,
        early_bird_price: null,
        early_bird_until: null,
        price_by_room: {
          twin: null,
          triple: null,
          single_supplement: null,
          child_with_bed: null,
          child_no_bed: null,
        },
        transport_mode: "flight",
        flight_included: false,
        pickup_point: null,
        pickup_time: null,
        tag_ids: selectedTagIds,
        tour_leader_id: tourLeaderId ? parseInt(tourLeaderId, 10) : null,
        featured: false,
        hidden: false,
        sales_closed: false,
        status: statusVal,
        internal_notes: null,
        notes: null,
        is_active: true,
      };

      try {
        await createAdminDeparture(payload);
        createdCount += 1;
      } catch (err) {
        failures.push({
          label: `${row.cityObj.name} (${formatShortIso(row.startDate)})`,
          reason: errorMessage(err),
        });
      }
      setProgress({ done: i + 1, total: selectedRows.length });
    }

    setCreating(false);
    setResultSummary({ createdCount, failures });
    if (createdCount > 0) {
      onCreated?.();
      if (failures.length === 0) {
        showToast?.(`${createdCount} departure${createdCount === 1 ? "" : "s"} created`);
        onClose?.();
      }
    }
  };

  return (
    <div className={styles.overlay} onClick={() => !creating && onClose?.()} role="presentation">
      <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="bulk-wizard-title" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div>
            <h2 id="bulk-wizard-title" className={styles.title}>Bulk Create Departures</h2>
            <p className={styles.subtitle}>
              Create multiple scheduled departures across cities and dates in 3 steps.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            disabled={creating}
            onClick={() => onClose?.()}
            aria-label="Close bulk create wizard"
          >
            &times;
          </button>
        </div>

        {/* 3-Step Indicator */}
        <div className={styles.stepperBar} aria-label="Wizard steps">
          {[
            { num: 1, label: "1. Trip Defaults" },
            { num: 2, label: "2. Dates" },
            { num: 3, label: "3. Preview & Create" },
          ].map((s) => (
            <div
              key={s.num}
              className={`${styles.stepItem} ${step === s.num ? styles.stepItemActive : ""} ${
                step > s.num ? styles.stepItemDone : ""
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        {/* Body */}
        <div className={styles.body}>
          {stepError && (
            <div className={styles.errorBanner} role="alert">
              {stepError}
            </div>
          )}

          {/* STEP 1: TRIP DEFAULTS */}
          {step === 1 && (
            <>
              <div className={styles.grid2}>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="bulk-pkg-select">
                    Package <span className={styles.required}>*</span>
                  </label>
                  <select
                    id="bulk-pkg-select"
                    className={styles.select}
                    value={packageId}
                    onChange={(e) => handlePackageChange(e.target.value)}
                  >
                    <option value="">Select package...</option>
                    {packagesList.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.title} ({p.duration_days || 1}D / {p.duration_nights || 0}N)
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="bulk-status-select">
                    Initial Status
                  </label>
                  <select
                    id="bulk-status-select"
                    className={styles.select}
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value)}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="GUARANTEED">GUARANTEED</option>
                  </select>
                </div>
              </div>

              <div className={styles.grid3}>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="bulk-price-input">
                    Price per Person (INR) <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="bulk-price-input"
                    type="number"
                    min="1"
                    className={styles.input}
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    placeholder="e.g. 24999"
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="bulk-cap-input">
                    Seat Capacity <span className={styles.required}>*</span>
                  </label>
                  <input
                    id="bulk-cap-input"
                    type="number"
                    min="1"
                    className={styles.input}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="bulk-leader-select">
                    Tour Leader (Optional)
                  </label>
                  <select
                    id="bulk-leader-select"
                    className={styles.select}
                    value={tourLeaderId}
                    onChange={(e) => setTourLeaderId(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {leadersList.map((l) => (
                      <option key={l.id} value={String(l.id)}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formGroup}>
                <span className={styles.label}>
                  Departure Cities <span className={styles.required}>*</span>
                </span>
                <div className={styles.tagChipsWrap}>
                  {citiesList.map((c) => {
                    const active = selectedCityIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className={`${styles.weekdayBtn} ${active ? styles.weekdayBtnActive : ""}`}
                        onClick={() => toggleCity(c.id)}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {tagsList.length > 0 && (
                <div className={styles.formGroup}>
                  <span className={styles.label}>Tags (Optional)</span>
                  <div className={styles.tagChipsWrap}>
                    {tagsList.map((tag) => {
                      const active = selectedTagIds.includes(tag.id);
                      const label = tag.labels?.en || tag.name || tag.slug;
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          className={`${styles.tagChip} ${active ? styles.tagChipSelected : ""}`}
                          style={active ? { background: "#0d9488", color: "#fff", borderColor: "#0d9488" } : undefined}
                          onClick={() => toggleTag(tag.id)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* STEP 2: DATES */}
          {step === 2 && (
            <>
              <div className={styles.modeTabs} role="tablist" aria-label="Date selection mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={dateMode === "weekly"}
                  className={`${styles.modeTab} ${dateMode === "weekly" ? styles.modeTabActive : ""}`}
                  onClick={() => setDateMode("weekly")}
                >
                  Weekly Pattern
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={dateMode === "custom"}
                  className={`${styles.modeTab} ${dateMode === "custom" ? styles.modeTabActive : ""}`}
                  onClick={() => setDateMode("custom")}
                >
                  Custom Dates
                </button>
              </div>

              {dateMode === "weekly" ? (
                <>
                  <div className={styles.grid2}>
                    <div className={styles.formGroup}>
                      <label className={styles.label} htmlFor="bulk-from-date">From Date</label>
                      <input
                        id="bulk-from-date"
                        type="date"
                        className={styles.input}
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label className={styles.label} htmlFor="bulk-to-date">To Date</label>
                      <input
                        id="bulk-to-date"
                        type="date"
                        className={styles.input}
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className={styles.formGroup}>
                    <span className={styles.label}>Repeat on Weekdays</span>
                    <div className={styles.weekdayWrap}>
                      {WEEKDAYS.map((wd) => {
                        const active = weekdays.includes(wd.day);
                        return (
                          <button
                            key={wd.day}
                            type="button"
                            className={`${styles.weekdayBtn} ${active ? styles.weekdayBtnActive : ""}`}
                            onClick={() => toggleWeekday(wd.day)}
                          >
                            {wd.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="bulk-custom-date">Add Start Dates</label>
                  <div className={styles.customDateRow}>
                    <input
                      id="bulk-custom-date"
                      type="date"
                      className={styles.input}
                      value={customDateInput}
                      onChange={(e) => setCustomDateInput(e.target.value)}
                    />
                    <button type="button" className={styles.btnSecondary} onClick={handleAddCustomDate}>
                      + Add Date
                    </button>
                  </div>
                  {customDates.length > 0 && (
                    <div className={styles.tagChipsWrap} style={{ marginTop: 10 }}>
                      {customDates.map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={styles.dateChip}
                          onClick={() => setCustomDates((prev) => prev.filter((x) => x !== d))}
                          title="Remove date"
                        >
                          <span>{formatShortIso(d)}</span>
                          <span>&times;</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className={styles.durationInfoBox}>
                <span>
                  Package duration: <strong>{selectedPkg?.duration_days || 1}D / {selectedPkg?.duration_nights || 0}N</strong>{" "}
                  (end date auto-computed as <code>start_date + {offsetDays} days</code>).
                </span>
                <span>
                  Generated start dates: <strong>{generatedStartDates.length}</strong> &times;{" "}
                  <strong>{selectedCityIds.length}</strong> cit{selectedCityIds.length === 1 ? "y" : "ies"} ={" "}
                  <strong>{previewRows.length}</strong> departure{previewRows.length === 1 ? "" : "s"}
                </span>
              </div>
            </>
          )}

          {/* STEP 3: PREVIEW & CREATE */}
          {step === 3 && (
            <>
              {creating && (
                <div className={styles.progressBox} role="status" aria-live="polite">
                  Creating {progress.done} of {progress.total}...
                </div>
              )}

              {resultSummary && (
                <div
                  className={resultSummary.failures.length > 0 ? styles.errorBanner : styles.successBanner}
                  role="status"
                >
                  <div>
                    <strong>{resultSummary.createdCount}</strong> departure{resultSummary.createdCount === 1 ? "" : "s"} created.
                    {resultSummary.failures.length > 0 && (
                      <span> {resultSummary.failures.length} failed:</span>
                    )}
                  </div>
                  {resultSummary.failures.length > 0 && (
                    <ul className={styles.failureList}>
                      {resultSummary.failures.map((f, idx) => (
                        <li key={idx}>
                          {f.label}: {f.reason}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {visiblePreviewRows.length === 0 ? (
                <div className={styles.emptyPreviewBox} role="status">
                  No departures selected. Go back to Step 2 to pick dates.
                </div>
              ) : (
                <div className={styles.tableContainer}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th style={{ width: 38 }}>
                          <input
                            type="checkbox"
                            checked={selectedRows.length === visiblePreviewRows.length && visiblePreviewRows.length > 0}
                            onChange={(e) => {
                              if (e.target.checked) setUncheckedKeys(new Set());
                              else setUncheckedKeys(new Set(visiblePreviewRows.map((r) => r.key)));
                            }}
                            aria-label="Select all preview departures"
                          />
                        </th>
                        <th>Start &rarr; End Date</th>
                        <th>City</th>
                        <th>Price</th>
                        <th>Capacity</th>
                        <th>Status</th>
                        <th style={{ width: 40 }} aria-label="Remove" />
                      </tr>
                    </thead>
                    <tbody>
                      {visiblePreviewRows.map((row) => {
                        const checked = !uncheckedKeys.has(row.key);
                        return (
                          <tr key={row.key} className={row.isDuplicate ? styles.rowConflict : undefined}>
                            <td>
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={creating}
                                onChange={() => {
                                  setUncheckedKeys((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(row.key)) next.delete(row.key);
                                    else next.add(row.key);
                                    return next;
                                  });
                                }}
                                aria-label={`Include ${row.cityObj.name} on ${row.startDate}`}
                              />
                            </td>
                            <td>
                              <strong>{formatShortIso(row.startDate)}</strong> &rarr; {formatShortIso(row.endDate)}
                              {row.isDuplicate && (
                                <span className={styles.badgeConflict} style={{ marginLeft: 8 }}>
                                  Existing
                                </span>
                              )}
                            </td>
                            <td>{row.cityObj.name}</td>
                            <td>{formatINR(Math.round(parseFloat(priceInr || 0) * 100))}</td>
                            <td>{capacity}</td>
                            <td>
                              <span className={styles.badgeAvailable}>{statusVal}</span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              <button
                                type="button"
                                className={styles.removeRowBtn}
                                disabled={creating}
                                onClick={() => {
                                  setRemovedKeys((prev) => {
                                    const next = new Set(prev);
                                    next.add(row.key);
                                    return next;
                                  });
                                }}
                                aria-label="Remove departure"
                                title="Remove this date"
                              >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M18 6 6 18" />
                                  <path d="m6 6 12 12" />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <div>
            {step > 1 && (
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={creating}
                onClick={() => {
                  setStepError("");
                  setStep((s) => s - 1);
                }}
              >
                &larr; Back
              </button>
            )}
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className={styles.btnSecondary}
              disabled={creating}
              onClick={() => onClose?.()}
            >
              Cancel
            </button>
            {step < 3 ? (
              <button type="button" className={styles.btnPrimary} onClick={handleNext}>
                Next &rarr;
              </button>
            ) : (
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={creating || selectedRows.length === 0}
                onClick={handleExecuteBulkCreate}
              >
                {creating
                  ? `Creating ${progress.done} of ${progress.total}...`
                  : `Create ${selectedRows.length} Departure${selectedRows.length === 1 ? "" : "s"}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
