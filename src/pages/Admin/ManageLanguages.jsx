import React, { useState, useEffect, useCallback } from "react";
import styles from "./AdminCommon.module.css";
import langStyles from "./ManageLanguages.module.css";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import { errorMessage } from "../../services/api";
import useAuth from "../../hooks/useAuth";

export default function ManageLanguages() {
  const { user } = useAuth();
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingLang, setEditingLang] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragOverId, setDragOverId] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    native_name: "",
    active: true,
    sort_order: 0,
  });

  const [deleteModal, setDeleteModal] = useState({
    open: false,
    lang: null,
    usage: 0,
    loading: false,
    deleting: false,
    error: null,
  });

  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadData = useCallback(async () => {
    if (!isSuperAdmin) {
      setError("403 - Forbidden: You do not have permission to view or manage languages. Super Admin access required.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const data = await groupToursAdminService.getLanguages(false);
      setLanguages(data || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!isSuperAdmin) {
    return (
      <div className={styles.wrap}>
        <div className={`${styles.alert} ${styles.alertError}`}>
          403 - Forbidden: Super Admin privileges are required to manage languages.
        </div>
      </div>
    );
  }

  const openAdd = () => {
    setEditingLang(null);
    setFormData({
      code: "",
      name: "",
      native_name: "",
      active: true,
      sort_order: languages.length + 1,
    });
    setHasUnsavedChanges(false);
    setDrawerOpen(true);
  };

  const openEdit = (l) => {
    setEditingLang(l);
    setFormData({
      code: l.code,
      name: l.name,
      native_name: l.native_name || "",
      active: l.active ?? true,
      sort_order: l.sort_order || 0,
    });
    setHasUnsavedChanges(false);
    setDrawerOpen(true);
  };

  const closeDrawer = useCallback(() => {
    if (saving) return;
    if (hasUnsavedChanges) {
      if (!window.confirm("You have unsaved changes. Discard them?")) return;
    }
    setDrawerOpen(false);
    setEditingLang(null);
    setHasUnsavedChanges(false);
  }, [saving, hasUnsavedChanges]);

  const closeDeleteModal = useCallback(() => {
    if (deleteModal.deleting) return;
    setDeleteModal({ open: false, lang: null, usage: 0, loading: false, deleting: false, error: null });
  }, [deleteModal.deleting]);

  useEffect(() => {
    if (!drawerOpen && !deleteModal.open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (deleteModal.open && !deleteModal.deleting) closeDeleteModal();
        else if (drawerOpen) closeDrawer();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, deleteModal.open, deleteModal.deleting, closeDrawer, closeDeleteModal]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    const cleanCode = formData.code.trim().toLowerCase();
    const cleanName = formData.name.trim();
    const cleanNative = formData.native_name.trim();

    if (cleanCode.length < 2) {
      showToast("Language code must be at least 2 letters", "error");
      return;
    }
    if (!cleanName) {
      showToast("Language name is required", "error");
      return;
    }
    if (!cleanNative) {
      showToast("Native name is required", "error");
      return;
    }

    const payload = {
      ...formData,
      code: cleanCode,
      name: cleanName,
      native_name: cleanNative,
    };

    setSaving(true);
    try {
      if (editingLang) {
        await groupToursAdminService.updateLanguage(editingLang.id, payload);
        showToast("Language updated successfully");
      } else {
        await groupToursAdminService.createLanguage(payload);
        showToast("Language created successfully");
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

  const handleToggleActive = async (l) => {
    try {
      await groupToursAdminService.updateLanguage(l.id, {
        code: l.code,
        name: l.name,
        native_name: l.native_name,
        sort_order: l.sort_order,
        active: !l.active,
      });
      showToast(`Language ${!l.active ? "activated" : "deactivated"}`);
      loadData();
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  const checkDelete = async (l) => {
    setDeleteModal({ open: true, lang: l, usage: 0, loading: true, deleting: false, error: null });
    try {
      const res = await groupToursAdminService.getLanguageUsage(l.id);
      setDeleteModal({ open: true, lang: l, usage: res.usage || 0, loading: false, deleting: false, error: null });
    } catch {
      setDeleteModal({ open: true, lang: l, usage: 0, loading: false, deleting: false, error: null });
    }
  };

  const confirmDelete = async () => {
    const { lang, usage, deleting } = deleteModal;
    if (!lang || usage > 0 || deleting) return;
    setDeleteModal((prev) => ({ ...prev, deleting: true, error: null }));
    try {
      await groupToursAdminService.deleteLanguage(lang.id);
      showToast("Language deleted successfully");
      setDeleteModal({ open: false, lang: null, usage: 0, loading: false, deleting: false, error: null });
      loadData();
    } catch (err) {
      const msg = errorMessage(err);
      showToast(msg, "error");
      setDeleteModal((prev) => ({ ...prev, deleting: false, error: msg }));
    }
  };

  const handleDragStart = (e, langId) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(langId));
  };

  const handleDrop = async (e, targetLangId) => {
    e.preventDefault();
    setDragOverId(null);
    const sourceLangId = parseInt(e.dataTransfer.getData("text/plain"), 10);
    if (isNaN(sourceLangId) || sourceLangId === targetLangId) return;

    const sourceIndex = languages.findIndex((l) => l.id === sourceLangId);
    const targetIndex = languages.findIndex((l) => l.id === targetLangId);
    if (sourceIndex < 0 || targetIndex < 0) return;

    const reordered = [...languages];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    const updatedWithOrder = reordered.map((item, idx) => ({ ...item, sort_order: idx + 1 }));
    setLanguages(updatedWithOrder);

    try {
      await groupToursAdminService.reorderLanguages(
        updatedWithOrder.map((l) => ({ id: l.id, sort_order: l.sort_order }))
      );
      showToast("Order saved");
    } catch (err) {
      showToast(errorMessage(err), "error");
      loadData();
    }
  };

  const filteredLanguages = languages.filter((l) => {
    if (statusFilter === "active" && !l.active) return false;
    if (statusFilter === "inactive" && l.active) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      l.code.toLowerCase().includes(q) ||
      l.name.toLowerCase().includes(q) ||
      (l.native_name || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className={styles.wrap}>
      {toast && (
        <div
          role="status"
          className={`${langStyles.toast} ${toast.type === "error" ? langStyles.toastError : langStyles.toastSuccess}`}
        >
          {toast.msg}
        </div>
      )}

      <div className={langStyles.langHeader}>
        <div className={`${styles.titleArea} ${langStyles.langTitleArea}`}>
          <h1>Languages Master</h1>
          <p className={styles.subtitle}>Super Admin configuration for tour leader languages and localization.</p>
        </div>
        <div className={langStyles.langToolbar}>
          <input
            type="text"
            className={langStyles.langSearch}
            placeholder="Search languages..."
            aria-label="Search languages"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className={langStyles.langSelect}
            aria-label="Filter languages by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
          <button type="button" className={`${styles.btnPrimary} ${langStyles.addLangBtn}`} onClick={openAdd}>
            + New Language
          </button>
        </div>
      </div>

      {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}

      <div className={`${styles.card} ${styles.gtSectionCard}`}>
        <div className={langStyles.sectionTop}>
          <div>
            <h3 className={langStyles.sectionHeading}>Languages List (Drag to reorder)</h3>
            <p className={langStyles.sectionSub}>Drag any row handle to reorder tour leader and portal language options.</p>
          </div>
        </div>
        {loading ? (
          <div className={langStyles.emptyState}>Loading languages...</div>
        ) : filteredLanguages.length === 0 ? (
          <div className={langStyles.emptyState}>No languages found.</div>
        ) : (
          <div className={langStyles.tableContainer}>
            <table className={langStyles.langTable}>
              <thead>
                <tr>
                  <th className={langStyles.dragCol} aria-label="Reorder"></th>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Native Name</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLanguages.map((l) => (
                  <tr
                    key={l.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, l.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverId !== l.id) setDragOverId(l.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === l.id) setDragOverId(null);
                    }}
                    onDrop={(e) => handleDrop(e, l.id)}
                    className={dragOverId === l.id ? langStyles.draggingOver : ""}
                  >
                    <td className={langStyles.dragCol}>
                      <span className={langStyles.dragHandle} title="Drag to reorder" aria-hidden="true">⋮⋮</span>
                    </td>
                    <td>
                      <span className={langStyles.codePill}>{l.code}</span>
                    </td>
                    <td className={langStyles.nameText}>{l.name}</td>
                    <td className={langStyles.nativeText}>{l.native_name || "-"}</td>
                    <td>
                      <span className={l.active ? styles.badgeSuccess : styles.badgeMuted}>
                        {l.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className={styles.rowActionGroup} onMouseDown={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          draggable={false}
                          className={styles.actionBtn}
                          onClick={() => openEdit(l)}
                          aria-label={`Edit ${l.name}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          draggable={false}
                          className={`${styles.actionBtn} ${l.active ? styles.actionBtnDeactivate : styles.actionBtnActivate}`}
                          onClick={() => handleToggleActive(l)}
                          aria-label={`${l.active ? "Deactivate" : "Activate"} ${l.name}`}
                        >
                          {l.active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          draggable={false}
                          className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                          onClick={() => checkDelete(l)}
                          aria-label={`Delete ${l.name}`}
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
          <div
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="lang-drawer-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.drawerHeader}>
              <h2 id="lang-drawer-title">{editingLang ? "Edit Language" : "+ New Language"}</h2>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={closeDrawer}
                aria-label="Close language drawer"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave} className={styles.drawerBody}>
              <div className={styles.formGroup}>
                <label htmlFor="lang-code-input">Code (ISO code, 2–10 letters, e.g. bn, te, ta) *</label>
                <input
                  id="lang-code-input"
                  type="text"
                  required
                  minLength={2}
                  maxLength={10}
                  value={formData.code}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, code: e.target.value.toLowerCase().replace(/[^a-z]/g, "") });
                  }}
                  placeholder="e.g. bn"
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="lang-name-input">Language Name *</label>
                <input
                  id="lang-name-input"
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, name: e.target.value });
                  }}
                  placeholder="e.g. Bengali"
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="lang-native-input">Native Name *</label>
                <input
                  id="lang-native-input"
                  type="text"
                  required
                  value={formData.native_name}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, native_name: e.target.value });
                  }}
                  placeholder="e.g. বাংলা"
                />
              </div>

              <div>
                <label className={langStyles.checkLabel}>
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, active: e.target.checked });
                    }}
                  />
                  Active (deactivated languages cannot be chosen for new leaders)
                </label>
              </div>

              <div className={styles.drawerFooter}>
                <button type="button" className={styles.btnSecondary} onClick={closeDrawer} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className={styles.btnPrimary} disabled={saving}>
                  {saving ? "Saving..." : editingLang ? "Save Changes" : "Create Language"}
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
            aria-labelledby="delete-lang-title"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 460 }}
          >
            <h3 id="delete-lang-title" className={langStyles.modalDangerTitle}>Delete Language</h3>
            {deleteModal.loading ? (
              <p className={langStyles.modalBodyText}>Checking language usage...</p>
            ) : deleteModal.usage > 0 ? (
              <div>
                <p className={langStyles.modalBodyText}>
                  Language <strong>{deleteModal.lang.name} ({deleteModal.lang.code})</strong> is currently spoken by <strong>{deleteModal.usage}</strong> tour leader(s).
                </p>
                <p className={langStyles.modalWarnText}>
                  Languages in active use cannot be deleted. Deactivating it preserves existing leaders while preventing new assignments.
                </p>
                <div className={langStyles.modalActions}>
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
                      await handleToggleActive(deleteModal.lang);
                      closeDeleteModal();
                    }}
                  >
                    Deactivate Instead
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p className={langStyles.modalBodyText}>
                  Are you sure you want to permanently delete <strong>{deleteModal.lang.name} ({deleteModal.lang.code})</strong>?
                </p>
                {deleteModal.error && (
                  <div className={`${styles.alert} ${styles.alertError}`} style={{ marginBottom: 12 }}>
                    {deleteModal.error}
                  </div>
                )}
                <div className={langStyles.modalActions}>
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
