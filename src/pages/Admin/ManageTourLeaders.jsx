import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import styles from "./AdminCommon.module.css";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import { errorMessage } from "../../services/api";
import api from "../../services/api";
import useAuth from "../../hooks/useAuth";

export default function ManageTourLeaders() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const [leaders, setLeaders] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingLeader, setEditingLeader] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    photo: "",
    phone: "",
    email: "",
    language_ids: [],
    experience_years: 1,
    rating: 5.0,
    bio_en: "",
    bio_ta: "",
    bio_hi: "",
    active: true,
  });

  // Photo crop modal state
  const [cropModal, setCropModal] = useState({ open: false, src: null, rawFile: null });
  const fileInputRef = useRef(null);

  // Inline Quick Add Language modal state for Super Admin
  const [quickLangModal, setQuickLangModal] = useState(false);
  const [quickLangForm, setQuickLangForm] = useState({ code: "", name: "", native_name: "" });

  const [saving, setSaving] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, leader: null, usage: 0, loading: false, deleting: false, error: null });

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [leadersData, langsData] = await Promise.all([
        groupToursAdminService.getTourLeaders(false),
        groupToursAdminService.getLanguages(false),
      ]);
      setLeaders(leadersData || []);
      setLanguages(langsData || []);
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
    setEditingLeader(null);
    setFormData({
      name: "",
      photo: "",
      phone: "",
      email: "",
      language_ids: [],
      experience_years: 1,
      rating: 5.0,
      bio_en: "",
      bio_ta: "",
      bio_hi: "",
      active: true,
    });
    setHasUnsavedChanges(false);
    setDrawerOpen(true);
  };

  const openEdit = (tl) => {
    setEditingLeader(tl);
    const existingLangIds = (tl.spoken_languages || []).map((l) => l.id);
    let bEn = "", bTa = "", bHi = "";
    if (tl.bio && typeof tl.bio === "object") {
      bEn = tl.bio.en || "";
      bTa = tl.bio.ta || "";
      bHi = tl.bio.hi || "";
    } else if (typeof tl.bio === "string") {
      bEn = tl.bio;
    }

    setFormData({
      name: tl.name,
      photo: tl.photo || "",
      phone: tl.phone || "",
      email: tl.email || "",
      language_ids: existingLangIds,
      experience_years: tl.experience_years || 1,
      rating: tl.rating || 5.0,
      bio_en: bEn,
      bio_ta: bTa,
      bio_hi: bHi,
      active: tl.active ?? true,
    });
    setHasUnsavedChanges(false);
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    if (hasUnsavedChanges) {
      if (!window.confirm("You have unsaved changes. Discard them?")) return;
    }
    setDrawerOpen(false);
    setEditingLeader(null);
    setHasUnsavedChanges(false);
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCropModal({ open: true, src: reader.result, rawFile: file });
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCrop = async () => {
    // Mock upload / direct local data-url or send to /uploads
    if (cropModal.rawFile) {
      try {
        const data = new FormData();
        data.append("file", cropModal.rawFile);
        const res = await api.post("/uploads/image", data, {
          params: { folder: "tour-leaders" },
          headers: { "Content-Type": "multipart/form-data" },
        });
        setFormData((prev) => ({
          ...prev,
          photo: res.data?.secure_url || res.data?.url || cropModal.src,
        }));
      } catch {
        // Fallback to data url if direct endpoint differs
        setFormData((prev) => ({ ...prev, photo: cropModal.src }));
      }
    } else {
      setFormData((prev) => ({ ...prev, photo: cropModal.src }));
    }
    setHasUnsavedChanges(true);
    setCropModal({ open: false, src: null, rawFile: null });
  };

  const toggleLanguage = (langId) => {
    setHasUnsavedChanges(true);
    setFormData((prev) => {
      const exists = prev.language_ids.includes(langId);
      return {
        ...prev,
        language_ids: exists
          ? prev.language_ids.filter((id) => id !== langId)
          : [...prev.language_ids, langId],
      };
    });
  };

  const handleQuickAddLang = async (e) => {
    e.preventDefault();
    try {
      const newL = await groupToursAdminService.createLanguage(quickLangForm);
      showToast(`Language ${newL.name} added`);
      setLanguages((prev) => [...prev, newL]);
      setFormData((prev) => ({
        ...prev,
        language_ids: [...prev.language_ids, newL.id],
      }));
      setQuickLangModal(false);
      setQuickLangForm({ code: "", name: "", native_name: "" });
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!formData.name.trim()) {
      showToast("Tour leader name is required", "error");
      return;
    }

    const payload = {
      name: formData.name.trim(),
      photo: formData.photo || null,
      phone: formData.phone || null,
      email: formData.email || null,
      language_ids: formData.language_ids,
      experience_years: parseInt(formData.experience_years, 10) || 1,
      rating: parseFloat(formData.rating) || 5.0,
      bio: formData.bio_en || formData.bio_ta || formData.bio_hi ? `${formData.bio_en}` : null,
      active: formData.active,
    };

    setSaving(true);
    try {
      if (editingLeader) {
        await groupToursAdminService.updateTourLeader(editingLeader.id, payload);
        showToast("Tour leader updated successfully");
      } else {
        await groupToursAdminService.createTourLeader(payload);
        showToast("Tour leader created successfully");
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

  const handleToggleActive = async (tl) => {
    try {
      await groupToursAdminService.updateTourLeader(tl.id, {
        name: tl.name,
        photo: tl.photo,
        phone: tl.phone,
        email: tl.email,
        language_ids: (tl.spoken_languages || []).map((l) => l.id),
        experience_years: tl.experience_years ?? 1,
        rating: tl.rating ?? 5.0,
        bio: tl.bio,
        active: !tl.active,
      });
      showToast(`Tour leader ${!tl.active ? "activated" : "deactivated"}`);
      loadData();
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  const checkDelete = async (tl) => {
    setDeleteModal({ open: true, leader: tl, usage: 0, loading: true, deleting: false, error: null });
    try {
      const res = await groupToursAdminService.getTourLeaderUsage(tl.id);
      setDeleteModal({ open: true, leader: tl, usage: res.usage || 0, loading: false, deleting: false, error: null });
    } catch {
      setDeleteModal({ open: true, leader: tl, usage: 0, loading: false, deleting: false, error: null });
    }
  };

  const closeDeleteModal = () => {
    if (deleteModal.deleting) return;
    setDeleteModal({ open: false, leader: null, usage: 0, loading: false, deleting: false, error: null });
  };

  const confirmDelete = async () => {
    const { leader, usage, deleting } = deleteModal;
    if (!leader || usage > 0 || deleting) return;
    setDeleteModal((prev) => ({ ...prev, deleting: true, error: null }));
    try {
      await groupToursAdminService.deleteTourLeader(leader.id);
      showToast("Tour leader deleted successfully");
      setDeleteModal({ open: false, leader: null, usage: 0, loading: false, deleting: false, error: null });
      loadData();
    } catch (err) {
      const msg = errorMessage(err);
      showToast(msg, "error");
      setDeleteModal((prev) => ({ ...prev, deleting: false, error: msg }));
    }
  };

  useEffect(() => {
    if (!deleteModal.open && !quickLangModal && !cropModal.open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (deleteModal.open && !deleteModal.deleting) closeDeleteModal();
        if (quickLangModal) setQuickLangModal(false);
        if (cropModal.open) setCropModal({ open: false, src: null, rawFile: null });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleteModal.open, deleteModal.deleting, quickLangModal, cropModal.open]);

  const filteredLeaders = leaders.filter((l) => {
    if (statusFilter === "active" && !l.active) return false;
    if (statusFilter === "inactive" && l.active) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const matchesLangs = (l.spoken_languages || []).some(
      (lang) => lang.name.toLowerCase().includes(q) || lang.code.toLowerCase().includes(q)
    );
    return (
      l.name.toLowerCase().includes(q) ||
      (l.email || "").toLowerCase().includes(q) ||
      (l.phone || "").toLowerCase().includes(q) ||
      matchesLangs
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
          <h1>Tour Leaders</h1>
          <p className={styles.subtitle}>Experienced tour directors, multilingual guides, and trip coordinators.</p>
        </div>
        <div className={styles.toolbar}>
          <input
            type="text"
            className={styles.searchBox}
            placeholder="Search leaders or languages..."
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
            + Add Tour Leader
          </button>
        </div>
      </div>

      {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}

      <div className={styles.card}>
        {loading ? (
          <div style={{ padding: 32, textAlign: "center", color: "#64748b" }}>Loading tour leaders...</div>
        ) : filteredLeaders.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center", color: "#64748b" }}>No tour leaders found.</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Name & Contact</th>
                  <th>Languages Spoken</th>
                  <th>Exp & Rating</th>
                  <th>Departures</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeaders.map((tl) => (
                  <tr key={tl.id}>
                    <td>
                      {tl.photo ? (
                        <img
                          src={tl.photo}
                          alt={tl.name}
                          style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover" }}
                        />
                      ) : (
                        <div style={{
                          width: 44,
                          height: 44,
                          borderRadius: "50%",
                          background: "#e2e8f0",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          color: "#64748b",
                        }}>
                          {tl.name.charAt(0)}
                        </div>
                      )}
                    </td>
                    <td>
                      <div><strong>{tl.name}</strong></div>
                      <div style={{ fontSize: "0.82rem", color: "#64748b" }}>{tl.phone || tl.email || "No contact info"}</div>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {(tl.spoken_languages || []).length > 0 ? (
                          tl.spoken_languages.map((l) => (
                            <span
                              key={l.id}
                              style={{
                                padding: "2px 8px",
                                borderRadius: 12,
                                background: "var(--surface-alt)",
                                color: "var(--text-secondary)",
                                fontSize: "0.78rem",
                                fontWeight: 500,
                                border: "1px solid var(--border)",
                              }}
                            >
                              {l.name}
                            </span>
                          ))
                        ) : (
                          <span style={{ color: "#94a3b8", fontSize: "0.82rem" }}>None assigned</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: "0.85rem" }}>{tl.experience_years || 1} yrs exp</div>
                      <div style={{ fontSize: "0.82rem", color: "#f59e0b", fontWeight: 600 }}>★ {tl.rating?.toFixed(1) || "5.0"}</div>
                    </td>
                    <td>
                      <Link
                        to={`/admin/departures?tour_leader_id=${tl.id}`}
                        style={{ fontSize: "0.82rem", color: "#0d9488", fontWeight: 600, textDecoration: "none" }}
                      >
                        View Departures →
                      </Link>
                    </td>
                    <td>
                      <span className={tl.active ? styles.badgeSuccess : styles.badgeMuted}>
                        {tl.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className={styles.rowActionGroup}>
                        <button
                          type="button"
                          className={styles.actionBtn}
                          onClick={() => openEdit(tl)}
                          aria-label={`Edit tour leader ${tl.name}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`${styles.actionBtn} ${tl.active ? styles.actionBtnDeactivate : styles.actionBtnActivate}`}
                          onClick={() => handleToggleActive(tl)}
                          aria-label={`${tl.active ? "Deactivate" : "Activate"} tour leader ${tl.name}`}
                        >
                          {tl.active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                          onClick={() => checkDelete(tl)}
                          aria-label={`Delete tour leader ${tl.name}`}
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

      {/* DRAWER FORM */}
      {drawerOpen && (
        <div className={styles.drawerOverlay} onClick={closeDrawer}>
          <div className={styles.drawer} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div className={styles.drawerHeader}>
              <h2>{editingLeader ? "Edit Tour Leader" : "+ Add Tour Leader"}</h2>
              <button type="button" className={styles.closeBtn} onClick={closeDrawer} aria-label="Close tour leader drawer">×</button>
            </div>

            <form onSubmit={handleSave} className={styles.drawerBody}>
              {/* PHOTO UPLOAD & PREVIEW */}
              <div className={styles.formGroup}>
                <label>Profile Photo</label>
                <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                  {formData.photo ? (
                    <img
                      src={formData.photo}
                      alt="Preview"
                      style={{ width: 64, height: 64, borderRadius: "50%", objectFit: "cover", border: "2px solid #0d9488" }}
                    />
                  ) : (
                    <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                      Photo
                    </div>
                  )}
                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={handlePhotoSelect}
                    />
                    <button
                      type="button"
                      className={styles.btnSmall}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose & Crop Photo
                    </button>
                    {formData.photo && (
                      <button
                        type="button"
                        className={`${styles.btnSmall} ${styles.btnDanger}`}
                        style={{ marginLeft: 8 }}
                        onClick={() => {
                          setHasUnsavedChanges(true);
                          setFormData({ ...formData, photo: "" });
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, name: e.target.value });
                  }}
                  placeholder="e.g. Ramesh Varma"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className={styles.formGroup}>
                  <label>Phone</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, phone: e.target.value });
                    }}
                    placeholder="+91 9876543210"
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, email: e.target.value });
                    }}
                    placeholder="leader@roamyvibes.com"
                  />
                </div>
              </div>

              {/* LANGUAGES MULTI-SELECT CHIP LIST */}
              <div className={styles.formGroup}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <label style={{ margin: 0 }}>Languages Spoken</label>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      style={{
                        background: "none",
                        border: "none",
                        color: "#0d9488",
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                      onClick={() => setQuickLangModal(true)}
                    >
                      + New Language
                    </button>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: 8, border: "1.5px solid var(--border)", borderRadius: 8, background: "var(--surface-alt)" }}>
                  {languages.map((l) => {
                    const isSelected = formData.language_ids.includes(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => toggleLanguage(l.id)}
                        disabled={!l.active && !isSelected}
                        style={{
                          padding: "6px 12px",
                          borderRadius: 16,
                          fontSize: "0.82rem",
                          fontWeight: 600,
                          cursor: !l.active && !isSelected ? "not-allowed" : "pointer",
                          opacity: !l.active && !isSelected ? 0.4 : 1,
                          border: isSelected ? "1.5px solid var(--primary)" : "1px solid var(--border)",
                          background: isSelected ? "var(--primary)" : "var(--surface)",
                          color: isSelected ? "var(--primary-contrast)" : "var(--text-secondary)",
                          transition: "all 0.15s",
                        }}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {l.name} ({l.code})
                        {!l.active && " (deactivated)"}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div className={styles.formGroup}>
                  <label>Experience (Years)</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.experience_years}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, experience_years: e.target.value });
                    }}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Rating (out of 5)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={5}
                    value={formData.rating}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, rating: e.target.value });
                    }}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Bio (English)</label>
                <textarea
                  rows={2}
                  value={formData.bio_en}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, bio_en: e.target.value });
                  }}
                  placeholder="Short bio in English..."
                />
              </div>

              <div className={styles.formGroup}>
                <label>Bio (Tamil / தமிழ்)</label>
                <textarea
                  rows={2}
                  value={formData.bio_ta}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, bio_ta: e.target.value });
                  }}
                  placeholder="தமிழ் சுருக்கம்..."
                />
              </div>

              <div className={styles.formGroup}>
                <label>Bio (Hindi / हिंदी)</label>
                <textarea
                  rows={2}
                  value={formData.bio_hi}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, bio_hi: e.target.value });
                  }}
                  placeholder="हिंदी परिचय..."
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
                  {saving ? "Saving..." : editingLeader ? "Save Changes" : "Create Tour Leader"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PHOTO CROP MODAL */}
      {cropModal.open && (
        <div className={styles.modalOverlay} onClick={() => setCropModal({ open: false, src: null, rawFile: null })}>
          <div className={`${styles.modal} ${styles.gtModal}`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <h3 style={{ margin: "0 0 16px" }}>Crop Profile Photo</h3>
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <img
                src={cropModal.src}
                alt="Crop preview"
                style={{
                  maxWidth: "100%",
                  maxHeight: 280,
                  borderRadius: 8,
                  objectFit: "contain",
                }}
              />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setCropModal({ open: false, src: null, rawFile: null })}
              >
                Cancel
              </button>
              <button type="button" className={styles.btnPrimary} onClick={handleApplyCrop}>
                Apply & Use Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK ADD LANGUAGE MODAL */}
      {quickLangModal && (
        <div className={styles.modalOverlay} onClick={() => setQuickLangModal(false)}>
          <div className={`${styles.modal} ${styles.gtModal}`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <h3 style={{ margin: "0 0 16px" }}>+ New Language</h3>
            <form onSubmit={handleQuickAddLang}>
              <div className={styles.formGroup}>
                <label>Language Code (ISO 2-letter, e.g. bn, te) *</label>
                <input
                  type="text"
                  required
                  value={quickLangForm.code}
                  onChange={(e) => setQuickLangForm({ ...quickLangForm, code: e.target.value.toLowerCase().replace(/[^a-z]/g, "") })}
                  placeholder="e.g. bn"
                  maxLength={5}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Language Name *</label>
                <input
                  type="text"
                  required
                  value={quickLangForm.name}
                  onChange={(e) => setQuickLangForm({ ...quickLangForm, name: e.target.value })}
                  placeholder="e.g. Bengali"
                />
              </div>
              <div className={styles.formGroup}>
                <label>Native Name</label>
                <input
                  type="text"
                  value={quickLangForm.native_name}
                  onChange={(e) => setQuickLangForm({ ...quickLangForm, native_name: e.target.value })}
                  placeholder="e.g. বাংলা"
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button type="button" className={styles.btnSecondary} onClick={() => setQuickLangModal(false)}>
                  Cancel
                </button>
                <button type="submit" className={styles.btnPrimary}>
                  Add Language
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteModal.open && (
        <div className={styles.modalOverlay} onClick={closeDeleteModal}>
          <div
            className={`${styles.modal} ${styles.gtModal}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-leader-title"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 460 }}
          >
            <h3 id="delete-leader-title" style={{ margin: "0 0 12px", color: "var(--badge-high-text)" }}>Delete Tour Leader</h3>
            {deleteModal.loading ? (
              <p>Checking leader usage...</p>
            ) : deleteModal.usage > 0 ? (
              <div>
                <p style={{ color: "var(--text-secondary)" }}>
                  Tour leader <strong>{deleteModal.leader.name}</strong> is currently assigned to <strong>{deleteModal.usage}</strong> departure(s).
                </p>
                <p style={{ color: "var(--badge-high-text)", fontWeight: 600 }}>
                  Leaders in active use cannot be deleted. Deactivate instead to keep past records intact.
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
                      await handleToggleActive(deleteModal.leader);
                      closeDeleteModal();
                    }}
                  >
                    Deactivate Instead
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ color: "var(--text-secondary)" }}>Are you sure you want to permanently delete <strong>{deleteModal.leader.name}</strong>?</p>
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
