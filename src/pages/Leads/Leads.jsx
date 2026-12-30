import { useState, useEffect, useMemo, useCallback } from "react";
import useApi from "../../hooks/useApi";
import { createLead, listLeads, updateLead } from "../../services/lead.service";
import api, { errorMessage } from "../../services/api";
import { LEAD_STATUSES, VACATION_TYPES } from "../../utils/constants";
import { formatDate } from "../../utils/formatter";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import styles from "./Leads.module.css";

const LEAD_SOURCES = ["WEBSITE", "CALLBACK", "WHATSAPP", "VOICE", "AI_CHAT", "MANUAL"];

const EMPTY_CREATE_FORM = {
  name: "",
  mobile: "",
  email: "",
  city: "",
  destination: "",
  travel_date: "",
  people_count: "",
  vacation_type: "",
  budget: "",
  source: "MANUAL",
  message: "",
};

function ScoreBadge({ score }) {
  const norm = (score || "COLD").toUpperCase();
  const icon = norm === "HOT" ? "🔥" : norm === "WARM" ? "☀" : "❄";
  const cls = norm === "HOT" ? styles.scoreHOT : norm === "WARM" ? styles.scoreWARM : styles.scoreCOLD;
  return (
    <span className={`${styles.scoreBadge} ${cls}`}>
      <span aria-hidden="true">{icon}</span>
      <span>{norm}</span>
    </span>
  );
}

