import React, { useState, useEffect } from "react";
import styles from "./AdminCommon.module.css";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import { errorMessage } from "../../services/api";

export default function ManageDepartureCities() {
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingCity, setEditingCity] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    state: "",
    code: "",
    active: true,
    sort_order: 0,
  });

  const [saving, setSaving] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, city: null, usage: 0, loading: false, deleting: false, error: null });

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await groupToursAdminService.getCities(false);
      setCities(data || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAdd = () => {
    setEditingCity(null);
    setFormData({
      name: "",
      state: "",
      code: "",
      active: true,
      sort_order: cities.length + 1,
    });
    setHasUnsavedChanges(false);
    setDrawerOpen(true);
  };

  const openEdit = (city) => {
    setEditingCity(city);
    setFormData({
      name: city.name,
      state: city.state || "",
      code: city.code || "",
      active: city.active ?? true,
      sort_order: city.sort_order || 0,
    });
    setHasUnsavedChanges(false);
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    if (hasUnsavedChanges) {
      if (!window.confirm("You have unsaved changes. Discard them?")) return;
    }
    setDrawerOpen(false);
    setEditingCity(null);
    setHasUnsavedChanges(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!formData.name.trim()) {
      showToast("City name is required", "error");
      return;
    }
    setSaving(true);
    try {
      if (editingCity) {
        await groupToursAdminService.updateCity(editingCity.id, formData);
        showToast("Departure city updated");
      } else {
        await groupToursAdminService.createCity(formData);
        showToast("Departure city created");
      }
      setHasUnsavedChanges(false);
      setDrawerOpen(false);
      loadData();
    } catch (err) {
      showToast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (city) => {
    try {
      await groupToursAdminService.updateCity(city.id, {
        name: city.name,
        state: city.state,
        code: city.code,
        sort_order: city.sort_order,
        active: !city.active,
      });
      showToast(`City ${!city.active ? "activated" : "deactivated"}`);
      loadData();
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  const checkDelete = async (city) => {
    setDeleteModal({ open: true, city, usage: 0, loading: true, deleting: false, error: null });
    try {
      const res = await groupToursAdminService.getCityUsage(city.id);
      setDeleteModal({ open: true, city, usage: res.usage || 0, loading: false, deleting: false, error: null });
    } catch {
      setDeleteModal({ open: true, city, usage: 0, loading: false, deleting: false, error: null });
    }
  };

  const closeDeleteModal = () => {
    if (deleteModal.deleting) return;
    setDeleteModal({ open: false, city: null, usage: 0, loading: false, deleting: false, error: null });
  };

  const confirmDelete = async () => {
    const { city, usage, deleting } = deleteModal;
    if (!city || usage > 0 || deleting) return;
    setDeleteModal((prev) => ({ ...prev, deleting: true, error: null }));
    try {
      await groupToursAdminService.deleteCity(city.id);
      showToast("City deleted successfully");
      setDeleteModal({ open: false, city: null, usage: 0, loading: false, deleting: false, error: null });
      loadData();
    } catch (err) {
      const msg = errorMessage(err);
      showToast(msg, "error");
      setDeleteModal((prev) => ({ ...prev, deleting: false, error: msg }));
    }
  };

  useEffect(() => {
    if (!deleteModal.open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !deleteModal.deleting) closeDeleteModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleteModal.open, deleteModal.deleting]);

  const handleDragStart = (e, index) => {
    e.dataTransfer.setData("text/plain", index);
  };

  const handleDrop = async (e, targetIndex) => {
    e.preventDefault();
    const sourceIndex = parseInt(e.dataTransfer.getData("text/plain"), 10);
    if (isNaN(sourceIndex) || sourceIndex === targetIndex) return;

    const reordered = [...cities];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    const updatedWithOrder = reordered.map((item, idx) => ({ ...item, sort_order: idx + 1 }));
    setCities(updatedWithOrder);

    try {
      await groupToursAdminService.reorderCities(updatedWithOrder.map((c) => ({ id: c.id, sort_order: c.sort_order })));
      showToast("Order saved");
    } catch (err) {
      showToast(errorMessage(err), "error");
      loadData();
    }
  };

  const filteredCities = cities.filter((c) => {
    if (statusFilter === "active" && !c.active) return false;
    if (statusFilter === "inactive" && c.active) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.state || "").toLowerCase().includes(q) ||
      (c.code || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className={styles.wrap}>
      {toast && (
        <div style={{
          position: "fixed",
          top: 24,
          right: 24,
          padding: "12px 20px",
          background: toast.type === "error" ? "#ef4444" : "#10b981",
          color: "#fff",
          borderRadius: 8,
          zIndex: 9999,
          fontWeight: 600,
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
        }}>
          {toast.msg}
        </div>
      )}

      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1>Departure Cities</h1>
          <p className={styles.subtitle}>Origin cities from which group departures embark.</p>
        </div>
        <div className={styles.toolbar}>
          <input
            type="text"
            className={styles.searchBox}
            placeholder="Search cities..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className={styles.filterSelect}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
          <button type="button" className={styles.btnPrimary} onClick={openAdd}>
            + Add City
          </button>
        </div>
      </div>

      {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}

      <div className={styles.card}>
        {loading ? (
          <div style={{ padding: 32, textAlign: "center", color: "#64748b" }}>Loading cities...</div>
        ) : filteredCities.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center", color: "#64748b" }}>No departure cities found.</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th style={{ width: 40 }}></th>
                  <th>City Name</th>
                  <th>State</th>
                  <th>Airport/Station Code</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCities.map((c, idx) => (
                  <tr
                    key={c.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDrop(e, idx)}
                    style={{ cursor: "move" }}
                  >
                    <td style={{ color: "#94a3b8", textAlign: "center" }}>⋮⋮</td>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.state || "-"}</td>
                    <td><span style={{ fontFamily: "monospace", fontWeight: 600 }}>{c.code || "-"}</span></td>
                    <td>
                      <span className={c.active ? styles.badgeSuccess : styles.badgeMuted}>
                        {c.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className={styles.rowActionGroup}>
                        <button
                          type="button"
                          className={styles.actionBtn}
                          onClick={() => openEdit(c)}
                          aria-label={`Edit city ${c.name}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`${styles.actionBtn} ${c.active ? styles.actionBtnDeactivate : styles.actionBtnActivate}`}
                          onClick={() => handleToggleActive(c)}
                          aria-label={`${c.active ? "Deactivate" : "Activate"} city ${c.name}`}
                        >
                          {c.active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                          onClick={() => checkDelete(c)}
                          aria-label={`Delete city ${c.name}`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {drawerOpen && (
        <div className={styles.drawerOverlay} onClick={closeDrawer}>
          <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <h2>{editingCity ? "Edit Departure City" : "+ Add Departure City"}</h2>
              <button type="button" className={styles.closeBtn} onClick={closeDrawer} aria-label="Close city drawer">×</button>
            </div>

            <form onSubmit={handleSave} className={styles.drawerBody}>
              <div className={styles.formGroup}>
                <label>City Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, name: e.target.value });
                  }}
                  placeholder="e.g. Coimbatore"
                />
              </div>

              <div className={styles.formGroup}>
                <label>State</label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, state: e.target.value });
                  }}
                  placeholder="e.g. Tamil Nadu"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Airport/Station Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, code: e.target.value.toUpperCase() });
                  }}
                  placeholder="e.g. CJB"
                />
              </div>

              <div style={{ margin: "16px 0" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, active: e.target.checked });
                    }}
                  />
                  Active
                </label>
              </div>

              <div className={styles.drawerFooter}>
                <button type="button" className={styles.btnSecondary} onClick={closeDrawer} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className={styles.btnPrimary} disabled={saving}>
                  {saving ? "Saving..." : editingCity ? "Save Changes" : "Create City"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteModal.open && (
        <div className={styles.modalOverlay} onClick={closeDeleteModal}>
          <div
            className={`${styles.modal} ${styles.gtModal}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-city-title"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 460 }}
          >
            <h3 id="delete-city-title" style={{ margin: "0 0 12px", color: "var(--badge-high-text)" }}>Delete Departure City</h3>
            {deleteModal.loading ? (
              <p>Checking city usage...</p>
            ) : deleteModal.usage > 0 ? (
              <div>
                <p style={{ color: "var(--text-secondary)" }}>
                  City <strong>{deleteModal.city.name}</strong> is currently assigned to <strong>{deleteModal.usage}</strong> departure(s).
                </p>
                <p style={{ color: "var(--badge-high-text)", fontWeight: 600 }}>
                  Cities in active use cannot be deleted. You can deactivate this city to hide it from new departures.
                </p>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={closeDeleteModal}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={async () => {
                      await handleToggleActive(deleteModal.city);
                      closeDeleteModal();
                    }}
                  >
                    Deactivate Instead
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ color: "var(--text-secondary)" }}>Are you sure you want to permanently delete <strong>{deleteModal.city.name}</strong>?</p>
                {deleteModal.error && (
                  <div className={`${styles.alert} ${styles.alertError}`} style={{ marginBottom: 12 }}>
                    {deleteModal.error}
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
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
                    className={`${styles.actionBtn} ${styles.actionBtnDangerSolid}`}
                    style={{ minHeight: 36, padding: "0 16px", fontSize: "0.86rem" }}
                    onClick={confirmDelete}
                    disabled={deleteModal.deleting}
                  >
                    {deleteModal.deleting ? "Deleting..." : "Delete Permanently"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
