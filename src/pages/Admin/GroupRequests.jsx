import React, { useState, useEffect, useCallback, useRef } from "react";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import api, { errorMessage } from "../../services/api";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import styles from "./GroupRequests.module.css";

const STATUSES = ["NEW", "CONTACTED", "QUOTED", "CONVERTED", "CLOSED"];

const TABS = [
  { id: "private", label: "Private group requests" },
  { id: "notify", label: "Notify me" },
  { id: "waitlist", label: "Waitlist" },
  { id: "enquiries", label: "Enquiries" },
];

function TabIcon({ id }) {
  if (id === "private") {
    return (
      <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  if (id === "notify") {
    return (
      <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    );
  }
  if (id === "waitlist") {
    return (
      <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    );
  }
  return (
    <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}

export default function GroupRequests() {
  const [activeTab, setActiveTab] = useState("private"); // private | notify | waitlist | enquiries
  const [requests, setRequests] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAssignee, setBulkAssignee] = useState("");
  const [bulkAssigning, setBulkAssigning] = useState(false);

  // Drawer / Detail modal
  const [detailItem, setDetailItem] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [newNoteText, setNewNoteText] = useState("");
  const [addingNote, setAddingNote] = useState(false);

  // Notify now modal & export state
  const [notifyTarget, setNotifyTarget] = useState(null);
  const [sendingNotifyId, setSendingNotifyId] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Action status message
  const [message, setMessage] = useState({ text: "", type: "" });
  const tabRefs = useRef([]);

  const flashMessage = useCallback((text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 4000);
  }, []);

  const hasActiveFilters = Boolean(searchQuery.trim() || statusFilter || assigneeFilter || destinationFilter.trim());

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("");
    setAssigneeFilter("");
    setDestinationFilter("");
    setPage(1);
  };

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        tab: activeTab,
        page,
        page_size: pageSize,
      };
      if (searchQuery.trim()) params.q = searchQuery.trim();
      if (statusFilter) params.status = statusFilter;
      if (assigneeFilter) params.assigned_to = assigneeFilter;
      if (destinationFilter.trim()) params.destination = destinationFilter.trim();

      const res = await groupToursAdminService.listGroupRequests(params);
      setRequests(res.items || []);
      setTotal(res.total || 0);
      setStaffUsers(res.staff_users || []);
      setSelectedIds([]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, pageSize, searchQuery, statusFilter, assigneeFilter, destinationFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  // Escape dismissal for Detail Drawer & Notify Modal
  useEffect(() => {
    if (!detailItem && !notifyTarget) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (notifyTarget && !sendingNotifyId) setNotifyTarget(null);
        else if (detailItem) setDetailItem(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detailItem, notifyTarget, sendingNotifyId]);

  // Handle Tab Switch
  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    setPage(1);
    setSelectedIds([]);
    setDetailItem(null);
  };

  // Keyboard navigation across tabs
  const handleTabKeyDown = (e, idx) => {
    let nextIdx = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TABS.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      handleTabChange(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  // Open Drawer Detail
  const handleOpenDetail = async (item) => {
    setDetailItem(item);
    setDrawerLoading(true);
    try {
      const res = await groupToursAdminService.getGroupRequestDetail(item.id, activeTab);
      setDetailItem(res);
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    } finally {
      setDrawerLoading(false);
    }
  };

  // Assign request
  const handleAssign = async (requestId, userId) => {
    try {
      await groupToursAdminService.updateGroupRequest(requestId, {
        tab: activeTab,
        assigned_to: userId ? Number(userId) : null,
      });
      flashMessage("Assignee updated successfully");
      loadRequests();
      if (detailItem && detailItem.id === requestId) {
        handleOpenDetail({ id: requestId, ...detailItem });
      }
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    }
  };

  // Change Status
  const handleStatusChange = async (requestId, newStatus) => {
    try {
      await groupToursAdminService.updateGroupRequest(requestId, {
        tab: activeTab,
        status: newStatus,
      });
      flashMessage(`Status changed to ${newStatus}`);
      loadRequests();
      if (detailItem && detailItem.id === requestId) {
        handleOpenDetail({ id: requestId, ...detailItem });
      }
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    }
  };

  // Convert to Quote
  const handleConvertToQuote = async (requestId) => {
    try {
      await groupToursAdminService.convertToQuote(requestId, activeTab);
      flashMessage("Converted to Quote status");
      loadRequests();
      if (detailItem && detailItem.id === requestId) {
        handleOpenDetail({ id: requestId, ...detailItem });
      }
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    }
  };

  // Log Call Activity
  const handleCall = async (item) => {
    try {
      await groupToursAdminService.addGroupRequestActivity(item.id, {
        tab: activeTab,
        kind: "CALL",
        text: `Phone call initiated to ${item.mobile}`,
      });
      window.location.href = `tel:${item.mobile}`;
      flashMessage(`Logged call activity for ${item.name}`);
      loadRequests();
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    }
  };

  // Log WhatsApp Activity and Open
  const handleWhatsApp = async (item) => {
    try {
      const cleanPhone = (item.mobile || "").replace(/[^0-9]/g, "");
      const msg = encodeURIComponent(
        `Hi ${item.name}, thank you for contacting Roamy Vibes regarding your trip to ${item.destination}. How can we assist you today?`
      );
      await groupToursAdminService.addGroupRequestActivity(item.id, {
        tab: activeTab,
        kind: "WHATSAPP",
        text: `Sent WhatsApp message to ${item.mobile}`,
      });
      window.open(`https://wa.me/${cleanPhone}?text=${msg}`, "_blank");
      flashMessage(`Logged WhatsApp activity for ${item.name}`);
      loadRequests();
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    }
  };

  // Add Note
  const handleAddNote = async () => {
    if (!newNoteText.trim() || !detailItem || addingNote) return;
    setAddingNote(true);
    try {
      await groupToursAdminService.addGroupRequestActivity(detailItem.id, {
        tab: activeTab,
        kind: "NOTE",
        text: newNoteText.trim(),
      });
      setNewNoteText("");
      flashMessage("Note added successfully");
      handleOpenDetail(detailItem);
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    } finally {
      setAddingNote(false);
    }
  };

  // Bulk Assign
  const handleBulkAssign = async () => {
    if (!bulkAssignee || selectedIds.length === 0 || bulkAssigning) return;
    setBulkAssigning(true);
    try {
      await groupToursAdminService.bulkAssignGroupRequests({
        tab: activeTab,
        request_ids: selectedIds,
        user_id: Number(bulkAssignee),
      });
      flashMessage(`Assigned ${selectedIds.length} request(s) successfully`);
      setSelectedIds([]);
      setBulkAssignee("");
      loadRequests();
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    } finally {
      setBulkAssigning(false);
    }
  };

  // Authenticated CSV Export respecting active filters & providing error feedback
  const handleExportCSV = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const params = { tab: activeTab };
      if (statusFilter) params.status = statusFilter;
      if (assigneeFilter) params.assigned_to = assigneeFilter;
      if (destinationFilter.trim()) params.destination = destinationFilter.trim();
      if (searchQuery.trim()) params.q = searchQuery.trim();

      const res = await api.get("/admin/group-requests/export", {
        params,
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `group_requests_${activeTab}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      flashMessage(`Exported ${activeTab} requests CSV`);
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    } finally {
      setExporting(false);
    }
  };

  // Notify Departure
  const handleSendNotification = async (requestId, departureId) => {
    if (sendingNotifyId) return;
    setSendingNotifyId(departureId);
    try {
      await groupToursAdminService.notifyDepartureRequest(requestId, departureId);
      flashMessage("Departure notification sent successfully!");
      setNotifyTarget(null);
      loadRequests();
    } catch (err) {
      flashMessage(errorMessage(err), "error");
    } finally {
      setSendingNotifyId(null);
    }
  };

  // Checkbox toggle
  const toggleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(requests.map((r) => r.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelectId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const activeTabLabel = TABS.find((t) => t.id === activeTab)?.label || "requests";

  return (
    <div className={styles.container}>
      {/* HEADER */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>Group Tours Requests & Enquiries</h1>
          <p className={styles.subtext}>
            Manage private group requests, notify registrations, waitlists, and customer enquiries.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={handleExportCSV}
            disabled={exporting}
          >
            <svg className={styles.btnIconSvg} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>{exporting ? "Exporting..." : "Export CSV"}</span>
          </button>
        </div>
      </div>

      {/* FLASH MESSAGE */}
      {message.text && (
        <div
          role="status"
          className={`${styles.flashBanner} ${message.type === "error" ? styles.flashError : styles.flashSuccess}`}
        >
          <span>{message.text}</span>
        </div>
      )}

      {/* TABS BAR */}
      <div className={styles.tabsBar} role="tablist" aria-label="Group request categories">
        {TABS.map((t, idx) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={isActive}
              aria-controls="requests-tabpanel"
              className={`${styles.tabBtn} ${isActive ? styles.activeTabBtn : ""}`}
              onClick={() => handleTabChange(t.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              <TabIcon id={t.id} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* SEARCH & FILTER TOOLBAR */}
      <div className={styles.filtersCard}>
        <div className={styles.filtersGrid}>
          <div className={styles.searchWrap}>
            <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search name, phone, email, notes..."
              aria-label="Search requests by name, phone, email, or notes"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
            />
            {searchQuery && (
              <button
                type="button"
                className={styles.clearSearchBtn}
                onClick={() => {
                  setSearchQuery("");
                  setPage(1);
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
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            aria-label="Filter by assignee"
            value={assigneeFilter}
            onChange={(e) => {
              setAssigneeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {staffUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>

          <input
            type="text"
            className={styles.destInput}
            placeholder="Filter Destination"
            aria-label="Filter by destination"
            value={destinationFilter}
            onChange={(e) => {
              setDestinationFilter(e.target.value);
              setPage(1);
            }}
          />

          {hasActiveFilters && (
            <button type="button" className={styles.btnSecondary} onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {hasActiveFilters && (
          <div className={styles.activeFilterBar}>
            <span>
              Active filters applied in <strong>{activeTabLabel}</strong> ({total} matching result{total === 1 ? "" : "s"})
            </span>
          </div>
        )}
      </div>

      {/* BULK SELECTION BAR */}
      {selectedIds.length > 0 && (
        <div className={styles.bulkBar}>
          <span className={styles.bulkInfo}>
            {selectedIds.length} request(s) selected
          </span>
          <div className={styles.bulkControls}>
            <select
              className={styles.filterSelect}
              aria-label="Select staff member for bulk assignment"
              value={bulkAssignee}
              onChange={(e) => setBulkAssignee(e.target.value)}
            >
              <option value="">Assign to staff...</option>
              {staffUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={handleBulkAssign}
              disabled={!bulkAssignee || bulkAssigning}
            >
              {bulkAssigning ? "Applying..." : "Apply"}
            </button>
          </div>
        </div>
      )}

      {/* RESULTS AREA */}
      <div id="requests-tabpanel" role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
        {loading && <Loader />}

        {!loading && error && <ErrorState message={error} onRetry={loadRequests} />}

        {!loading && !error && requests.length === 0 && (
          <div className={styles.emptyState}>
            <div className={styles.emptyIconWrap} aria-hidden="true">
              {hasActiveFilters ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 12h-6l-2 3h-4l-2-3H2" />
                  <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
                </svg>
              )}
            </div>
            <h2 className={styles.emptyTitle}>
              {hasActiveFilters ? "No matching requests found" : "No requests yet"}
            </h2>
            <p className={styles.emptySub}>
              {hasActiveFilters
                ? `No ${activeTabLabel.toLowerCase()} matched your search or filter criteria.`
                : `There are currently no entries recorded under ${activeTabLabel}.`}
            </p>
            {hasActiveFilters && (
              <button type="button" className={styles.btnSecondary} onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        )}

        {!loading && !error && requests.length > 0 && (
          <>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th style={{ width: "40px" }}>
                      <input
                        type="checkbox"
                        aria-label="Select all visible requests"
                        checked={selectedIds.length === requests.length && requests.length > 0}
                        onChange={toggleSelectAll}
                      />
                    </th>
                    <th>Status</th>
                    <th>Customer</th>
                    <th>Destination</th>
                    <th>People</th>
                    <th>Dates / Month</th>
                    <th>Assignee</th>
                    <th>Source</th>
                    <th>Date</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => {
                    const isSelected = selectedIds.includes(r.id);
                    return (
                      <tr key={r.id} className={isSelected ? styles.selectedRow : ""}>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`Select request from ${r.name}`}
                            checked={isSelected}
                            onChange={() => toggleSelectId(r.id)}
                          />
                        </td>
                        <td>
                          <span className={`${styles.badge} ${styles[`status${r.status}`] || ""}`}>
                            {r.status}
                          </span>
                        </td>
                        <td>
                          <div className={styles.customerName}>{r.name}</div>
                          <div className={styles.customerContact}>
                            {r.mobile} {r.email && `• ${r.email}`}
                          </div>
                        </td>
                        <td>
                          <div className={styles.destText}>{r.destination}</div>
                          {activeTab === "notify" && r.matching_departures?.length > 0 && (
                            <div>
                              <span className={styles.matchingBadge}>
                                ✨ {r.matching_departures.length} matching departure(s)
                              </span>
                            </div>
                          )}
                        </td>
                        <td>{r.people}</td>
                        <td>{r.preferred_dates || r.month || "Flexible"}</td>
                        <td>
                          <select
                            className={`${styles.filterSelect} ${styles.inlineAssignSelect}`}
                            aria-label={`Assign staff for ${r.name}`}
                            value={r.assigned_to || ""}
                            onChange={(e) => handleAssign(r.id, e.target.value)}
                          >
                            <option value="">Unassigned</option>
                            {staffUsers.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <span className={styles.sourceChip}>{r.source}</span>
                        </td>
                        <td className={styles.dateCell}>
                          {r.created_at ? new Date(r.created_at).toLocaleDateString() : ""}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <div className={styles.rowActions}>
                            <button
                              type="button"
                              className={`${styles.iconBtn} ${styles.iconBtnOpen}`}
                              onClick={() => handleOpenDetail(r)}
                              title="Open Detail & Notes"
                              aria-label={`Open details for ${r.name}`}
                            >
                              Open
                            </button>

                            <button
                              type="button"
                              className={styles.iconBtn}
                              onClick={() => handleCall(r)}
                              title="Call customer"
                              aria-label={`Call ${r.name}`}
                            >
                              📞 Call
                            </button>

                            <button
                              type="button"
                              className={`${styles.iconBtn} ${styles.iconBtnWhatsApp}`}
                              onClick={() => handleWhatsApp(r)}
                              title="Message via WhatsApp"
                              aria-label={`WhatsApp ${r.name}`}
                            >
                              💬 WhatsApp
                            </button>

                            <button
                              type="button"
                              className={styles.iconBtn}
                              onClick={() => handleConvertToQuote(r.id)}
                              title="Convert to Quote"
                              aria-label={`Convert ${r.name} to Quote`}
                            >
                              💼 Quote
                            </button>

                            {activeTab === "notify" && r.matching_departures?.length > 0 && (
                              <button
                                type="button"
                                className={`${styles.iconBtn} ${styles.iconBtnNotify}`}
                                onClick={() => setNotifyTarget(r)}
                                title="Send matching departures alert"
                                aria-label={`Notify ${r.name} of matching departures`}
                              >
                                🔔 Notify now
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

            {total > pageSize && (
              <div className={styles.pagination}>
                <span>
                  Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} records
                </span>
                <div className={styles.pageControls}>
                  <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ← Prev
                  </button>
                  <span>
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* DETAIL / ACTIVITY DRAWER */}
      {detailItem && (
        <div className={styles.drawerOverlay} onClick={() => setDetailItem(null)}>
          <div
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-drawer-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.drawerHeader}>
              <div>
                <h2 id="request-drawer-title" className={styles.drawerTitle}>
                  {detailItem.name}
                </h2>
                <span className={`${styles.badge} ${styles[`status${detailItem.lead?.status || detailItem.status}`] || ""}`}>
                  {detailItem.lead?.status || detailItem.status}
                </span>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setDetailItem(null)}
                aria-label="Close request details drawer"
              >
                ✕
              </button>
            </div>

            <div className={styles.drawerBody}>
              {drawerLoading ? (
                <Loader />
              ) : (
                <>
                  {/* Customer & Trip Overview */}
                  <div className={styles.drawerSection}>
                    <div className={styles.sectionHeading}>Trip Overview</div>
                    <div className={styles.infoGrid}>
                      <div>
                        <div className={styles.infoLabel}>Destination</div>
                        <div className={styles.infoValue}>{detailItem.destination}</div>
                      </div>
                      <div>
                        <div className={styles.infoLabel}>People / Seats</div>
                        <div className={styles.infoValue}>{detailItem.people || detailItem.seats || 1}</div>
                      </div>
                      <div>
                        <div className={styles.infoLabel}>Phone</div>
                        <div className={styles.infoValue}>{detailItem.mobile}</div>
                      </div>
                      <div>
                        <div className={styles.infoLabel}>Email</div>
                        <div className={styles.infoValue}>{detailItem.email || "N/A"}</div>
                      </div>
                      {detailItem.preferred_dates && (
                        <div>
                          <div className={styles.infoLabel}>Dates</div>
                          <div className={styles.infoValue}>{detailItem.preferred_dates}</div>
                        </div>
                      )}
                      {detailItem.notes && (
                        <div style={{ gridColumn: "1 / -1" }}>
                          <div className={styles.infoLabel}>Notes / Request Details</div>
                          <div className={styles.infoNotes}>{detailItem.notes}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Status and Assignment */}
                  <div className={styles.drawerSection}>
                    <div className={styles.sectionHeading}>CRM Assignment & Status</div>
                    <div className={styles.crmControlsGrid}>
                      <div>
                        <div className={styles.infoLabel}>Change Status</div>
                        <select
                          className={styles.filterSelect}
                          aria-label="Update request status"
                          value={detailItem.lead?.status || detailItem.status}
                          onChange={(e) => handleStatusChange(detailItem.id, e.target.value)}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className={styles.infoLabel}>Assign to Staff</div>
                        <select
                          className={styles.filterSelect}
                          aria-label="Assign staff member"
                          value={detailItem.lead?.assigned_to || ""}
                          onChange={(e) => handleAssign(detailItem.id, e.target.value)}
                        >
                          <option value="">Unassigned</option>
                          {staffUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Add Note / Activity */}
                  <div className={styles.drawerSection}>
                    <div className={styles.sectionHeading}>Add Note / Follow-up</div>
                    <div className={styles.noteInputBox}>
                      <textarea
                        className={styles.noteTextarea}
                        placeholder="Type internal note, discussion log, or next action..."
                        aria-label="Internal note"
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                      />
                      <button
                        type="button"
                        className={styles.btnPrimary}
                        onClick={handleAddNote}
                        disabled={!newNoteText.trim() || addingNote}
                      >
                        {addingNote ? "Adding..." : "Add Note"}
                      </button>
                    </div>
                  </div>

                  {/* Activity Timeline */}
                  <div className={styles.drawerSection}>
                    <div className={styles.sectionHeading}>Activity History</div>
                    {(detailItem.lead?.activities?.length || 0) === 0 ? (
                      <p style={{ fontSize: "0.85rem", color: "var(--muted)" }}>No activity logs yet.</p>
                    ) : (
                      <div className={styles.timeline}>
                        {detailItem.lead?.activities?.map((act) => (
                          <div key={act.id} className={styles.timelineItem}>
                            <div className={styles.timelineDot} />
                            <div className={styles.timelineContent}>
                              <div className={styles.timelineMeta}>
                                <span style={{ fontWeight: 600 }}>
                                  {act.kind} • {act.created_by}
                                </span>
                                <span>{new Date(act.created_at).toLocaleString()}</span>
                              </div>
                              <div className={styles.timelineText}>{act.text}</div>
                            </div>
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

      {/* NOTIFY NOW CONFIRMATION MODAL */}
      {notifyTarget && (
        <div
          className={styles.modalOverlay}
          onClick={() => !sendingNotifyId && setNotifyTarget(null)}
        >
          <div
            className={styles.modalCard}
            role="dialog"
            aria-modal="true"
            aria-labelledby="notify-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="notify-modal-title" className={styles.modalTitle}>
              Notify Traveller of Departure
            </h3>
            <p className={styles.modalSub}>
              Send an automated departure notification via WhatsApp & Email to{" "}
              <strong>{notifyTarget.name}</strong> ({notifyTarget.mobile}).
            </p>

            <div style={{ marginBottom: "16px" }}>
              <div className={styles.sectionHeading}>Select Matching Departure to Send</div>
              <div className={styles.depList}>
                {notifyTarget.matching_departures?.map((dep) => (
                  <div key={dep.id} className={styles.depCard}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{dep.title}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
                        Departs from {dep.departure_city} on {dep.start_date} • {dep.seats_left} seats left
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.btnPrimary}
                      disabled={Boolean(sendingNotifyId)}
                      onClick={() => handleSendNotification(notifyTarget.id, dep.id)}
                    >
                      {sendingNotifyId === dep.id ? "Sending..." : "Send Alert"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                className={styles.btnSecondary}
                disabled={Boolean(sendingNotifyId)}
                onClick={() => setNotifyTarget(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