export default function Leads() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");

  // Unfiltered pipeline snapshot for accurate summary cards & filter dropdown options
  const [allLeads, setAllLeads] = useState([]);
  const [updatingId, setUpdatingId] = useState(null);
  const [toast, setToast] = useState(null);

  // Create Lead modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [creating, setCreating] = useState(false);

  // Lead Details & Activity drawer (GET /leads/{id}, GET /leads/{id}/activities, POST /leads/{id}/notes)
  const [detailLead, setDetailLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [addingNote, setAddingNote] = useState(false);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Debounce search query smoothly while keeping empty-reset instant
  useEffect(() => {
    if (!q.trim()) {
      setDebouncedQ("");
      return;
    }
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 200);
    return () => clearTimeout(timer);
  }, [q]);

  const { data, loading, error, run } = useApi(
    () => listLeads({ status: status || undefined, q: debouncedQ || undefined }),
    [status, debouncedQ]
  );

  const refreshAllSnapshot = useCallback(async () => {
    try {
      const full = await listLeads({});
      if (Array.isArray(full)) setAllLeads(full);
    } catch {
      // ignore; main error state is surfaced by useApi
    }
  }, []);

  useEffect(() => {
    if (!status && !debouncedQ && Array.isArray(data)) {
      setAllLeads(data);
    } else if (allLeads.length === 0) {
      refreshAllSnapshot();
    }
  }, [data, status, debouncedQ, allLeads.length, refreshAllSnapshot]);

  // Escape key closes modal/drawer
  useEffect(() => {
    if (!createOpen && !detailLead) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (createOpen && !creating) setCreateOpen(false);
        else if (detailLead) setDetailLead(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [createOpen, creating, detailLead]);

  const summarySource = !status && !debouncedQ && Array.isArray(data) ? data : allLeads;

  const summaryCounts = useMemo(() => {
    const list = Array.isArray(summarySource) ? summarySource : [];
    return {
      total: list.length,
      newLeads: list.filter((l) => l.status === "NEW").length,
      warmLeads: list.filter((l) => (l.score || "").toUpperCase() === "WARM").length,
      convertedLeads: list.filter((l) => l.status === "BOOKED").length,
    };
  }, [summarySource]);

  const destinationOptions = useMemo(() => {
    const set = new Set();
    (Array.isArray(summarySource) ? summarySource : []).forEach((l) => {
      if (l.destination && l.destination.trim()) set.add(l.destination.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [summarySource]);

  const sourceOptions = useMemo(() => {
    const set = new Set();
    (Array.isArray(summarySource) ? summarySource : []).forEach((l) => {
      if (l.source && l.source.trim()) set.add(l.source.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [summarySource]);

  const filteredLeads = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return data.filter((l) => {
      if (destinationFilter && (l.destination || "").trim() !== destinationFilter) return false;
      if (sourceFilter && (l.source || "").trim() !== sourceFilter) return false;
      return true;
    });
  }, [data, destinationFilter, sourceFilter]);

  const hasActiveFilters = Boolean(q.trim() || status || destinationFilter || sourceFilter);

  const clearFilters = () => {
    setQ("");
    setDebouncedQ("");
    setStatus("");
    setDestinationFilter("");
    setSourceFilter("");
  };

  const handleStatusChange = async (id, nextStatus) => {
    if (updatingId === id) return;
    setUpdatingId(id);
    try {
      const updated = await updateLead(id, { status: nextStatus });
      showToast(`Status updated to ${nextStatus}`);
      if (detailLead && detailLead.id === id) {
        setDetailLead(updated);
        const acts = await api.get(`/leads/${id}/activities`).then((r) => r.data).catch(() => null);
        if (acts) setActivities(acts);
      }
      await Promise.all([run(), refreshAllSnapshot()]);
    } catch (err) {
      showToast(errorMessage(err), "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    if (creating) return;
    const cleanName = createForm.name.trim();
    const cleanMobile = createForm.mobile.trim();
    if (cleanName.length < 2) {
      showToast("Name must be at least 2 characters", "error");
      return;
    }
    if (cleanMobile.length < 8) {
      showToast("Mobile number must be at least 8 digits", "error");
      return;
    }

    const payload = {
      name: cleanName,
      mobile: cleanMobile,
      email: createForm.email.trim() || null,
      city: createForm.city.trim() || null,
      destination: createForm.destination.trim() || null,
      travel_date: createForm.travel_date.trim() || null,
      people_count: createForm.people_count ? parseInt(createForm.people_count, 10) : null,
      vacation_type: createForm.vacation_type || null,
      budget: createForm.budget.trim() || null,
      source: createForm.source || "MANUAL",
      message: createForm.message.trim() || null,
      consent: true,
    };

    const existingOpen = allLeads.some((l) => l.mobile === cleanMobile && !["BOOKED", "LOST"].includes(l.status));

    setCreating(true);
    try {
      const res = await createLead(payload);
      showToast(
        existingOpen
          ? `Logged repeat enquiry on open lead #${res.id} (${res.name})`
          : `Lead #${res.id} created (${res.score})`
      );
      setCreateOpen(false);
      setCreateForm(EMPTY_CREATE_FORM);
      await Promise.all([run(), refreshAllSnapshot()]);
    } catch (err) {
      showToast(errorMessage(err), "error");
    } finally {
      setCreating(false);
    }
  };

  const openDetail = async (lead) => {
    setDetailLead(lead);
    setDetailLoading(true);
    setActivities([]);
    try {
      const [fresh, acts] = await Promise.all([
        api.get(`/leads/${lead.id}`).then((r) => r.data),
        api.get(`/leads/${lead.id}/activities`).then((r) => r.data),
      ]);
      setDetailLead(fresh);
      setActivities(Array.isArray(acts) ? acts : []);
    } catch (err) {
      showToast(errorMessage(err), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!detailLead || !noteText.trim() || addingNote) return;
    setAddingNote(true);
    try {
      await api.post(`/leads/${detailLead.id}/notes`, { text: noteText.trim() });
      setNoteText("");
      showToast("Note added to lead activity");
      const acts = await api.get(`/leads/${detailLead.id}/activities`).then((r) => r.data);
      setActivities(Array.isArray(acts) ? acts : []);
    } catch (err) {
      showToast(errorMessage(err), "error");
    } finally {
      setAddingNote(false);
    }
  };

  return (
    <div className={styles.wrap}>
      {toast && (
        <div
          role="status"
          className={`${styles.toast} ${toast.type === "error" ? styles.toastError : styles.toastSuccess}`}
        >
          {toast.msg}
        </div>
      )}

      {/* HEADER */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>Leads Management</h1>
          <p className={styles.subtitle}>Track enquiries, qualify travelers, and manage your sales pipeline.</p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.btnPrimary} onClick={() => setCreateOpen(true)}>
            + New Lead
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <div>
            <div className={styles.summaryLabel}>Total Leads</div>
            <div className={styles.summaryValue}>{summaryCounts.total}</div>
          </div>
          <div className={`${styles.summaryIcon} ${styles.iconTeal}`} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div>
            <div className={styles.summaryLabel}>New Leads</div>
            <div className={styles.summaryValue}>{summaryCounts.newLeads}</div>
          </div>
          <div className={`${styles.summaryIcon} ${styles.iconNavy}`} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div>
            <div className={styles.summaryLabel}>Warm Leads</div>
            <div className={styles.summaryValue}>{summaryCounts.warmLeads}</div>
          </div>
          <div className={`${styles.summaryIcon} ${styles.iconAmber}`} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
            </svg>
          </div>
        </div>

        <div className={styles.summaryCard}>
          <div>
            <div className={styles.summaryLabel}>Converted Leads</div>
            <div className={styles.summaryValue}>{summaryCounts.convertedLeads}</div>
          </div>
          <div className={`${styles.summaryIcon} ${styles.iconSuccess}`} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
        </div>
      </div>

      {/* SEARCH & FILTER TOOLBAR */}
      <div className={styles.toolbarCard}>
        <div className={styles.toolbarGrid}>
          <div className={styles.searchWrap}>
            <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search name or mobile..."
              aria-label="Search leads by name or mobile number"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            {q && (
              <button
                type="button"
                className={styles.clearSearchBtn}
                onClick={() => {
                  setQ("");
                  setDebouncedQ("");
                }}
                aria-label="Clear search"
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <select
            className={styles.filterSelect}
            aria-label="Filter leads by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            aria-label="Filter leads by destination"
            value={destinationFilter}
            onChange={(e) => setDestinationFilter(e.target.value)}
          >
            <option value="">All Destinations</option>
            {destinationOptions.map((dest) => (
              <option key={dest} value={dest}>
                {dest}
              </option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            aria-label="Filter leads by source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
          >
            <option value="">All Sources</option>
            {sourceOptions.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button type="button" className={styles.btnSecondary} onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        <div className={styles.toolbarMeta}>
          <span>
            Showing <strong>{filteredLeads.length}</strong> of <strong>{summaryCounts.total}</strong> leads
          </span>
        </div>
      </div>

      {/* LEADS TABLE / STATES */}
      {loading ? (
        <Loader />
      ) : error ? (
        <ErrorState message={error} onRetry={run} />
      ) : filteredLeads.length > 0 ? (
        <div className={styles.tableCard}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Mobile</th>
                <th>Destination</th>
                <th>Source</th>
                <th>Score</th>
                <th>Status</th>
                <th>Created</th>
                <th style={{ textAlign: "right" }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map((l) => (
                <tr key={l.id}>
                  <td>
                    <div className={styles.leadName}>{l.name}</div>
                    {(l.email || l.city) && (
                      <div className={styles.leadSub}>
                        {[l.city, l.email].filter(Boolean).join(" • ")}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={styles.mobileText}>{l.mobile}</span>
                  </td>
                  <td>
                    <span className={styles.destText}>{l.destination || "-"}</span>
                  </td>
                  <td>
                    <span className={styles.sourceChip}>{l.source}</span>
                  </td>
                  <td>
                    <ScoreBadge score={l.score} />
                  </td>
                  <td>
                    <div className={styles.statusCellWrap}>
                      <span className={`${styles.statusDot} ${styles[`dot${l.status}`] || ""}`} aria-hidden="true" />
                      <select
                        className={styles.statusSelect}
                        aria-label={`Change status for ${l.name}`}
                        value={l.status}
                        disabled={updatingId === l.id}
                        onChange={(e) => handleStatusChange(l.id, e.target.value)}
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td>
                    <span className={styles.dateText}>{formatDate(l.created_at)}</span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      className={styles.viewBtn}
                      onClick={() => openDetail(l)}
                      aria-label={`View details and notes for ${l.name}`}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title={hasActiveFilters ? "No matching leads found" : "No leads yet"}
          message={
            hasActiveFilters
              ? "No leads match the selected search or filter criteria."
              : "Customer enquiries captured from the website or added manually will appear here."
          }
          action={
            hasActiveFilters ? (
              <button type="button" className={styles.btnSecondary} onClick={clearFilters}>
                Clear filters
              </button>
            ) : null
          }
        />
      )}

      {/* CREATE LEAD MODAL (POST /api/v1/leads) */}
      {createOpen && (
        <div className={styles.overlay} onClick={() => !creating && setCreateOpen(false)}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-lead-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2 id="create-lead-title">+ New Lead</h2>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => !creating && setCreateOpen(false)}
                aria-label="Close new lead modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateLead} className={styles.formBody}>
              <div className={styles.formGrid2}>
                <div className={styles.field}>
                  <label htmlFor="lead-name">Full Name *</label>
                  <input
                    id="lead-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    placeholder="e.g. Aarav Nair"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="lead-mobile">Mobile Number *</label>
                  <input
                    id="lead-mobile"
                    type="text"
                    required
                    minLength={8}
                    maxLength={20}
                    placeholder="e.g. +919876543210"
                    value={createForm.mobile}
                    onChange={(e) => setCreateForm({ ...createForm, mobile: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className={styles.field}>
                  <label htmlFor="lead-email">Email</label>
                  <input
                    id="lead-email"
                    type="email"
                    placeholder="traveler@example.com"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="lead-city">Origin City</label>
                  <input
                    id="lead-city"
                    type="text"
                    placeholder="e.g. Bengaluru"
                    value={createForm.city}
                    onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className={styles.field}>
                  <label htmlFor="lead-dest">Destination</label>
                  <input
                    id="lead-dest"
                    type="text"
                    placeholder="e.g. Kashmir"
                    value={createForm.destination}
                    onChange={(e) => setCreateForm({ ...createForm, destination: e.target.value })}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="lead-source">Lead Source</label>
                  <select
                    id="lead-source"
                    value={createForm.source}
                    onChange={(e) => setCreateForm({ ...createForm, source: e.target.value })}
                  >
                    {LEAD_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className={styles.field}>
                  <label htmlFor="lead-date">Preferred Travel Date</label>
                  <input
                    id="lead-date"
                    type="text"
                    placeholder="e.g. 2026-12-20 or Next Month"
                    value={createForm.travel_date}
                    onChange={(e) => setCreateForm({ ...createForm, travel_date: e.target.value })}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="lead-people">Travellers Count</label>
                  <input
                    id="lead-people"
                    type="number"
                    min={1}
                    max={200}
                    placeholder="e.g. 4"
                    value={createForm.people_count}
                    onChange={(e) => setCreateForm({ ...createForm, people_count: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className={styles.field}>
                  <label htmlFor="lead-type">Vacation Type</label>
                  <select
                    id="lead-type"
                    value={createForm.vacation_type}
                    onChange={(e) => setCreateForm({ ...createForm, vacation_type: e.target.value })}
                  >
                    <option value="">Select type</option>
                    {VACATION_TYPES.map((vt) => (
                      <option key={vt} value={vt}>
                        {vt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.field}>
                  <label htmlFor="lead-budget">Estimated Budget</label>
                  <input
                    id="lead-budget"
                    type="text"
                    placeholder="e.g. ₹40,000 per person"
                    value={createForm.budget}
                    onChange={(e) => setCreateForm({ ...createForm, budget: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="lead-msg">Enquiry Notes</label>
                <textarea
                  id="lead-msg"
                  rows={2}
                  placeholder="Trip preferences, itinerary questions..."
                  value={createForm.message}
                  onChange={(e) => setCreateForm({ ...createForm, message: e.target.value })}
                />
              </div>

              <div className={styles.formFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setCreateOpen(false)}
                  disabled={creating}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.btnPrimary} disabled={creating}>
                  {creating ? "Saving..." : "Create Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LEAD DETAILS & ACTIVITY DRAWER */}
      {detailLead && (
        <div className={styles.drawerOverlay} onClick={() => setDetailLead(null)}>
          <div
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="lead-detail-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="lead-detail-title">{detailLead.name}</h2>
                <div style={{ marginTop: 6 }}>
                  <ScoreBadge score={detailLead.score} />
                </div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setDetailLead(null)}
                aria-label="Close lead details drawer"
              >
                ×
              </button>
            </div>

            <div className={styles.drawerBody}>
              {detailLoading ? (
                <Loader />
              ) : (
                <>
                  <div>
                    <div className={styles.sectionHeading}>Lead Profile</div>
                    <div className={styles.infoGrid}>
                      <div>
                        <div className={styles.infoLabel}>Mobile</div>
                        <div className={styles.infoVal}>{detailLead.mobile}</div>
                      </div>
                      <div>
                        <div className={styles.infoLabel}>Email</div>
                        <div className={styles.infoVal}>{detailLead.email || "N/A"}</div>
                      </div>
                      <div>
                        <div className={styles.infoLabel}>Destination</div>
                        <div className={styles.infoVal}>{detailLead.destination || "Not specified"}</div>
                      </div>
                      <div>
                        <div className={styles.infoLabel}>Source</div>
                        <div className={styles.infoVal}>{detailLead.source}</div>
                      </div>
                      <div>
                        <div className={styles.infoLabel}>Travel Date</div>
                        <div className={styles.infoVal}>{detailLead.travel_date || "Flexible"}</div>
                      </div>
                      <div>
                        <div className={styles.infoLabel}>Travellers / Budget</div>
                        <div className={styles.infoVal}>
                          {detailLead.people_count || 1} guest(s){detailLead.budget ? ` • ${detailLead.budget}` : ""}
                        </div>
                      </div>
                      {detailLead.message && (
                        <div style={{ gridColumn: "1 / -1" }}>
                          <div className={styles.infoLabel}>Enquiry Message</div>
                          <div className={styles.infoVal}>{detailLead.message}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className={styles.sectionHeading}>Pipeline Status</div>
                    <div className={styles.statusCellWrap}>
                      <span className={`${styles.statusDot} ${styles[`dot${detailLead.status}`] || ""}`} aria-hidden="true" />
                      <select
                        className={styles.statusSelect}
                        aria-label={`Drawer status for ${detailLead.name}`}
                        value={detailLead.status}
                        disabled={updatingId === detailLead.id}
                        onChange={(e) => handleStatusChange(detailLead.id, e.target.value)}
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className={styles.sectionHeading}>Add Follow-up Note</div>
                    <form onSubmit={handleAddNote} className={styles.noteFormRow}>
                      <textarea
                        className={styles.noteInput}
                        placeholder="Add call outcome or follow-up note..."
                        aria-label="Follow-up note"
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                      />
                      <button
                        type="submit"
                        className={styles.btnPrimary}
                        disabled={!noteText.trim() || addingNote}
                      >
                        {addingNote ? "Adding..." : "Add Note"}
                      </button>
                    </form>
                  </div>

                  <div>
                    <div className={styles.sectionHeading}>Activity Timeline</div>
                    {activities.length === 0 ? (
                      <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>No activity recorded yet.</div>
                    ) : (
                      <div className={styles.timeline}>
                        {activities.map((a) => (
                          <div key={a.id} className={styles.timelineItem}>
                            <div className={styles.timelineMeta}>
                              <span><strong>{a.kind}</strong></span>
                              <span>{a.created_at ? formatDate(a.created_at) : ""}</span>
                            </div>
                            <div className={styles.timelineText}>{a.text}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
