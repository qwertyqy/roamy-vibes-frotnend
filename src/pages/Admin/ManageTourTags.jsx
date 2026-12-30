import React, { useState, useEffect, useCallback } from "react";
import styles from "./AdminCommon.module.css";
import tagStyles from "./ManageTourTags.module.css";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import { errorMessage } from "../../services/api";

const PRESET_COLORS = [
  "#4f46e5", "#ec4899", "#3b82f6", "#10b981", "#f59e0b",
  "#8b5cf6", "#f43f5e", "#14b8a6", "#64748b", "#0284c7"
];

const PRESET_ICONS = [
  "sparkles", "users", "female", "heart", "academic-cap",
  "fire", "sun", "compass", "globe", "star"
];

export default function ManageTourTags() {
  const [tags, setTags] = useState([]);
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Drawer form state for Tags
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTag, setEditingTag] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [formData, setFormData] = useState({
    slug: "",
    labels: { en: "" },
    colour: "#4f46e5",
    icon: "sparkles",
    show_in_filter: true,
    show_as_badge: true,
    active: true,
    sort_order: 0,
  });

  // Delete & badge state
  const [saving, setSaving] = useState(false);
  const [togglingBadgeId, setTogglingBadgeId] = useState(null);
  const [tagUsageMap, setTagUsageMap] = useState({});
  const [dragOverId, setDragOverId] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, tag: null, usage: 0, loading: false, deleting: false, error: null });

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [tagsData, badgesData, departuresData] = await Promise.all([
        groupToursAdminService.getTags(false),
        groupToursAdminService.getBadgeLabels(),
        groupToursAdminService.getAdminDepartures({ show_past: true }).catch(() => []),
      ]);
      setTags(tagsData || []);
      setBadges(badgesData || []);

      const countsById = {};
      const countsBySlug = {};
      for (const dep of Array.isArray(departuresData) ? departuresData : []) {
        const seenIds = new Set();
        const seenSlugs = new Set();
        for (const to of Array.isArray(dep.tag_objects) ? dep.tag_objects : []) {
          if (to?.id && !seenIds.has(to.id)) {
            seenIds.add(to.id);
            countsById[to.id] = (countsById[to.id] || 0) + 1;
          }
          if (to?.slug && !seenSlugs.has(to.slug)) {
            seenSlugs.add(to.slug);
            countsBySlug[to.slug] = (countsBySlug[to.slug] || 0) + 1;
          }
        }
        for (const rawTag of Array.isArray(dep.tags) ? dep.tags : []) {
          const slugKey = String(rawTag || "").trim().toLowerCase();
          if (slugKey && !seenSlugs.has(slugKey)) {
            seenSlugs.add(slugKey);
            countsBySlug[slugKey] = (countsBySlug[slugKey] || 0) + 1;
          }
        }
      }
      setTagUsageMap({ byId: countsById, bySlug: countsBySlug });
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
    setEditingTag(null);
    setFormData({
      slug: "",
      labels: { en: "" },
      colour: "#4f46e5",
      icon: "sparkles",
      show_in_filter: true,
      show_as_badge: true,
      active: true,
      sort_order: tags.length + 1,
    });
    setHasUnsavedChanges(false);
    setDrawerOpen(true);
  };

  const openEdit = (tag) => {
    setEditingTag(tag);
    setFormData({
      slug: tag.slug,
      labels: {
        en: tag.labels?.en || tag.slug,
      },
      colour: tag.colour || "#4f46e5",
      icon: tag.icon || "sparkles",
      show_in_filter: tag.show_in_filter ?? true,
      show_as_badge: tag.show_as_badge ?? true,
      active: tag.active ?? true,
      sort_order: tag.sort_order || 0,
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
    setEditingTag(null);
    setHasUnsavedChanges(false);
  }, [saving, hasUnsavedChanges]);

  const handleEnChange = (val) => {
    setHasUnsavedChanges(true);
    setFormData((prev) => ({
      ...prev,
      labels: { ...prev.labels, en: val },
      slug: !editingTag ? val.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") : prev.slug,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    const cleanSlug = formData.slug.trim();
    const cleanEn = (formData.labels?.en || "").trim();
    if (!cleanEn) {
      showToast("English label is required", "error");
      return;
    }
    if (!cleanSlug) {
      showToast("Slug cannot be empty", "error");
      return;
    }
    const payload = {
      ...formData,
      slug: cleanSlug,
      labels: {
        en: cleanEn,
      },
    };
    setSaving(true);
    try {
      if (editingTag) {
        await groupToursAdminService.updateTag(editingTag.id, payload);
        showToast("Tag updated successfully");
      } else {
        await groupToursAdminService.createTag(payload);
        showToast("Tag created successfully");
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

  const handleToggleActive = async (tag) => {
    try {
      await groupToursAdminService.updateTag(tag.id, {
        slug: tag.slug,
        labels: tag.labels,
        colour: tag.colour,
        icon: tag.icon,
        show_in_filter: tag.show_in_filter,
        show_as_badge: tag.show_as_badge,
        sort_order: tag.sort_order,
        active: !tag.active,
      });
      showToast(`Tag ${!tag.active ? "activated" : "deactivated"}`);
      loadData();
    } catch (err) {
      showToast(errorMessage(err), "error");
    }
  };

  const checkDelete = async (tag) => {
    setDeleteModal({ open: true, tag, usage: 0, loading: true, deleting: false, error: null });
    try {
      const res = await groupToursAdminService.getTagUsage(tag.id);
      setDeleteModal({ open: true, tag, usage: res.usage || 0, loading: false, deleting: false, error: null });
    } catch {
      setDeleteModal({ open: true, tag, usage: 0, loading: false, deleting: false, error: null });
    }
  };

  const closeDeleteModal = () => {
    if (deleteModal.deleting) return;
    setDeleteModal({ open: false, tag: null, usage: 0, loading: false, deleting: false, error: null });
  };

  const confirmDelete = async () => {
    const { tag, usage, deleting } = deleteModal;
    if (!tag || usage > 0 || deleting) return;
    setDeleteModal((prev) => ({ ...prev, deleting: true, error: null }));
    try {
      await groupToursAdminService.deleteTag(tag.id);
      showToast("Tag deleted successfully");
      setDeleteModal({ open: false, tag: null, usage: 0, loading: false, deleting: false, error: null });
      loadData();
    } catch (err) {
      const msg = errorMessage(err);
      showToast(msg, "error");
      setDeleteModal((prev) => ({ ...prev, deleting: false, error: msg }));
    }
  };

  const handleToggleBadge = async (badge) => {
    if (togglingBadgeId === badge.id) return;
    const nextEnabled = !badge.enabled;
    setTogglingBadgeId(badge.id);
    try {
      const updated = await groupToursAdminService.updateBadgeLabel(badge.id, {
        key: badge.key,
        labels: badge.labels || { en: badge.key },
        colour: badge.colour,
        enabled: nextEnabled,
      });
      setBadges((prev) => prev.map((item) => (item.id === badge.id ? updated : item)));
      showToast(`Badge "${badge.labels?.en || badge.key}" ${nextEnabled ? "enabled" : "disabled"}`);
    } catch (err) {
      showToast(errorMessage(err), "error");
    } finally {
      setTogglingBadgeId(null);
    }
  };

  useEffect(() => {
    if (!deleteModal.open && !drawerOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (deleteModal.open && !deleteModal.deleting) closeDeleteModal();
        else if (drawerOpen) closeDrawer();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleteModal.open, deleteModal.deleting, drawerOpen, closeDrawer]);

  const handleDragStart = (e, tagId) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(tagId));
  };

  const handleDrop = async (e, targetTagId) => {
    e.preventDefault();
    setDragOverId(null);
    const sourceTagId = parseInt(e.dataTransfer.getData("text/plain"), 10);
    if (isNaN(sourceTagId) || sourceTagId === targetTagId) return;

    const sourceIndex = tags.findIndex((t) => t.id === sourceTagId);
    const targetIndex = tags.findIndex((t) => t.id === targetTagId);
    if (sourceIndex < 0 || targetIndex < 0) return;

    const reordered = [...tags];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    const updatedWithOrder = reordered.map((item, idx) => ({ ...item, sort_order: idx + 1 }));
    setTags(updatedWithOrder);

    try {
      await groupToursAdminService.reorderTags(updatedWithOrder.map((t) => ({ id: t.id, sort_order: t.sort_order })));
      showToast("Order saved");
    } catch (err) {
      showToast(errorMessage(err), "error");
      loadData();
    }
  };

  const filteredTags = tags.filter((t) => {
    if (statusFilter === "active" && !t.active) return false;
    if (statusFilter === "inactive" && t.active) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      t.slug.toLowerCase().includes(q) ||
      (t.labels?.en || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className={styles.wrap}>
      {toast && (
        <div
          role="status"
          className={`${tagStyles.toast} ${toast.type === "error" ? tagStyles.toastError : tagStyles.toastSuccess}`}
        >
          {toast.msg}
        </div>
      )}

      <div className={tagStyles.tagsHeader}>
        <div className={`${styles.titleArea} ${tagStyles.tagsTitleArea}`}>
          <h1>Tour Tags & Badges</h1>
          <p className={styles.subtitle}>Manage group tour tag taxonomy, filters, and automated departure badges.</p>
        </div>
        <div className={tagStyles.tagsToolbar}>
          <input
            type="text"
            className={tagStyles.tagsSearch}
            placeholder="Search tags..."
            aria-label="Search tour tags"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className={tagStyles.tagsSelect}
            aria-label="Filter tour tags by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
          <button type="button" className={`${styles.btnPrimary} ${tagStyles.addTagBtn}`} onClick={openAdd}>
            + Add Tag
          </button>
        </div>
      </div>

      {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}

      {/* TAGS TABLE */}
      <div className={`${styles.card} ${styles.gtSectionCard}`} style={{ marginBottom: 24 }}>
        <div className={tagStyles.sectionTop}>
          <div>
            <h3 className={tagStyles.sectionHeading}>Tags List (Drag to reorder)</h3>
            <p className={tagStyles.sectionSub}>Drag any row handle to adjust display order across public filters.</p>
          </div>
        </div>
        {loading ? (
          <div className={tagStyles.emptyState}>Loading tags...</div>
        ) : filteredTags.length === 0 ? (
          <div className={tagStyles.emptyState}>No tags found matching criteria.</div>
        ) : (
          <div className={tagStyles.tableContainer}>
            <table className={tagStyles.tagsTable}>
              <thead>
                <tr>
                  <th className={tagStyles.dragCol} aria-label="Reorder"></th>
                  <th>Preview</th>
                  <th>Slug</th>
                  <th>Label (EN)</th>
                  <th>Visibility</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTags.map((t) => {
                  const usageCount =
                    tagUsageMap.byId?.[t.id] ??
                    tagUsageMap.bySlug?.[String(t.slug || "").toLowerCase()] ??
                    0;
                  const tagLabel = t.labels?.en || t.slug;
                  return (
                  <tr
                    key={t.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, t.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverId !== t.id) setDragOverId(t.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === t.id) setDragOverId(null);
                    }}
                    onDrop={(e) => handleDrop(e, t.id)}
                    className={dragOverId === t.id ? tagStyles.draggingOver : ""}
                  >
                    <td className={tagStyles.dragCol}>
                      <span className={tagStyles.dragHandle} title="Drag to reorder" aria-hidden="true">⋮⋮</span>
                    </td>
                    <td>
                      <div className={tagStyles.cardPreviewWrap}>
                        <span
                          className={tagStyles.cardPreviewPill}
                          tabIndex={0}
                          style={{
                            background: `${t.colour}1f`,
                            color: t.colour,
                            border: `1px solid ${t.colour}50`,
                          }}
                        >
                          <span aria-hidden="true">●</span> {tagLabel}
                        </span>
                        <div className={tagStyles.miniCardPopover} role="tooltip">
                          <div className={tagStyles.miniCardThumb}>
                            <span
                              className={tagStyles.miniCardBadge}
                              style={{ background: t.colour }}
                            >
                              {tagLabel}
                            </span>
                          </div>
                          <div className={tagStyles.miniCardBody}>
                            <div className={tagStyles.miniCardTitle}>Preview on Trip Card</div>
                            <div className={tagStyles.miniCardMeta}>5D / 4N · Guaranteed</div>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={tagStyles.slugCode}>{t.slug}</span>
                    </td>
                    <td className={tagStyles.labelsCell}>
                      <div className={tagStyles.labelWithCount}>
                        <span>{t.labels?.en || "-"}</span>
                        <span
                          className={`${tagStyles.usagePill} ${usageCount === 0 ? tagStyles.usagePillZero : tagStyles.usagePillActive}`}
                          title={`${usageCount} departure${usageCount === 1 ? "" : "s"} using this tag`}
                        >
                          {usageCount} {usageCount === 1 ? "trip" : "trips"}
                        </span>
                      </div>
                    </td>
                    <td className={tagStyles.visibilityCell}>
                      {t.show_in_filter && <span className={tagStyles.visItem}>🔍 Filter</span>}
                      {t.show_as_badge && <span className={tagStyles.visItem}>🏷️ Badge</span>}
                      {!t.show_in_filter && !t.show_as_badge && <span className={tagStyles.labelMuted}>Hidden</span>}
                    </td>
                    <td>
                      <span className={t.active ? styles.badgeSuccess : styles.badgeMuted}>
                        {t.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className={styles.rowActionGroup} onMouseDown={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          draggable={false}
                          className={styles.actionBtn}
                          onClick={() => openEdit(t)}
                          aria-label={`Edit tag ${t.labels?.en || t.slug}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          draggable={false}
                          className={`${styles.actionBtn} ${t.active ? styles.actionBtnDeactivate : styles.actionBtnActivate}`}
                          onClick={() => handleToggleActive(t)}
                          aria-label={`${t.active ? "Deactivate" : "Activate"} tag ${t.labels?.en || t.slug}`}
                        >
                          {t.active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          draggable={false}
                          className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                          onClick={() => checkDelete(t)}
                          aria-label={`Delete tag ${t.labels?.en || t.slug}`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* BADGE LABELS SECTION */}
      <div className={`${styles.card} ${styles.gtSectionCard}`}>
        <div className={tagStyles.sectionTop}>
          <div>
            <h3 className={tagStyles.sectionHeading}>Automatic Badge Labels</h3>
            <p className={tagStyles.sectionSub}>
              Configure labels, colors, and display status for dynamically computed departure badges.
            </p>
          </div>
        </div>

        <div className={tagStyles.tableContainer}>
          <table className={`${tagStyles.tagsTable} ${tagStyles.badgeTable}`}>
            <colgroup>
              <col className={tagStyles.badgeColKey} />
              <col className={tagStyles.badgeColLabel} />
              <col className={tagStyles.badgeColColor} />
              <col className={tagStyles.badgeColStatus} />
            </colgroup>
            <thead>
              <tr>
                <th>Badge Key</th>
                <th>Label (EN)</th>
                <th>Color</th>
                <th style={{ textAlign: "right" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {badges.map((b) => {
                const isToggling = togglingBadgeId === b.id;
                const badgeLabel = b.labels?.en || b.key;
                return (
                  <tr key={b.id}>
                    <td>
                      <span className={tagStyles.slugCode}>{b.key}</span>
                    </td>
                    <td className={tagStyles.labelsCell}>
                      <div className={tagStyles.cardPreviewWrap}>
                        <span
                          className={tagStyles.cardPreviewPill}
                          tabIndex={0}
                          style={{
                            background: `${b.colour}1f`,
                            color: b.colour,
                            border: `1px solid ${b.colour}50`,
                          }}
                        >
                          <span aria-hidden="true">●</span> {badgeLabel}
                        </span>
                        <div className={tagStyles.miniCardPopover} role="tooltip">
                          <div className={tagStyles.miniCardThumb}>
                            <span
                              className={tagStyles.miniCardBadge}
                              style={{ background: b.colour }}
                            >
                              {badgeLabel}
                            </span>
                          </div>
                          <div className={tagStyles.miniCardBody}>
                            <div className={tagStyles.miniCardTitle}>Preview on Trip Card</div>
                            <div className={tagStyles.miniCardMeta}>Auto-computed badge</div>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <span className={tagStyles.colorSwatch} style={{ background: b.colour }} />
                      <span className={tagStyles.slugCode}>{b.colour}</span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(b.enabled)}
                        aria-label={`Toggle badge ${badgeLabel} ${b.enabled ? "disabled" : "enabled"}`}
                        disabled={isToggling}
                        onClick={() => handleToggleBadge(b)}
                        className={`${tagStyles.badgeToggleBtn} ${b.enabled ? tagStyles.badgeToggleOn : tagStyles.badgeToggleOff}`}
                      >
                        <span className={tagStyles.badgeToggleTrack} aria-hidden="true">
                          <span className={tagStyles.badgeToggleThumb} />
                        </span>
                        <span className={tagStyles.badgeToggleLabel}>
                          {isToggling ? "SAVING..." : b.enabled ? "ENABLED" : "DISABLED"}
                        </span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* DRAWER FORM FOR TAG */}
      {drawerOpen && (
        <div className={styles.drawerOverlay} onClick={closeDrawer}>
          <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
              <div className={styles.drawerHeader}>
                <h2>{editingTag ? "Edit Tag" : "+ Add Tag"}</h2>
                <button type="button" className={styles.closeBtn} onClick={closeDrawer} aria-label="Close tag drawer">×</button>
              </div>

            <form onSubmit={handleSave} className={styles.drawerBody}>
              <div className={styles.formGroup}>
                <label>English Label *</label>
                <input
                  type="text"
                  required
                  value={formData.labels.en}
                  onChange={(e) => handleEnChange(e.target.value)}
                  placeholder="e.g. Seniors"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Slug *</label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) => {
                    setHasUnsavedChanges(true);
                    setFormData({ ...formData, slug: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") });
                  }}
                  placeholder="e.g. seniors"
                />
              </div>

              <div className={styles.formGroup}>
                <label>Tag Color</label>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                  <input
                    type="color"
                    value={formData.colour}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, colour: e.target.value });
                    }}
                    style={{ width: 44, height: 38, padding: 0, border: "none", cursor: "pointer" }}
                  />
                  <input
                    type="text"
                    value={formData.colour}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, colour: e.target.value });
                    }}
                    style={{ width: 120, fontFamily: "monospace" }}
                  />
                </div>
                <div className={tagStyles.swatchPickerWrap}>
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Select color ${c}`}
                      onClick={() => {
                        setHasUnsavedChanges(true);
                        setFormData({ ...formData, colour: c });
                      }}
                      className={`${tagStyles.swatchBtn} ${formData.colour === c ? tagStyles.swatchBtnSelected : ""}`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>

              <div className={styles.formGroup}>
                <label>Live Preview</label>
                <div className={tagStyles.previewBox}>
                  <span style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 14px",
                    borderRadius: 20,
                    background: `${formData.colour}22`,
                    color: formData.colour,
                    border: `1.5px solid ${formData.colour}50`,
                    fontWeight: 600,
                    fontSize: "0.9rem",
                  }}>
                    <span>●</span> {formData.labels.en || "Sample Tag"}
                  </span>
                </div>
              </div>

              <div className={tagStyles.checkGroup}>
                <label className={tagStyles.checkLabel}>
                  <input
                    type="checkbox"
                    checked={formData.show_in_filter}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, show_in_filter: e.target.checked });
                    }}
                  />
                  Show in Filter
                </label>
                <label className={tagStyles.checkLabel}>
                  <input
                    type="checkbox"
                    checked={formData.show_as_badge}
                    onChange={(e) => {
                      setHasUnsavedChanges(true);
                      setFormData({ ...formData, show_as_badge: e.target.checked });
                    }}
                  />
                  Show as Badge
                </label>
              </div>

              <div className={tagStyles.checkGroup}>
                <label className={tagStyles.checkLabel}>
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
                  {saving ? "Saving..." : editingTag ? "Save Changes" : "Create Tag"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL WITH USAGE BLOCKING */}
      {deleteModal.open && (
        <div className={styles.modalOverlay} onClick={closeDeleteModal}>
          <div
            className={`${styles.modal} ${styles.gtModal}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-tag-title"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 460 }}
          >
            <h3 id="delete-tag-title" style={{ margin: "0 0 12px", color: "var(--badge-high-text)" }}>Delete Tour Tag</h3>
            {deleteModal.loading ? (
              <p>Checking tag usage...</p>
            ) : deleteModal.usage > 0 ? (
              <div>
                <p style={{ color: "var(--text-secondary)" }}>
                  Tag <strong>{deleteModal.tag.slug}</strong> is currently assigned to <strong>{deleteModal.usage}</strong> departure(s).
                </p>
                <p style={{ color: "var(--badge-high-text)", fontWeight: 600 }}>
                  Tags in active use cannot be deleted. You can deactivate this tag to hide it from new departures.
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
                      await handleToggleActive(deleteModal.tag);
                      closeDeleteModal();
                    }}
                  >
                    Deactivate Instead
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ color: "var(--text-secondary)" }}>
                  Are you sure you want to permanently delete the tag <strong>{deleteModal.tag.slug}</strong>? This action cannot be undone.
                </p>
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
