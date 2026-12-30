import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { useLanguage } from "../../context/LanguageContext";
import {
  getAdminDepartures,
  quickEditDeparture,
  cloneDeparture,
  cancelDeparture,
  deleteDeparture,
  toggleDepartureHidden,
  bulkActionDepartures,
  getExportDeparturesCsvUrl,
} from "../../services/departure.service";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import { errorMessage } from "../../services/api";
import { formatINR } from "../../utils/formatter";
import { DEFAULT_FALLBACK_IMAGE, resolveImageUrl } from "../../utils/helper";
import { searchPackages } from "../../services/package.service";
import DepartureFormDrawer from "./DepartureFormDrawer";
import DeparturesCalendarView from "./DeparturesCalendarView";
import BulkCreateWizardModal from "./BulkCreateWizardModal";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import styles from "./DeparturesList.module.css";

function formatSingleDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateShort(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export default function DeparturesList() {
  const { lang, t } = useLanguage();
  const tr = typeof t === "function" ? t : (key, defaultText) => defaultText;
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Role check: inventory.manage is granted to SUPER_ADMIN, ADMIN, TRAVEL_PLANNER
  const canManageInventory = ["SUPER_ADMIN", "ADMIN", "TRAVEL_PLANNER"].includes(user?.role);

  // Filter state backed by URL query params
  const search = searchParams.get("search") || "";
  const month = searchParams.get("month") || "";
  const dateFrom = searchParams.get("date_from") || "";
  const dateTo = searchParams.get("date_to") || "";
  const city = searchParams.get("city") || "";
  const statusFilter = searchParams.get("status") || "";
  const tag = searchParams.get("tag") || "";
  const leaderId = searchParams.get("leader") || "";
  const featured = searchParams.get("featured") || "";
  const hidden = searchParams.get("hidden") || "";
  const showPast = searchParams.get("show_past") || "";
  const sort = searchParams.get("sort") || "date_asc"; // default: soonest upcoming first
  const page = parseInt(searchParams.get("page") || "1", 10);
  const pageSize = parseInt(searchParams.get("page_size") || "25", 10);

  // Data state
  const [departures, setDepartures] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [tagsList, setTagsList] = useState([]);
  const [leadersList, setLeadersList] = useState([]);
  const [packagesList, setPackagesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [viewMode, setViewMode] = useState("list"); // list | calendar

  // Drawer state (Phase D2)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerDepartureId, setDrawerDepartureId] = useState(null);
  const [drawerInitialDate, setDrawerInitialDate] = useState("");
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState([]);

  // Inline Quick Edit state: { id, field: 'price'|'capacity', value, error, saving }
  const [editingCell, setEditingCell] = useState(null);

  // Cancel dialog state: { open: false, departure: null, reason: '', saving: false }
  const [cancelModal, setCancelModal] = useState({ open: false, departure: null, reason: "", saving: false });

  // Delete dialog state: { open: false, departure: null, deleting: false, error: null }
  const [deleteModal, setDeleteModal] = useState({ open: false, departure: null, deleting: false, error: null });

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // Helper to update URL params
  const updateParams = useCallback((newParams) => {
    setSearchParams((prev) => {
      const updated = new URLSearchParams(prev);
      for (const [key, val] of Object.entries(newParams)) {
        if (val === undefined || val === null || val === "" || (key === "page" && val === 1)) {
          updated.delete(key);
        } else {
          updated.set(key, String(val));
        }
      }
      return updated;
    }, { replace: true });
  }, [setSearchParams]);

  // Load auxiliary filter & form data (cities, tags, leaders, packages)
  const loadAuxData = useCallback(async () => {
    if (!canManageInventory) return;
    try {
      const [citiesData, tagsData, leadersData, pkgsData] = await Promise.all([
        groupToursAdminService.getCities(true).catch(() => []),
        groupToursAdminService.getTags().catch(() => []),
        groupToursAdminService.getTourLeaders().catch(() => []),
        searchPackages({ page_size: 100, status: "PUBLISHED" }).catch(() => ({ items: [] })),
      ]);
      setCitiesList(citiesData || []);
      setTagsList(tagsData || []);
      setLeadersList(leadersData || []);
      setPackagesList(pkgsData?.items || []);
    } catch {
      // ignore
    }
  }, [canManageInventory]);

  useEffect(() => {
    loadAuxData();
  }, [loadAuxData]);

  const handleRowClick = (e, dep) => {
    if (e.target.closest("button, a, input, select, textarea, label")) return;
    setDrawerDepartureId(dep.id);
    setIsDrawerOpen(true);
  };

  // Load Departures
  const loadDepartures = useCallback(async () => {
    if (!canManageInventory) return;
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (search) params.search = search;
      if (month) params.month = month;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      if (city) params.departure_city = city;
      if (statusFilter && statusFilter !== "ALL") params.status = statusFilter;
      if (tag) params.tag = tag;
      if (leaderId) params.tour_leader_id = leaderId;
      if (featured === "true") params.featured = true;
      if (featured === "false") params.featured = false;
      if (hidden === "true") params.hidden = true;
      if (hidden === "false") params.hidden = false;
      if (showPast === "true") params.show_past = true;
      if (sort) params.sort = sort;

      const data = await getAdminDepartures(params);
      setDepartures(Array.isArray(data) ? data : []);
      setSelectedIds([]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [canManageInventory, search, month, dateFrom, dateTo, city, statusFilter, tag, leaderId, featured, hidden, showPast, sort]);

  useEffect(() => {
    loadDepartures();
  }, [loadDepartures]);

  // Pagination calculation
  const totalItems = departures.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const currentPage = Math.min(Math.max(1, page), totalPages);

  const paginatedDepartures = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return departures.slice(start, start + pageSize);
  }, [departures, currentPage, pageSize]);

  // Bulk selection handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedDepartures.map((d) => d.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allOnPageSelected =
    paginatedDepartures.length > 0 &&
    paginatedDepartures.every((d) => selectedIds.includes(d.id));

  // Quick Inline Edit handlers
  const startInlineEdit = (dep, field) => {
    const initialVal =
      field === "price"
        ? Math.round((dep.price || dep.price_from || 0) / 100)
        : dep.capacity;
    setEditingCell({
      id: dep.id,
      field,
      value: initialVal,
      error: null,
      saving: false,
    });
  };

  const cancelInlineEdit = () => {
    setEditingCell(null);
  };

  const saveInlineEdit = async () => {
    if (!editingCell) return;
    const { id, field, value } = editingCell;
    const parsedVal = parseInt(value, 10);
    if (isNaN(parsedVal) || parsedVal < 1) {
      setEditingCell((prev) => ({ ...prev, error: "Must be a positive integer" }));
      return;
    }

    setEditingCell((prev) => ({ ...prev, saving: true, error: null }));
    try {
      const payload = {};
      if (field === "price") {
        payload.price = parsedVal * 100; // convert INR to paise
      } else {
        payload.capacity = parsedVal;
      }

      const updated = await quickEditDeparture(id, payload);
      showToast(`${field === "price" ? "Price" : "Capacity"} updated`);
      setDepartures((prev) => prev.map((d) => (d.id === id ? { ...d, ...updated } : d)));
      setEditingCell(null);
    } catch (err) {
      const msg = errorMessage(err);
      setEditingCell((prev) => ({ ...prev, saving: false, error: msg }));
    }
  };

  // Row Action Handlers
  const handleClone = async (id) => {
    try {
      await cloneDeparture(id);
      showToast("Departure cloned successfully");
      loadDepartures();
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  const handleToggleHidden = async (id) => {
    try {
      const res = await toggleDepartureHidden(id);
      const isHidden = res.hidden;
      showToast(isHidden ? "Departure hidden from public site" : "Departure made visible");
      setDepartures((prev) =>
        prev.map((d) => (d.id === id ? { ...d, hidden: isHidden } : d))
      );
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  const openCancelModal = (dep) => {
    setCancelModal({ open: true, departure: dep, reason: "", saving: false });
  };

  const confirmCancelDeparture = async () => {
    if (!cancelModal.reason.trim() || cancelModal.reason.trim().length < 3) {
      showToast("Please provide a cancellation reason (min 3 characters)", "error");
      return;
    }
    setCancelModal((prev) => ({ ...prev, saving: true }));
    try {
      await cancelDeparture(cancelModal.departure.id, cancelModal.reason.trim());
      showToast("Departure cancelled");
      setCancelModal({ open: false, departure: null, reason: "", saving: false });
      loadDepartures();
    } catch (err) {
      showToast(errorMessage(err), "error");
      setCancelModal((prev) => ({ ...prev, saving: false }));
    }
  };

  const openDeleteModal = (dep) => {
    setDeleteModal({ open: true, departure: dep, deleting: false, error: null });
  };

  const closeDeleteModal = () => {
    if (deleteModal.deleting) return;
    setDeleteModal({ open: false, departure: null, deleting: false, error: null });
  };

  const confirmDeleteDeparture = async () => {
    const dep = deleteModal.departure;
    if (!dep || deleteModal.deleting) return;
    setDeleteModal((prev) => ({ ...prev, deleting: true, error: null }));
    try {
      await deleteDeparture(dep.id);
      showToast(`Departure for ${dep.package_title || `#${dep.id}`} deleted permanently`);
      setDeleteModal({ open: false, departure: null, deleting: false, error: null });
      loadDepartures();
    } catch (err) {
      const msg = errorMessage(err);
      showToast(msg, "error");
      setDeleteModal((prev) => ({ ...prev, deleting: false, error: msg }));
    }
  };

  // Bulk Actions
  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkActionDepartures(selectedIds, action);
      showToast(`Bulk action "${action}" completed for ${selectedIds.length} departures`);
      setSelectedIds([]);
      loadDepartures();
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  const handleBulkExport = () => {
    const url = getExportDeparturesCsvUrl({
      search,
      month,
      date_from: dateFrom,
      date_to: dateTo,
      city,
      status: statusFilter,
      tag,
      leader: leaderId,
      featured,
      hidden,
      show_past: showPast,
    });
    window.open(url, "_blank");
  };

  // Clear filters
  const handleClearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  // Close Cancel / Delete modals on Escape
  useEffect(() => {
    if (!cancelModal.open && !deleteModal.open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (cancelModal.open && !cancelModal.saving) {
          setCancelModal({ open: false, departure: null, reason: "", saving: false });
        }
        if (deleteModal.open && !deleteModal.deleting) {
          setDeleteModal({ open: false, departure: null, deleting: false, error: null });
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cancelModal.open, cancelModal.saving, deleteModal.open, deleteModal.deleting]);

  // 403 Forbidden check
  if (!canManageInventory) {
    return (
      <div className={styles.wrap}>
        <div className={styles.header}>
          <div className={styles.titleArea}>
            <h1>{tr("admin.departures.title", "Group Tour Departures")}</h1>
          </div>
        </div>
        <div className={styles.stateCard}>
          <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>🔒</div>
          <h2 className={styles.stateTitle}>403 Forbidden</h2>
          <p className={styles.stateDesc}>
            You do not have permission to manage departure inventory. Only Travel Planners and Administrators can view and modify departures.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      {/* HEADER */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1>{tr("admin.departures.title", "Group Tour Departures")}</h1>
          <p className={styles.subtitle}>
            {tr("admin.departures.subtitle", "Inventory schedule, capacity management, pricing, and live booking controls.")}
          </p>
        </div>

        <div className={styles.headerActions}>
          <div className={styles.viewToggle} role="group" aria-label="View toggle">
            <button
              type="button"
              className={`${styles.viewToggleBtn} ${viewMode === "list" ? styles.active : ""}`}
              onClick={() => setViewMode("list")}
              title="List View"
            >
              <span>≡</span> List
            </button>
            <button
              type="button"
              className={`${styles.viewToggleBtn} ${viewMode === "calendar" ? styles.active : ""}`}
              onClick={() => setViewMode("calendar")}
              title="Calendar View"
            >
              <span>📅</span> Calendar
            </button>
          </div>

          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => setIsBulkModalOpen(true)}
          >
            ⚡ Bulk create
          </button>

          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => {
              setDrawerDepartureId(null);
              setDrawerInitialDate("");
              setIsDrawerOpen(true);
            }}
          >
            + Add departure
          </button>
        </div>
      </div>

      {/* TOOLBAR & FILTERS */}
      <div className={styles.toolbarCard}>
        <div className={styles.toolbarRow}>
          {/* Search by Package */}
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
              type="text"
              className={styles.searchBox}
              placeholder="Search by package title..."
              aria-label="Search departures by package title"
              value={search}
              onChange={(e) => updateParams({ search: e.target.value, page: 1 })}
            />
          </div>

          {/* Month Filter */}
          <input
            type="month"
            className={styles.filterInput}
            value={month}
            onChange={(e) => updateParams({ month: e.target.value, page: 1 })}
            title="Filter by Month (YYYY-MM)"
            aria-label="Filter by month"
          />

          {/* Date Range Filter */}
          <div className={styles.dateFilterGroup}>
            <span className={styles.dateFilterLabel}>Dates:</span>
            <input
              type="date"
              className={styles.dateInput}
              value={dateFrom}
              onChange={(e) => updateParams({ date_from: e.target.value, page: 1 })}
              title="Earliest Start Date"
              aria-label="Earliest start date"
            />
            <span className={styles.dateSeparator} aria-hidden="true">-</span>
            <input
              type="date"
              className={styles.dateInput}
              value={dateTo}
              onChange={(e) => updateParams({ date_to: e.target.value, page: 1 })}
              title="Latest Start Date"
              aria-label="Latest start date"
            />
          </div>

          {/* City Filter */}
          <select
            className={styles.filterSelect}
            value={city}
            onChange={(e) => updateParams({ city: e.target.value, page: 1 })}
            aria-label="Filter by City"
          >
            <option value="">All Cities</option>
            {citiesList.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            className={styles.filterSelect}
            value={statusFilter}
            onChange={(e) => updateParams({ status: e.target.value, page: 1 })}
            aria-label="Filter by Status"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="GUARANTEED">Guaranteed</option>
            <option value="FEW_SEATS">Few Seats Left</option>
            <option value="SOLD_OUT">Sold Out</option>
            <option value="CLOSED">Closed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          {/* Tag Filter */}
          <select
            className={styles.filterSelect}
            value={tag}
            onChange={(e) => updateParams({ tag: e.target.value, page: 1 })}
            aria-label="Filter by Tag"
          >
            <option value="">All Tags</option>
            {tagsList.map((tItem) => {
              const tLabel = (tItem.labels && (tItem.labels[lang] || tItem.labels.en)) || tItem.slug;
              return (
                <option key={tItem.id} value={tItem.slug}>{tLabel}</option>
              );
            })}
          </select>

          {/* Tour Leader Filter */}
          <select
            className={styles.filterSelect}
            value={leaderId}
            onChange={(e) => updateParams({ leader: e.target.value, page: 1 })}
            aria-label="Filter by Leader"
          >
            <option value="">All Tour Leaders</option>
            {leadersList.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>

          {/* Featured Filter */}
          <select
            className={styles.filterSelect}
            value={featured}
            onChange={(e) => updateParams({ featured: e.target.value, page: 1 })}
            aria-label="Filter by Featured"
          >
            <option value="">Featured: All</option>
            <option value="true">Featured Only ⭐</option>
            <option value="false">Standard Only</option>
          </select>

          {/* Visibility Filter */}
          <select
            className={styles.filterSelect}
            value={hidden}
            onChange={(e) => updateParams({ hidden: e.target.value, page: 1 })}
            aria-label="Filter by Visibility"
          >
            <option value="">Visibility: All</option>
            <option value="false">Visible Only</option>
            <option value="true">Hidden Only 🚫</option>
          </select>

          {/* Sort Filter - Default Soonest Upcoming */}
          <select
            className={`${styles.filterSelect} ${styles.sortSelect}`}
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value, page: 1 })}
            aria-label="Sort Departures"
          >
            <option value="date_asc">Soonest Upcoming (Default)</option>
            <option value="date_desc">Latest Date First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="capacity_desc">Capacity: High to Low</option>
            <option value="status">Status</option>
          </select>

          {/* Show Past Departures Switch */}
          <label className={styles.togglePastWrapper} title="Toggle whether past departures are shown">
            <input
              type="checkbox"
              className={styles.togglePastCheckbox}
              checked={showPast === "true"}
              onChange={(e) => updateParams({ show_past: e.target.checked ? "true" : "", page: 1 })}
            />
            <span>Show past departures</span>
          </label>

          {/* Clear Filters */}
          {(search || city || statusFilter || tag || leaderId || featured || hidden || month || dateFrom || dateTo || showPast) && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={handleClearFilters}
              title="Reset all filters"
            >
              ✕ Clear filters
            </button>
          )}
        </div>
      </div>

      {/* BULK SELECTION ACTION BAR */}
      {selectedIds.length > 0 && (
        <div className={styles.bulkBar}>
          <div className={styles.bulkInfo}>
            ✓ {selectedIds.length} {selectedIds.length === 1 ? "departure" : "departures"} selected
          </div>
          <div className={styles.bulkActions}>
            <button
              type="button"
              className={styles.btnBulkAction}
              onClick={() => handleBulkAction("close_sales")}
            >
              🔒 Close sales
            </button>
            <button
              type="button"
              className={styles.btnBulkAction}
              onClick={() => handleBulkAction("reopen")}
            >
              🔓 Reopen
            </button>
            <button
              type="button"
              className={styles.btnBulkAction}
              onClick={() => handleBulkAction("hide")}
            >
              👁️ Hide
            </button>
            <button
              type="button"
              className={styles.btnBulkAction}
              onClick={() => handleBulkAction("show")}
            >
              ✨ Show
            </button>
            <button
              type="button"
              className={styles.btnBulkAction}
              onClick={handleBulkExport}
            >
              📥 Export CSV
            </button>
          </div>
        </div>
      )}

      {/* CONTENT STATES */}
      {loading ? (
        <Loader message="Loading departures inventory..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadDepartures} />
      ) : viewMode === "calendar" ? (
        <DeparturesCalendarView
          departures={departures}
          monthFilter={month}
          onEditDeparture={(id) => {
            setDrawerInitialDate("");
            setDrawerDepartureId(id);
            setIsDrawerOpen(true);
          }}
          onCloneDeparture={handleClone}
          onAddDepartureForDate={(dateIso) => {
            setDrawerDepartureId(null);
            setDrawerInitialDate(dateIso);
            setIsDrawerOpen(true);
          }}
        />
      ) : departures.length === 0 ? (
        <div className={styles.stateCard}>
          <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>🧭</div>
          <h2 className={styles.stateTitle}>No departures found</h2>
          <p className={styles.stateDesc}>
            {search || city || statusFilter || tag || leaderId || month || dateFrom || dateTo
              ? "No departures match your filter criteria. Try clearing filters."
              : "No departures yet. Add the first one to start taking bookings."}
          </p>
          <button
            type="button"
            className={styles.btnPrimary}
            style={{ margin: "0 auto" }}
            onClick={() => {
              setDrawerDepartureId(null);
              setIsDrawerOpen(true);
            }}
          >
            + Add departure
          </button>
        </div>
      ) : (
        <>
          {/* DEPARTURES TABLE WITH STICKY PACKAGE COLUMN */}
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.stickyCheckTh}>
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={handleSelectAll}
                      aria-label="Select all departures on this page"
                    />
                  </th>
                  <th className={styles.stickyPkgTh}>Package</th>
                  <th>Dates</th>
                  <th>Price</th>
                  <th>Booked / Held / Avail</th>
                  <th>Tags</th>
                  <th>Tour Leader</th>
                  <th>Status</th>
                  <th style={{ textAlign: "center" }}>Flags</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedDepartures.map((dep) => {
                  const isRowSelected = selectedIds.includes(dep.id);
                  const isEditingPrice = editingCell?.id === dep.id && editingCell.field === "price";
                  const isEditingCap = editingCell?.id === dep.id && editingCell.field === "capacity";
                  const fillPercent = dep.capacity > 0 ? Math.min(100, Math.round((dep.booked / dep.capacity) * 100)) : 0;
                  const normalPricePaise = dep.price || dep.price_from || 0;

                  return (
                    <tr
                      key={dep.id}
                      onClick={(e) => handleRowClick(e, dep)}
                      className={`${isRowSelected ? styles.selectedRow : ""} ${dep.hidden ? styles.hiddenRow : ""}`}
                      style={{ cursor: "pointer" }}
                    >
                      {/* Checkbox (Sticky) */}
                      <td className={styles.stickyCheckTd}>
                        <input
                          type="checkbox"
                          checked={isRowSelected}
                          onChange={() => handleSelectRow(dep.id)}
                          aria-label={`Select departure ${dep.id}`}
                        />
                      </td>

                      {/* Package (Sticky) */}
                      <td className={styles.stickyPkgTd}>
                        <div className={styles.pkgCell}>
                          <img
                            src={resolveImageUrl(dep.package_cover_image) || DEFAULT_FALLBACK_IMAGE}
                            alt=""
                            className={styles.thumb}
                            onError={(e) => {
                              if (e.target.src !== DEFAULT_FALLBACK_IMAGE) {
                                e.target.src = DEFAULT_FALLBACK_IMAGE;
                              }
                            }}
                          />
                          <div className={styles.pkgTextWrap}>
                            <Link to={`/admin/departures/${dep.id}`} className={styles.pkgTitle} title={dep.package_title}>
                              {dep.package_title}
                            </Link>
                            <div className={styles.pkgDest} title={dep.destination_name || "Fixed Departure"}>
                              {dep.destination_name ? `📍 ${dep.destination_name}` : "Fixed Departure"}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Dates & Departs From */}
                      <td className={styles.datesTd}>
                        <div className={styles.dateStack}>
                          <span className={styles.dateLineStart}>{formatSingleDate(dep.start_date)}</span>
                          {dep.end_date && (
                            <span className={styles.dateLineEnd}>&rarr; {formatSingleDate(dep.end_date)}</span>
                          )}
                          {(dep.departure_city || dep.city) && (
                            <span className={styles.dateDepartsFrom}>
                              from {dep.departure_city || dep.city}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Price & Early Bird */}
                      <td>
                        <div className={styles.priceWrapper}>
                          {isEditingPrice ? (
                            <div className={styles.inlineEditBox}>
                              <input
                                type="number"
                                className={styles.inlineInput}
                                aria-label={`Edit price for departure ${dep.id}`}
                                value={editingCell.value}
                                onChange={(e) =>
                                  setEditingCell((prev) => ({ ...prev, value: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveInlineEdit();
                                  if (e.key === "Escape") cancelInlineEdit();
                                }}
                                autoFocus
                              />
                              <button
                                type="button"
                                className={styles.btnSaveInline}
                                onClick={saveInlineEdit}
                                disabled={editingCell.saving}
                                aria-label="Save price"
                              >
                                ✓
                              </button>
                              <button
                                type="button"
                                className={styles.btnCancelInline}
                                onClick={cancelInlineEdit}
                                aria-label="Cancel price edit"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className={styles.editableValue}
                              onClick={() => startInlineEdit(dep, "price")}
                              title="Click to quick-edit price"
                              aria-label={`Quick-edit price for ${dep.package_title}`}
                            >
                              <span className={styles.priceMain}>
                                {formatINR(normalPricePaise)}
                              </span>
                              <span className={styles.editIcon} aria-hidden="true">✏️</span>
                            </button>
                          )}

                          {editingCell?.id === dep.id && editingCell?.field === "price" && editingCell?.error && (
                            <div className={styles.inlineError}>{editingCell.error}</div>
                          )}

                          {/* Early bird under normal price only while active */}
                          {dep.is_early_bird && dep.early_bird_price ? (
                            <div className={styles.earlyBirdSubtext}>
                              <span>⚡ Early bird {formatINR(dep.early_bird_price)}</span>
                              {dep.early_bird_until ? ` till ${formatDateShort(dep.early_bird_until)}` : ""}
                            </div>
                          ) : null}
                        </div>
                      </td>

                      {/* Booked / Held / Available */}
                      <td>
                        <div className={styles.seatsBadge}>
                          {isEditingCap ? (
                            <div className={styles.inlineEditBox}>
                              <input
                                type="number"
                                className={styles.inlineInput}
                                aria-label={`Edit capacity for departure ${dep.id}`}
                                value={editingCell.value}
                                onChange={(e) =>
                                  setEditingCell((prev) => ({ ...prev, value: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveInlineEdit();
                                  if (e.key === "Escape") cancelInlineEdit();
                                }}
                                autoFocus
                              />
                              <button
                                type="button"
                                className={styles.btnSaveInline}
                                onClick={saveInlineEdit}
                                disabled={editingCell.saving}
                                aria-label="Save capacity"
                              >
                                ✓
                              </button>
                              <button
                                type="button"
                                className={styles.btnCancelInline}
                                onClick={cancelInlineEdit}
                                aria-label="Cancel capacity edit"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className={styles.editableValue}
                              onClick={() => startInlineEdit(dep, "capacity")}
                              title="Click to quick-edit capacity"
                              aria-label={`Quick-edit capacity for ${dep.package_title}`}
                            >
                              <span className={styles.seatsStats}>
                                <strong>{dep.booked ?? dep.confirmed ?? 0}</strong> booked · {dep.held || 0} held · <strong>{dep.available}</strong> left (Cap: {dep.capacity})
                              </span>
                              <span className={styles.editIcon} aria-hidden="true">✏️</span>
                            </button>
                          )}

                          {editingCell?.id === dep.id && editingCell?.field === "capacity" && editingCell?.error && (
                            <div className={styles.inlineError}>{editingCell.error}</div>
                          )}

                          <div className={styles.seatsBar} aria-label={`Capacity fill ${fillPercent}%`}>
                            <div
                              className={`${styles.seatsFill} ${
                                fillPercent >= 80 ? styles.red : fillPercent >= 50 ? styles.amber : ""
                              }`}
                              style={{ width: `${fillPercent}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Tags - Labels in active language with TourTag colour, never raw slug */}
                      <td>
                        {dep.tag_objects && dep.tag_objects.length > 0 ? (
                          <div className={styles.tagsWrap}>
                            {dep.tag_objects.map((to) => {
                              const label =
                                (to.labels && (to.labels[lang] || to.labels.en)) ||
                                (to.slug ? to.slug.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()) : "Tag");
                              const color = to.colour || "#0d9488";
                              return (
                                <span
                                  key={to.id || to.slug}
                                  className={styles.tagChip}
                                  style={{
                                    backgroundColor: `${color}18`,
                                    color: color,
                                    border: `1px solid ${color}45`,
                                  }}
                                >
                                  {label}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          <span className={styles.mutedDash}>-</span>
                        )}
                      </td>

                      {/* Tour Leader */}
                      <td>
                        {dep.tour_leader_name ? (
                          <div className={styles.leaderInfo} title={dep.tour_leader_name}>
                            <div className={styles.leaderAvatar} aria-hidden="true">
                              {dep.tour_leader_name.charAt(0)}
                            </div>
                            <span className={styles.leaderName}>{dep.tour_leader_name}</span>
                          </div>
                        ) : (
                          <span className={styles.mutedDash}>Unassigned</span>
                        )}
                      </td>

                      {/* Status badge */}
                      <td>
                        <span className={`${styles.statusBadge} ${styles[`status${dep.status}`] || styles.statusOPEN}`}>
                          <span className={styles.statusDot} aria-hidden="true" />
                          <span>{dep.status?.replace("_", " ")}</span>
                        </span>
                      </td>

                      {/* Featured / Hidden flags */}
                      <td style={{ textAlign: "center" }}>
                        <div className={styles.flagsGroup}>
                          {dep.featured && <span title="Featured Departure" aria-label="Featured">⭐</span>}
                          <button
                            type="button"
                            className={styles.flagBtn}
                            onClick={() => handleToggleHidden(dep.id)}
                            title={dep.hidden ? "Hidden from public site. Click to show." : "Visible. Click to hide."}
                            aria-label={dep.hidden ? `Show ${dep.package_title} on public site` : `Hide ${dep.package_title} from public site`}
                          >
                            {dep.hidden ? "🚫" : "👁️"}
                          </button>
                        </div>
                      </td>

                      {/* Row Actions */}
                      <td style={{ textAlign: "right" }}>
                        <div className={styles.rowActions}>
                          <div className={styles.rowActionsRow}>
                            <button
                              type="button"
                              className={styles.actionBtn}
                              onClick={(e) => {
                                e.stopPropagation();
                                setDrawerDepartureId(dep.id);
                                setIsDrawerOpen(true);
                              }}
                              title="Edit departure (Full Form)"
                              aria-label={`Edit departure ${dep.package_title}`}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className={styles.actionBtn}
                              onClick={() => handleClone(dep.id)}
                              title="Clone departure"
                              aria-label={`Clone departure ${dep.package_title}`}
                            >
                              Clone
                            </button>

                            <a
                              href={`/group-tours/${dep.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className={styles.actionBtn}
                              title="View on public site"
                              aria-label={`View ${dep.package_title} on public site`}
                            >
                              🌐
                            </a>
                          </div>

                          <div className={styles.rowActionsRow}>
                            {dep.status !== "CANCELLED" && (
                              <button
                                type="button"
                                className={`${styles.actionBtn} ${styles.warning}`}
                                onClick={() => openCancelModal(dep)}
                                title="Cancel departure"
                                aria-label={`Cancel departure ${dep.package_title}`}
                              >
                                Cancel
                              </button>
                            )}

                            <button
                              type="button"
                              className={`${styles.actionBtn} ${styles.danger}`}
                              onClick={() => openDeleteModal(dep)}
                              title="Delete departure"
                              aria-label={`Delete departure for ${dep.package_title || `#${dep.id}`}`}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className={styles.pagination}>
            <div>
              Showing {Math.min(1 + (currentPage - 1) * pageSize, totalItems)} to{" "}
              {Math.min(currentPage * pageSize, totalItems)} of {totalItems} departures
            </div>

            <div className={styles.pageControls}>
              <select
                className={styles.filterSelect}
                value={pageSize}
                onChange={(e) => updateParams({ page_size: e.target.value, page: 1 })}
                style={{ padding: "4px 8px", fontSize: "0.82rem" }}
                aria-label="Items per page"
              >
                <option value="10">10 / page</option>
                <option value="25">25 / page</option>
                <option value="50">50 / page</option>
              </select>

              <button
                type="button"
                className={styles.pageBtn}
                disabled={currentPage <= 1}
                onClick={() => updateParams({ page: currentPage - 1 })}
              >
                ← Prev
              </button>

              <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                className={styles.pageBtn}
                disabled={currentPage >= totalPages}
                onClick={() => updateParams({ page: currentPage + 1 })}
              >
                Next →
              </button>
            </div>
          </div>
        </>
      )}

      {/* CANCEL MODAL */}
      {cancelModal.open && (
        <div
          className={styles.modalOverlay}
          onClick={() => !cancelModal.saving && setCancelModal({ open: false, departure: null, reason: "", saving: false })}
          role="presentation"
        >
          <div className={styles.modalContent} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>Cancel Departure</h3>
            <p className={styles.modalSub}>
              Are you sure you want to cancel the departure for{" "}
              <strong>{cancelModal.departure?.package_title}</strong> on{" "}
              <strong>{cancelModal.departure?.start_date}</strong>? Confirmed travellers will be
              notified and sales closed.
            </p>
            <textarea
              className={styles.modalTextarea}
              placeholder="Reason for cancellation (required)..."
              aria-label="Reason for cancellation"
              value={cancelModal.reason}
              onChange={(e) =>
                setCancelModal((prev) => ({ ...prev, reason: e.target.value }))
              }
              autoFocus
            />
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() =>
                  setCancelModal({ open: false, departure: null, reason: "", saving: false })
                }
                disabled={cancelModal.saving}
              >
                Back
              </button>
              <button
                type="button"
                className={styles.btnDangerSolid}
                onClick={confirmCancelDeparture}
                disabled={cancelModal.saving}
              >
                {cancelModal.saving ? "Cancelling..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteModal.open && (
        <div
          className={styles.modalOverlay}
          onClick={closeDeleteModal}
          role="presentation"
        >
          <div
            className={styles.modalContent}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-departure-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="delete-departure-title" className={styles.modalTitle}>
              Delete Departure
            </h3>
            <p className={styles.modalSub}>
              This permanently removes the departure schedule record from inventory and cannot be undone.
            </p>

            <div className={styles.modalMetaCard}>
              <div>
                <strong>Package:</strong> {deleteModal.departure?.package_title || `Departure #${deleteModal.departure?.id}`}
              </div>
              <div>
                <strong>Dates:</strong>{" "}
                {formatDateRange(deleteModal.departure?.start_date, deleteModal.departure?.end_date)}
              </div>
              <div>
                <strong>Departs From:</strong> {deleteModal.departure?.departure_city || "-"}
              </div>
              <div>
                <strong>Bookings:</strong> {deleteModal.departure?.booked ?? deleteModal.departure?.confirmed ?? 0} booked ·{" "}
                {deleteModal.departure?.held || 0} held
              </div>
            </div>

            {(deleteModal.departure?.booked ?? deleteModal.departure?.confirmed ?? 0) > 0 && (
              <div className={styles.modalAlertWarn} role="alert">
                Departures with confirmed bookings cannot be deleted. Please cancel the departure instead to preserve customer booking and payment records.
              </div>
            )}

            {deleteModal.error && (
              <div className={styles.modalAlertError} role="alert">
                {deleteModal.error}
              </div>
            )}

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={closeDeleteModal}
                disabled={deleteModal.deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className={styles.btnDangerSolid}
                onClick={confirmDeleteDeparture}
                disabled={
                  deleteModal.deleting ||
                  (deleteModal.departure?.booked ?? deleteModal.departure?.confirmed ?? 0) > 0
                }
              >
                {deleteModal.deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT DEPARTURE DRAWER (Phase D2) */}
      <DepartureFormDrawer
        isOpen={isDrawerOpen}
        departureId={drawerDepartureId}
        initialStartDate={drawerInitialDate}
        packagesList={packagesList}
        citiesList={citiesList}
        tagsList={tagsList}
        leadersList={leadersList}
        onClose={() => setIsDrawerOpen(false)}
        onSaved={(_saved, andAddAnother) => {
          loadDepartures();
          if (!andAddAnother) setIsDrawerOpen(false);
        }}
        onRefreshAux={loadAuxData}
        showToast={showToast}
      />

      <BulkCreateWizardModal
        isOpen={isBulkModalOpen}
        packagesList={packagesList}
        citiesList={citiesList}
        tagsList={tagsList}
        leadersList={leadersList}
        existingDepartures={departures}
        onClose={() => setIsBulkModalOpen(false)}
        onCreated={loadDepartures}
        showToast={showToast}
      />

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className={`${styles.toast} ${styles[toast.type] || styles.success}`}>
          <span>{toast.type === "error" ? "❌" : toast.type === "info" ? "ℹ️" : "✓"}</span>
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
